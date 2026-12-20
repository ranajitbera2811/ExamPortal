import dns from "dns";
dns.setServers(["8.8.8.8", "8.8.4.4"]);
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import mongoose from "mongoose";
import Exam from "./models/Exam.js";
import User from "./models/User.js";

dotenv.config();

const demoPassword = process.env.DEMO_PASSWORD || "Ranajit";
const hoursFromNow = (hours) => new Date(Date.now() + hours * 60 * 60 * 1000);

const users = [
  {
    fullName: "Avery Student",
    email: "student@example.com",
    studentId: "DEMO-1001",
    role: "student",
  },
  {
    fullName: "Jordan Lee",
    email: "student2@example.com",
    studentId: "DEMO-1002",
    role: "student",
  },
  {
    fullName: "Morgan Administrator",
    email: "admin@example.com",
    role: "admin",
  },
  {
    fullName: "Taylor Proctor",
    email: "proctor@example.com",
    role: "proctor",
  },
];

const exams = [
  {
    code: "DEMO-MATH-101",
    title: "Foundations of Mathematics",
    subject: "Mathematics",
    description: "Core algebra, functions, and problem-solving.",
    startsAt: hoursFromNow(26),
    durationMinutes: 60,
    totalMarks: 50,
    status: "scheduled",
  },
  {
    code: "DEMO-CS-201",
    title: "Introduction to Computer Science",
    subject: "Computer Science",
    description: "Programming fundamentals and data structures.",
    startsAt: hoursFromNow(74),
    durationMinutes: 90,
    totalMarks: 75,
    status: "scheduled",
  },
  {
    code: "DEMO-ENG-110",
    title: "Academic Writing",
    subject: "English",
    description: "A completed sample assessment record.",
    startsAt: hoursFromNow(-48),
    durationMinutes: 45,
    totalMarks: 40,
    status: "completed",
  },
];

async function seed() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed demo accounts in production.");
  }
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI must be set before seeding the database.");
  }
  if (demoPassword.length < 6) {
    throw new Error("DEMO_PASSWORD must be at least 6 characters.");
  }

  await mongoose.connect(process.env.MONGO_URI);
  const passwordHash = await bcrypt.hash(demoPassword, 12);

  for (const user of users) {
    await User.findOneAndUpdate(
      { email: user.email },
      {
        $set: {
          ...user,
          passwordHash,
          isActive: true,
          failedAttempts: 0,
          lockedUntil: null,
        },
      },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );
  }

  for (const exam of exams) {
    await Exam.findOneAndUpdate(
      { code: exam.code },
      { $set: exam },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );
  }

  console.log(
    `Seeded ${users.length} demo users and ${exams.length} demo exams.`,
  );
  console.log(`Demo account password: ${demoPassword}`);
}

seed()
  .catch((error) => {
    console.error("Database seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
