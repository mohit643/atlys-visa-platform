import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema({
  applicationId: { type: mongoose.Schema.Types.ObjectId, ref: "Application", required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  razorpayOrderId: { type: String, required: true, unique: true },
  razorpayPaymentId: { type: String, sparse: true, unique: true },
  razorpayRefundId: { type: String, sparse: true },
  amount: { type: Number, required: true, min: 1 },
  currency: { type: String, required: true, uppercase: true },
  status: { type: String, enum: ["CREATED", "SUCCESS", "FAILED", "REFUND_REQUESTED", "REFUNDED"], default: "CREATED", index: true },
  refundReason: { type: String, trim: true, maxlength: 1000 },
  paidAt: { type: Date },
  refundedAt: { type: Date }
}, { timestamps: true, versionKey: false });

export default mongoose.model("Transaction", transactionSchema);
