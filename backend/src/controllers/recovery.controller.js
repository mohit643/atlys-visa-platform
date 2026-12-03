import RecoveryCase from "../models/RecoveryCase.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { createSignedDocumentUrl } from "../utils/signedUrl.js";
import { generateGeminiJson } from "../services/ai.service.js";

const DISCLAIMER = "This AI-generated interpretation is not legal or immigration advice and does not guarantee a visa outcome. Review the original refusal and consult a qualified specialist where appropriate.";
const MAX_FILE_BYTES = 5 * 1024 * 1024;

async function loadOwnedRefusalFile(userId, publicId) {
  const user = await User.findById(userId).select("uploadedDocuments");
  const document = user?.uploadedDocuments.find((item) => item.publicId === publicId);
  if (!document) throw new ApiError(404, "Uploaded refusal document not found");
  if (!["image", "raw"].includes(document.resourceType) || !["jpg", "jpeg", "png", "pdf"].includes(document.format.toLowerCase())) {
    throw new ApiError(415, "Unsupported refusal document format");
  }
  const signedUrl = createSignedDocumentUrl(document.publicId, document.format, document.resourceType);
  const response = await fetch(signedUrl, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new ApiError(502, "Unable to retrieve the uploaded refusal document");
  const size = Number(response.headers.get("content-length") || 0);
  if (size > MAX_FILE_BYTES) throw new ApiError(413, "Refusal document is too large to analyze");
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length > MAX_FILE_BYTES) throw new ApiError(413, "Refusal document is too large to analyze");
  const format = document.format.toLowerCase();
  const mimeType = format === "pdf" ? "application/pdf" : format === "png" ? "image/png" : "image/jpeg";
  return {
    document,
    part: { inlineData: { mimeType, data: buffer.toString("base64") } }
  };
}

function normalizeAnalysis(result) {
  if (!result || !Array.isArray(result.quotedReasons) || !Array.isArray(result.suggestedFixes)) return null;
  return {
    quotedReasons: result.quotedReasons.filter((item) => typeof item === "string").slice(0, 10).map((item) => item.trim().slice(0, 1000)),
    suggestedFixes: result.suggestedFixes.filter((item) => typeof item === "string").slice(0, 10).map((item) => item.trim().slice(0, 1000)),
    disclaimer: DISCLAIMER
  };
}

export const createRecoveryCase = asyncHandler(async (req, res) => {
  const { destinationCountry, refusalText = "", documentPublicId } = req.validated.body;
  const parts = [];
  if (documentPublicId) {
    const uploaded = await loadOwnedRefusalFile(req.user.id, documentPublicId);
    parts.push(uploaded.part);
  }

  const result = await generateGeminiJson(
    `Analyze the supplied immigration refusal text/document for the destination ${JSON.stringify(destinationCountry)}. Return JSON with keys quotedReasons (array of short exact reasons explicitly stated in the refusal) and suggestedFixes (array of practical evidence items to review). Do not invent quotation marks or claim that a reapplication will succeed. If the source is unclear, return empty arrays. Refusal text: ${JSON.stringify(refusalText.slice(0, 12000))}`,
    parts
  );
  const normalizedAnalysis = normalizeAnalysis(result);
  const aiAnalysis = normalizedAnalysis || {
    quotedReasons: refusalText ? ["Review the refusal grounds stated in the original document."] : [],
    suggestedFixes: [
      "Compare each stated reason with the evidence requested by the destination authority.",
      "Correct factual inconsistencies and provide clear supporting documents.",
      "Consider qualified immigration advice for complex cases."
    ],
    disclaimer: DISCLAIMER
  };
  const recoveryCase = await RecoveryCase.create({
    userId: req.user.id,
    destinationCountry,
    refusalText: refusalText || undefined,
    documentPublicId,
    aiAnalysis,
    status: normalizedAnalysis ? "ANALYZED" : "SPECIALIST_REVIEW"
  });
  res.status(201).json(new ApiResponse(201, recoveryCase, "Recovery case created"));
});

export const getRecoveryCase = asyncHandler(async (req, res) => {
  const recoveryCase = await RecoveryCase.findOne({
    _id: req.validated.params.id,
    userId: req.user.id
  });
  if (!recoveryCase) throw new ApiError(404, "Recovery case not found");
  res.json(new ApiResponse(200, recoveryCase));
});
