import mongoose from "mongoose";

const countryVisaSchema = new mongoose.Schema({
  countryName: { type: String, required: true, trim: true },
  countryCode: { type: String, required: true, uppercase: true, trim: true, minlength: 2, maxlength: 3 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  visaType: { type: String, required: true, trim: true },
  description: { type: String, required: true, maxlength: 10000 },
  fees: {
    visaFee: { type: Number, required: true, min: 0 },
    serviceFee: { type: Number, required: true, min: 0 },
    taxes: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, uppercase: true, default: "INR", minlength: 3, maxlength: 3 }
  },
  processingHours: { type: Number, required: true, min: 1 },
  validityDays: { type: Number, required: true, min: 1, default: 90 },
  maxStayDays: { type: Number, required: true, min: 1, default: 30 },
  rulesSourceUrl: { type: String, trim: true, maxlength: 2048 },
  rulesLastVerifiedAt: { type: Date },
  requiredDocs: [{ type: String, required: true, trim: true }],
  faqs: [{
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true }
  }],
  isActive: { type: Boolean, default: true, index: true }
}, { timestamps: true, versionKey: false });

countryVisaSchema.index({ countryName: "text", visaType: "text", description: "text" });

export default mongoose.model("CountryVisa", countryVisaSchema);
