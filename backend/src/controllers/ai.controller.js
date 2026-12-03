import cloudinary from "../config/cloudinary.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { createSignedDocumentUrl } from "../utils/signedUrl.js";
import { generateGeminiJson } from "../services/ai.service.js";

async function loadOwnedImage(userId, publicId, format) {
  const user = await User.findById(userId).select("uploadedDocuments");
  const document = user?.uploadedDocuments.find((item) => item.publicId === publicId);
  if (!document) throw new ApiError(404, "Uploaded document not found");
  if (document.resourceType !== "image" || !["jpg", "jpeg", "png", "webp"].includes(document.format.toLowerCase())) {
    throw new ApiError(415, "This operation requires an image document");
  }
  if (format && format !== document.format) throw new ApiError(400, "Document format does not match");
  const url = createSignedDocumentUrl(document.publicId, document.format, "image");
  const response = await fetch(url);
  if (!response.ok) throw new ApiError(502, "Unable to retrieve the uploaded image");
  const arrayBuffer = await response.arrayBuffer();
  if (arrayBuffer.byteLength > 5 * 1024 * 1024) throw new ApiError(413, "Image is too large for AI processing");
  const mimeType = document.format.toLowerCase() === "png" ? "image/png" : "image/jpeg";
  return { document, mimeType, data: Buffer.from(arrayBuffer).toString("base64") };
}

async function geminiJson(prompt, image) {
  return generateGeminiJson(prompt, [
    { inlineData: { mimeType: image.mimeType, data: image.data } }
  ]);
}

export const extractPassport = asyncHandler(async (req, res) => {
  const { publicId, format } = req.validated.body;
  const image = await loadOwnedImage(req.user.id, publicId, format);
  const data = await geminiJson(
    'Read the passport image and return only JSON with keys firstName, lastName, passportNumber, dob, expiryDate, gender. Use ISO YYYY-MM-DD dates, null for unreadable values, and do not infer missing data.',
    image
  );
  if (!data) {
    return res.json(new ApiResponse(200, {
      firstName: null,
      lastName: null,
      passportNumber: null,
      dob: null,
      expiryDate: null,
      gender: null,
      manualReviewRequired: true
    }, "AI extraction unavailable; enter details manually"));
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new ApiError(502, "AI service returned an invalid passport response");
  }
  const stringOrNull = (value) => typeof value === "string" ? value.slice(0, 256) : null;
  const output = {
    firstName: stringOrNull(data.firstName),
    lastName: stringOrNull(data.lastName),
    passportNumber: stringOrNull(data.passportNumber),
    dob: stringOrNull(data.dob),
    expiryDate: stringOrNull(data.expiryDate),
    gender: stringOrNull(data.gender)
  };
  res.json(new ApiResponse(200, output));
});

export const processPhoto = asyncHandler(async (req, res) => {
  const { publicId, format } = req.validated.body;
  const image = await loadOwnedImage(req.user.id, publicId, format);
  const compliance = await geminiJson(
    'Assess this visa application photo for a centered single face, plain light background, neutral expression, and clear unobstructed face. Return only JSON: {"compliant": boolean, "issues": string[]}. Do not identify the person.',
    image
  );
  if (!compliance) {
    return res.json(new ApiResponse(200, {
      processed: false,
      compliance: {
        compliant: false,
        issues: ["Automated photo analysis is unavailable; manual review is recommended."]
      },
      manualReviewRequired: true
    }, "Photo analysis unavailable; manual review required"));
  }
  if (typeof compliance.compliant !== "boolean" || !Array.isArray(compliance.issues)) {
    throw new ApiError(502, "AI service returned an invalid compliance result");
  }
  const result = await cloudinary.uploader.explicit(publicId, {
    type: "authenticated",
    resource_type: "image",
    eager: [{ effect: "background_removal", background: "white", format: "jpg" }],
    eager_async: false
  });
  res.json(new ApiResponse(200, {
    processed: Boolean(result.eager?.length),
    compliance: {
      compliant: compliance.compliant,
      issues: compliance.issues.filter((issue) => typeof issue === "string").slice(0, 20)
    }
  }));
});
