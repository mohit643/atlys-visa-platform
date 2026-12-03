import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  password: { type: String, required: true, select: false },
  phone: { type: String, trim: true, maxlength: 32 },
  nationality: { type: String, trim: true, uppercase: true, maxlength: 3 },
  locale: { type: String, enum: ["en", "ar"], default: "en" },
  savedTravellers: [{
    firstName: { type: String, required: true, trim: true, maxlength: 80 },
    lastName: { type: String, required: true, trim: true, maxlength: 80 },
    passportNumber: { type: String, required: true, trim: true, maxlength: 32 },
    dob: { type: Date, required: true },
    expiryDate: { type: Date, required: true },
    nationality: { type: String, required: true, uppercase: true, trim: true, minlength: 2, maxlength: 3 },
    guardianConsent: { type: Boolean, default: false }
  }],
  role: { type: String, enum: ["USER", "AGENT", "ADMIN"], default: "USER", immutable: true },
  refreshTokenHash: { type: String, select: false },
  uploadedDocuments: [{
    publicId: { type: String, required: true },
    format: { type: String, required: true },
    resourceType: { type: String, enum: ["image", "raw"], required: true },
    createdAt: { type: Date, default: Date.now }
  }],
  isActive: { type: Boolean, default: true }
}, { timestamps: true, versionKey: false });

export default mongoose.model("User", userSchema);
