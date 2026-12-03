import mongoose from "mongoose";

const travelerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  relationship: { type: String, trim: true, maxlength: 60 },
  dateOfBirth: { type: Date }
}, { _id: true });

const documentSchema = new mongoose.Schema({
  travelerIndex: { type: Number, required: true, min: 0 },
  type: { type: String, required: true, trim: true },
  publicId: { type: String, required: true, trim: true },
  format: { type: String, required: true, trim: true },
  resourceType: { type: String, enum: ["image", "raw"], required: true },
  status: { type: String, enum: ["PENDING", "VERIFIED", "REJECTED"], default: "PENDING" },
  rejectionReason: { type: String, trim: true, maxlength: 1000 },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  verifiedAt: { type: Date }
}, { timestamps: true });

const applicationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  countryVisaId: { type: mongoose.Schema.Types.ObjectId, ref: "CountryVisa", required: true },
  countryName: { type: String, required: true },
  visaType: { type: String, required: true },
  processingHours: { type: Number, required: true, min: 1 },
  travelDates: {
    departure: { type: Date, required: true },
    return: { type: Date, required: true }
  },
  coTravelers: [travelerSchema],
  documents: [documentSchema],
  fee: {
    visaFee: { type: Number, required: true },
    serviceFee: { type: Number, required: true },
    taxes: { type: Number, required: true },
    total: { type: Number, required: true },
    currency: { type: String, required: true }
  },
  status: {
    type: String,
    enum: [
      "DRAFT", "AWAITING_PAYMENT", "PAID", "IN_REVIEW", "READY_TO_SUBMIT", "SUBMITTED",
      "PROCESSING", "EMBASSY_SUBMITTED", "APPROVED", "REFUSED", "DELIVERED", "ACTION_REQUIRED",
      "CANCELLED", "REJECTED", "REFUND_REQUESTED", "REFUNDED"
    ],
    default: "DRAFT",
    index: true
  },
  promisedDeliveryDate: { type: Date },
  approvedVisaPdfUrl: { type: String, trim: true },
  timeline: [{
    status: { type: String, required: true },
    message: { type: String, required: true },
    at: { type: Date, default: Date.now }
  }]
}, { timestamps: true, versionKey: false });

applicationSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model("Application", applicationSchema);
