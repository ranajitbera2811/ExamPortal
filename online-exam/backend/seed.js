import bcrypt from "bcrypt";
import dotenv from "dotenv";
import mongoose from "mongoose";
import Exam from "./models/Exam.js";
import User from "./models/User.js";

dotenv.config();

const demoPassword = process.env.DEMO_PASSWORD || "ExamDemo2026!";
const hoursFromNow = (hours) => new Date(Date.now() + hours * 60 * 60 * 1000);

async function seed() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed demo accounts in production.");
  }
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI must be set before seeding the database.");
  }
  if (demoPassword.length < 8) {
    throw new Error("DEMO_PASSWORD must be at least 8 characters.");
  }

  await mongoose.connect(process.env.MONGO_URI);
  const passwordHash = await bcrypt.hash(demoPassword, 12);


  for (const user of users) {
    await User.findOneAndUpdate(
      { email: user.email },
      {
        $set: { ...user, passwordHash, isActive: true, failedAttempts: 0, lockedUntil: null },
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

  console.log(`Seeded ${users.length} demo users and ${exams.length} demo exams.`);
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
