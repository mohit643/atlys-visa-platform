import mongoose from "mongoose";

const privacyRequestSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  requestType: { type: String, enum: ["DATA_EXPORT", "ACCOUNT_DELETION"], required: true },
  status: { type: String, enum: ["OPEN", "IN_PROGRESS", "COMPLETED"], default: "OPEN" },
  consentGiven: { type: Boolean, required: true }
}, { timestamps: true, versionKey: false });

privacyRequestSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model("PrivacyRequest", privacyRequestSchema);
