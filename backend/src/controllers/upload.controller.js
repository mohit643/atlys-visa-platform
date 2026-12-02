import crypto from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { createSignedDocumentUrl } from "../utils/signedUrl.js";
import { verifyFileSignature } from "../middlewares/upload.middleware.js";

function uploadBuffer(buffer, options) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      if (!result) return reject(new Error("Cloudinary returned no upload result"));
      resolve(result);
    });
    stream.end(buffer);
  });
}

export const uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "A document file is required");
  const format = verifyFileSignature(req.file);
  const resourceType = format === "pdf" ? "raw" : "image";
  const result = await uploadBuffer(req.file.buffer, {
    public_id: `users/${req.user.id}/${crypto.randomUUID()}`,
    resource_type: resourceType,
    type: "authenticated",
    overwrite: false,
    invalidate: false,
    format
  });
  const metadata = { publicId: result.public_id, format: result.format || format, resourceType, createdAt: new Date() };
  const user = await User.findByIdAndUpdate(req.user.id, { $push: { uploadedDocuments: metadata } }, { new: true });
  if (!user) throw new ApiError(404, "User not found");
  res.status(201).json(new ApiResponse(201, {
    publicId: metadata.publicId,
    format: metadata.format,
    resourceType,
    signedUrl: createSignedDocumentUrl(metadata.publicId, metadata.format, resourceType)
  }, "Document uploaded securely"));
});
