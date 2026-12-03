import mongoose from "mongoose";

const aiAnalysisSchema = new mongoose.Schema({
  quotedReasons: [{ type: String, trim: true, maxlength: 2000 }],
  suggestedFixes: [{ type: String, trim: true, maxlength: 2000 }],
  disclaimer: { type: String, required: true, trim: true, maxlength: 1000 }
}, { _id: false });

const recoveryCaseSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  destinationCountry: { type: String, required: true, trim: true, maxlength: 120 },
  refusalText: { type: String, trim: true, maxlength: 20000 },
  documentPublicId: { type: String, trim: true, maxlength: 255 },
  aiAnalysis: { type: aiAnalysisSchema, required: true },
  status: { type: String, enum: ["ANALYZED", "SPECIALIST_REVIEW"], default: "ANALYZED", index: true }
}, { timestamps: true, versionKey: false });

export default mongoose.model("RecoveryCase", recoveryCaseSchema);
