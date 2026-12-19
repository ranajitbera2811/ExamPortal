import express from "express";
import bcrypt from "bcrypt";
import crypto from "crypto";
import User from "../models/User.js";
import Session from "../models/Session.js";
import AuditLog from "../models/AuditLog.js";
import { hashToken, requireAuth } from "../middleware/auth.js";

const router = express.Router();

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 10;
const SESSION_HOURS = 3;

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

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: "Email is already registered." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      fullName,
      email,
      studentId: studentId || undefined,
      passwordHash,
      role: "student",
    });

    res.status(201).json({
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    });
  } catch (err) {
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
    if (!user || !user.isActive) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minsLeft = Math.ceil((user.lockedUntil - new Date()) / 60000);
      return res.status(423).json({
        error: `Account temporarily locked. Try again in ${minsLeft} minute(s).`,
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      user.failedAttempts += 1;

      if (user.failedAttempts >= MAX_ATTEMPTS) {
        user.lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
        await AuditLog.create({
          userId: user._id,
          eventType: "ACCOUNT_LOCKED",
          ipAddress: req.ip,
          details: `Locked after ${user.failedAttempts} failed attempts`,
        });
      } else {
        await AuditLog.create({
          userId: user._id,
          eventType: "LOGIN_FAILED",
          ipAddress: req.ip,
        });
      }

      await user.save();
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
        await AuditLog.create({
          userId: user._id,
          eventType: "SESSION_REVOKED",
          ipAddress: req.ip,
          details: "Previous active session invalidated by new login",
        });
      }
    }

    // Create new session
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);

    await Session.create({
      userId: user._id,
      tokenHash,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
      expiresAt,
    });

    await AuditLog.create({
      userId: user._id,
      eventType: "LOGIN_SUCCESS",
      ipAddress: req.ip,
    });

    res.cookie("session_token", rawToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      expires: expiresAt,
    });

    res.json({
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      studentId: user.studentId,
      role: user.role,
    });
  } catch (err) {
    res.status(500).json({ error: "Login failed." });
  }
});

router.post("/logout", requireAuth, async (req, res) => {
  await Session.findByIdAndUpdate(req.sessionId, { isActive: false });
  await AuditLog.create({
    userId: req.user._id,
    eventType: "LOGOUT",
    ipAddress: req.ip,
  });

  res.clearCookie("session_token");
  res.json({ message: "Logged out successfully." });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({
    id: req.user._id,
    fullName: req.user.fullName,
    email: req.user.email,
    studentId: req.user.studentId,
    role: req.user.role,
  });
});

export default router;
