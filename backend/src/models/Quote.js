import mongoose from "mongoose";

const lineItemsSchema = new mongoose.Schema({
  visaFee: { type: Number, required: true, min: 0 },
  serviceFee: { type: Number, required: true, min: 0 },
  vatAmount: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 0 },
  currency: { type: String, required: true, uppercase: true, minlength: 3, maxlength: 3 }
}, { _id: false });

const quoteSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
  passportCountry: { type: String, required: true, uppercase: true, minlength: 2, maxlength: 2 },
  residenceCountry: { type: String, required: true, uppercase: true, minlength: 2, maxlength: 2 },
  destinationSlug: { type: String, required: true, lowercase: true, trim: true, maxlength: 160 },
  visaProductId: { type: mongoose.Schema.Types.ObjectId, ref: "CountryVisa", required: true },
  travellerCount: { type: Number, required: true, min: 1, max: 20 },
  deliverySpeed: { type: String, enum: ["STANDARD", "EXPRESS"], required: true },
  lineItems: { type: lineItemsSchema, required: true },
  estimatedDeliveryDate: { type: Date, required: true },
  expiresAt: { type: Date, required: true }
}, { timestamps: true, versionKey: false });

quoteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("Quote", quoteSchema);
