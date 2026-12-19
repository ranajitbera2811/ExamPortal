import express from "express";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import { requireAuth, requireRole } from "./middleware/auth.js";
import Exam from "./models/Exam.js";
import User from "./models/User.js";

dotenv.config();

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }),
);

app.use("/api/auth", authRoutes);

app.get("/", (req, res) => {
  res.json({
    name: "Online Exam API",
    status: "ok",
    endpoints: ["/api/auth", "/api/student/exams", "/api/admin/dashboard"],
  });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/student/exams", requireAuth, requireRole("student"), async (req, res, next) => {
  try {
    const exams = await Exam.find().sort({ startsAt: 1 }).lean();
    res.json({ message: `Welcome ${req.user.fullName}`, exams });
  } catch (err) {
    next(err);
  }
});

app.get(
  "/api/admin/dashboard",
  requireAuth,
  requireRole("admin", "proctor"),
  async (req, res, next) => {
    try {
      const [students, proctors, scheduledExams, completedExams, exams] =
        await Promise.all([
          User.countDocuments({ role: "student", isActive: true }),
          User.countDocuments({ role: "proctor", isActive: true }),
          Exam.countDocuments({ status: "scheduled", startsAt: { $gte: new Date() } }),
          Exam.countDocuments({ status: "completed" }),
          Exam.find().sort({ startsAt: 1 }).lean(),
        ]);
      res.json({
        message: "Admin dashboard access granted.",
        stats: { students, proctors, scheduledExams, completedExams },
        exams,
      });
    } catch (err) {
      next(err);
    }
  },
);

app.use((req, res) => {
  res.status(404).json({ error: "Route not found." });
});

app.use((err, req, res, next) => {
  void next;
  console.error("Unhandled server error:", err);
  res.status(500).json({ error: "An unexpected server error occurred." });
});

if (!process.env.MONGO_URI) {
  console.error("MONGO_URI is required.");
  process.exit(1);
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    const port = Number(process.env.PORT) || 5000;
    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  })
  .catch((err) => console.error("DB connection error:", err));
