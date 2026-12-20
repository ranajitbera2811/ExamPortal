import express from "express";
import bcrypt from "bcrypt";
import crypto from "crypto";
import User from "../models/User.js";
import Session from "../models/Session.js";
import AuditLog from "../models/AuditLog.js";
import { hashToken, requireAuth } from "../middleware/auth.js";

const router = express.Router();
const isProd = process.env.NODE_ENV === "production";
const MAX_ATTEMPTS = 5;
const LOCK_MS = 10 * 60 * 1000;
const SESSION_MS = 3 * 60 * 60 * 1000;

const cookieOpts = (expires) => ({
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
  ...(expires && { expires }),
});

const publicUser = (u) => ({
  id: u._id,
  fullName: u.fullName,
  email: u.email,
  studentId: u.studentId,
  role: u.role,
});

const logEvent = (userId, eventType, ipAddress, details) =>
  AuditLog.create({ userId, eventType, ipAddress, details });

router.post("/register", async (req, res) => {
  try {
    const { fullName, email, studentId, password } = req.body;
    if (!fullName || !email || !password) {
      return res
        .status(400)
        .json({ error: "Name, email, and password are required." });
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ error: "Password must be at least 8 characters." });
    }
    if (await User.findOne({ email: email.toLowerCase() })) {
      return res.status(409).json({ error: "Email is already registered." });
    }

    const user = await User.create({
      fullName,
      email,
      studentId: studentId || undefined,
      passwordHash: await bcrypt.hash(password, 12),
      role: "student",
    });

    res.status(201).json(publicUser(user));
  } catch {
    res.status(500).json({ error: "Registration failed." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "Email and password are required." });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user?.isActive) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    if (user.lockedUntil > new Date()) {
      const mins = Math.ceil((user.lockedUntil - Date.now()) / 60000);
      return res.status(423).json({
        error: `Account temporarily locked. Try again in ${mins} minute(s).`,
      });
    }

    if (!(await bcrypt.compare(password, user.passwordHash))) {
      user.failedAttempts += 1;
      const locked = user.failedAttempts >= MAX_ATTEMPTS;
      if (locked) user.lockedUntil = new Date(Date.now() + LOCK_MS);
      await user.save();
      await logEvent(
        user._id,
        locked ? "ACCOUNT_LOCKED" : "LOGIN_FAILED",
        req.ip,
        locked
          ? `Locked after ${user.failedAttempts} failed attempts`
          : undefined,
      );
      return res.status(401).json({ error: "Invalid email or password." });
    }

    user.failedAttempts = 0;
    user.lockedUntil = null;
    await user.save();

    if (user.role === "student") {
      const revoked = await Session.updateMany(
        { userId: user._id, isActive: true },
        { $set: { isActive: false } },
      );
      if (revoked.modifiedCount > 0) {
        await logEvent(
          user._id,
          "SESSION_REVOKED",
          req.ip,
          "Previous active session invalidated by new login",
        );
      }
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + SESSION_MS);

    await Session.create({
      userId: user._id,
      tokenHash: hashToken(rawToken),
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
      expiresAt,
    });
    await logEvent(user._id, "LOGIN_SUCCESS", req.ip);

    res.cookie("session_token", rawToken, cookieOpts(expiresAt));
    res.json(publicUser(user));
  } catch {
    res.status(500).json({ error: "Login failed." });
  }
});

router.post("/logout", requireAuth, async (req, res) => {
  await Session.findByIdAndUpdate(req.sessionId, { isActive: false });
  await logEvent(req.user._id, "LOGOUT", req.ip);
  res.clearCookie("session_token", cookieOpts());
  res.json({ message: "Logged out successfully." });
});

router.get("/me", requireAuth, (req, res) => res.json(publicUser(req.user)));

export default router;
