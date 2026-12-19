import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    eventType: {
      type: String,
      enum: [
        "LOGIN_SUCCESS",
        "LOGIN_FAILED",
        "ACCOUNT_LOCKED",
        "LOGOUT",
        "SESSION_REVOKED",
      ],
      required: true,
    },
    ipAddress: String,
    details: String,
  },
  { timestamps: true },
);

export default mongoose.model("AuditLog", auditLogSchema);
