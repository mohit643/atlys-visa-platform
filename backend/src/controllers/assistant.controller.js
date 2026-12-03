import crypto from "node:crypto";
import AssistantSession from "../models/AssistantSession.js";
import CountryVisa from "../models/CountryVisa.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { generateGeminiJson } from "../services/ai.service.js";

const DISCLAIMER = "This is general travel information, not an eligibility decision or immigration advice. Confirm current requirements with the relevant authority.";

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function matchesToken(token, storedHash) {
  if (!token || !/^[a-f\d]{64}$/i.test(storedHash || "")) return false;
  const actual = Buffer.from(hashToken(token), "hex");
  const expected = Buffer.from(storedHash, "hex");
  return crypto.timingSafeEqual(actual, expected);
}

function safeText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

async function findVisa(destination) {
  const target = safeText(destination, 160);
  if (!target) return null;
  const slug = target.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const bySlug = await CountryVisa.findOne({ slug, isActive: true });
  if (bySlug) return bySlug;
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return CountryVisa.findOne({ countryName: new RegExp(`^${escaped}$`, "i"), isActive: true });
}

export const createAssistantSession = asyncHandler(async (req, res) => {
  const sessionToken = req.user ? undefined : crypto.randomBytes(32).toString("base64url");
  const session = await AssistantSession.create({
    userId: req.user?.id,
    sessionTokenHash: sessionToken ? hashToken(sessionToken) : undefined,
    tripProfile: req.validated.body.tripProfile
  });
  res.status(201).json(new ApiResponse(201, {
    sessionId: session.id,
    ...(sessionToken ? { sessionToken } : {}),
    tripProfile: session.tripProfile,
    status: session.status
  }, "Assistant session created"));
});

export const sendAssistantMessage = asyncHandler(async (req, res) => {
  const session = await AssistantSession.findById(req.validated.params.id).select("+sessionTokenHash");
  if (!session) throw new ApiError(404, "Assistant session not found");
  if (session.userId) {
    if (!req.user || session.userId.toString() !== req.user.id) throw new ApiError(404, "Assistant session not found");
  } else if (!matchesToken(req.get("x-assistant-session-token"), session.sessionTokenHash)) {
    throw new ApiError(404, "Assistant session not found");
  }
  if (session.status === "HANDED_OVER") throw new ApiError(409, "This session has been handed over to a specialist");

  const { message, tripProfile, handover } = req.validated.body;
  if (tripProfile) {
    const currentProfile = session.toObject().tripProfile || {};
    session.tripProfile = { ...currentProfile, ...tripProfile };
  }
  session.messages.push({ role: "user", content: message });

  const extraction = await generateGeminiJson(
    `Extract only clearly stated trip fields from the user message. Return JSON with keys destination, passportCountry, residenceCountry, purpose, travellerCount. Use empty strings or null for unknowns and do not infer. Message: ${JSON.stringify(message)}`
  );
  const extractedProfile = {
    destination: safeText(extraction?.destination, 160),
    passport: safeText(extraction?.passportCountry, 120),
    residence: safeText(extraction?.residenceCountry, 120),
    purpose: safeText(extraction?.purpose, 500),
    travellers: Number.isInteger(extraction?.travellerCount) && extraction.travellerCount >= 1 && extraction.travellerCount <= 20
      ? extraction.travellerCount
      : undefined
  };
  const profile = session.toObject().tripProfile || {};
  for (const [key, value] of Object.entries(extractedProfile)) {
    if (value && !profile[key]) profile[key] = value;
  }
  session.tripProfile = profile;
  const visa = await findVisa(profile.destination);
  let summary;
  let checks = [];
  let sourcedRuleRef;

  if (visa) {
    const ruleFields = ["visaType", "description", "requiredDocs", "processingHours"];
    sourcedRuleRef = {
      visaProductId: visa._id,
      sourceLabel: "TripPermit destination rules catalog",
      sourceUrl: visa.rulesSourceUrl || undefined,
      ruleFields,
      lastVerifiedAt: visa.rulesLastVerifiedAt || undefined
    };
    const facts = {
      destination: visa.countryName,
      visaType: visa.visaType,
      description: visa.description,
      requiredDocuments: visa.requiredDocs,
      processingHours: visa.processingHours
    };
    const generated = await generateGeminiJson(
      `Using only the supplied catalog facts, return JSON {summary: string, checks: string[]}. Do not decide or predict eligibility, do not add facts, and say requirements must be verified with the authority. Facts: ${JSON.stringify(facts)}`
    );
    summary = safeText(generated?.summary, 2500) || `${visa.visaType} is listed for ${visa.countryName}. The catalog lists an estimated ${visa.processingHours} processing hours and these documents: ${visa.requiredDocs.join(", ")}.`;
    checks = Array.isArray(generated?.checks)
      ? generated.checks.filter((item) => typeof item === "string").slice(0, 8).map((item) => item.slice(0, 300))
      : visa.requiredDocs.slice(0, 8);
  } else {
    summary = "I couldn’t match that destination to an active TripPermit catalog entry. Choose a destination from the list or contact a specialist for current requirements.";
    checks = ["Confirm the destination spelling", "Check the destination authority’s official travel guidance"];
  }

  const content = `${summary}\n\n${DISCLAIMER}`;
  const assistantMessage = {
    role: "assistant",
    content,
    ...(sourcedRuleRef ? { sourcedRuleRef } : {})
  };
  session.messages.push(assistantMessage);
  if (handover) session.status = "HANDED_OVER";
  await session.save();

  res.json(new ApiResponse(200, {
    sessionId: session.id,
    message: assistantMessage,
    tripProfile: session.tripProfile,
    recommendation: {
      title: visa ? `${visa.countryName} trip check` : "Trip requirements check",
      status: visa ? "Review the listed requirements" : "Choose a supported destination",
      checks,
      source: sourcedRuleRef?.sourceLabel || "Destination authority guidance",
      sourceUrl: sourcedRuleRef?.sourceUrl || null,
      lastVerifiedAt: sourcedRuleRef?.lastVerifiedAt || null
    },
    status: session.status,
    disclaimer: DISCLAIMER
  }));
});
