import crypto from "crypto";
import Session from "../models/Session.js";

export const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

export async function requireAuth(req, res, next) {
  try {
    const rawToken = req.cookies.session_token;
    if (!rawToken) {
      return res.status(401).json({ error: "Not authenticated." });
    }

    const tokenHash = hashToken(rawToken);
    const session = await Session.findOne({
      tokenHash,
      isActive: true,
      expiresAt: { $gt: new Date() },
    }).populate("userId", "fullName email studentId role isActive");

    if (!session || !session.userId || !session.userId.isActive) {
      return res.status(401).json({
        error:
          "Session expired or your account was logged in from another device.",
      });
    }

    req.user = session.userId;
    req.sessionId = session._id;
    next();
  } catch (err) {
    next(err);
  }
}

export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Access denied." });
    }
    next();
  };
