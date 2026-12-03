import mongoose from "mongoose";

const ruleRefSchema = new mongoose.Schema({
  visaProductId: { type: mongoose.Schema.Types.ObjectId, ref: "CountryVisa" },
  sourceLabel: { type: String, trim: true, maxlength: 160 },
  sourceUrl: { type: String, trim: true, maxlength: 2048 },
  ruleFields: [{ type: String, trim: true, maxlength: 80 }],
  lastVerifiedAt: { type: Date }
}, { _id: false });

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ["user", "assistant"], required: true },
  content: { type: String, required: true, trim: true, maxlength: 5000 },
  sourcedRuleRef: { type: ruleRefSchema, default: undefined },
  createdAt: { type: Date, default: Date.now }
}, { _id: true });

const assistantSessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
  sessionTokenHash: { type: String, select: false },
  tripProfile: {
    passport: { type: String, trim: true, maxlength: 120 },
    residence: { type: String, trim: true, maxlength: 120 },
    destination: { type: String, trim: true, maxlength: 160 },
    travelDates: {
      arrival: { type: Date },
      departure: { type: Date }
    },
    purpose: { type: String, trim: true, maxlength: 500 },
    travellers: { type: Number, min: 1, max: 20, default: 1 }
  },
  messages: { type: [messageSchema], default: [] },
  status: { type: String, enum: ["ACTIVE", "HANDED_OVER"], default: "ACTIVE", index: true }
}, { timestamps: true, versionKey: false });

export default mongoose.model("AssistantSession", assistantSessionSchema);
