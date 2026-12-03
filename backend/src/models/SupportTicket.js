import mongoose from "mongoose";

const supportTicketSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
  channel: { type: String, enum: ["CHAT", "WHATSAPP", "CALL"], required: true },
  subject: { type: String, required: true, trim: true, maxlength: 200 },
  message: { type: String, required: true, trim: true, maxlength: 10000 },
  applicationId: { type: mongoose.Schema.Types.ObjectId, ref: "Application" },
  consentGiven: { type: Boolean, required: true, default: false },
  status: { type: String, enum: ["OPEN", "IN_PROGRESS", "RESOLVED"], default: "OPEN", index: true }
}, { timestamps: true, versionKey: false });

supportTicketSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model("SupportTicket", supportTicketSchema);
