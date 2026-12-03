import CountryVisa from "../models/CountryVisa.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { generateGeminiJson } from "../services/ai.service.js";
import { countryCodes } from "../config/countries.js";
import { verifyFileSignature } from "../middlewares/upload.middleware.js";

const DISCLAIMER = "This result is a preparation aid only. It is not a visa decision or eligibility guarantee.";

function documentMatch(expected, supplied) {
  const normalize = (value) => value.toLocaleLowerCase().replace(/[^a-z0-9]/g, "");
  const expectedValue = normalize(expected);
  return supplied.some((item) => {
    const suppliedValue = normalize(item);
    return suppliedValue.includes(expectedValue) || expectedValue.includes(suppliedValue);
  });
}

export const checkPhoto = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "A photo file is required");
  const format = verifyFileSignature(req.file);
  const mimeType = format === "png" ? "image/png" : "image/jpeg";
  const result = await generateGeminiJson(
    'Assess only visible photo quality for a centered single face, plain light background, neutral expression, and clear unobstructed face. Return JSON {"compliant": boolean, "issues": string[]}. Do not identify the person or claim official compliance.',
    [{ inlineData: { mimeType, data: req.file.buffer.toString("base64") } }]
  );
  const validResult = result && typeof result.compliant === "boolean" && Array.isArray(result.issues);
  const compliance = validResult
    ? {
      compliant: result.compliant,
      issues: result.issues.filter((issue) => typeof issue === "string").slice(0, 10).map((issue) => issue.slice(0, 300))
    }
    : {
      compliant: false,
      issues: ["Automated photo analysis is unavailable; manual review is recommended."]
    };
  res.json(new ApiResponse(200, {
    compliance,
    manualReviewRequired: !validResult || !compliance.compliant,
    disclaimer: DISCLAIMER
  }, validResult ? "Photo check completed" : "Photo check unavailable; manual review required"));
});

export const checkRequirements = asyncHandler(async (req, res) => {
  const { destinationSlug, documents } = req.validated.body;
  const visa = await CountryVisa.findOne({ slug: destinationSlug, isActive: true });
  if (!visa) throw new ApiError(404, "Destination is not available");
  const missingDocuments = visa.requiredDocs.filter((required) => !documentMatch(required, documents));
  res.json(new ApiResponse(200, {
    destinationSlug: visa.slug,
    destinationCountry: visa.countryName,
    visaType: visa.visaType,
    requiredDocuments: visa.requiredDocs,
    suppliedDocuments: documents,
    missingDocuments,
    sourcedRuleRef: {
      sourceLabel: "TripPermit destination rules catalog",
      sourceUrl: visa.rulesSourceUrl || null,
      lastVerifiedAt: visa.rulesLastVerifiedAt || null
    },
    disclaimer: DISCLAIMER
  }));
});

export const runPrecheck = asyncHandler(async (req, res) => {
  const input = req.validated.body;
  if (!countryCodes.includes(input.passportCountry) || !countryCodes.includes(input.residenceCountry)) {
    throw new ApiError(400, "Passport or residence country is not currently supported");
  }
  const visa = await CountryVisa.findOne({ slug: input.destinationSlug, isActive: true });
  if (!visa) throw new ApiError(404, "Destination is not available");
  const missingDocuments = visa.requiredDocs.filter((required) => !documentMatch(required, input.documents));
  const leadTimeHours = input.travelDate ? (input.travelDate.getTime() - Date.now()) / 3600000 : null;
  res.json(new ApiResponse(200, {
    destinationCountry: visa.countryName,
    visaType: visa.visaType,
    travellerCount: input.travellerCount,
    preparationStatus: missingDocuments.length ? "DOCUMENTS_TO_PREPARE" : "READY_FOR_REVIEW",
    missingDocuments,
    processingEstimateHours: visa.processingHours,
    travelTimingNote: leadTimeHours !== null && leadTimeHours < visa.processingHours
      ? "Your planned travel date is earlier than the catalogue processing estimate."
      : null,
    disclaimer: DISCLAIMER
  }));
});
