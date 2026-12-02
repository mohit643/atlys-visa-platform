import cloudinary from "../config/cloudinary.js";
import ApiError from "./ApiError.js";

export function createSignedDocumentUrl(publicId, format = "jpg", resourceType = "image") {
  if (!publicId || !/^[a-zA-Z0-9/_-]+$/.test(publicId) || !["image", "raw"].includes(resourceType)) {
    throw new ApiError(400, "Invalid document identifier");
  }
  const expiresAt = Math.floor(Date.now() / 1000) + 10 * 60;
  return cloudinary.utils.private_download_url(publicId, format, {
    resource_type: resourceType,
    type: "authenticated",
    expires_at: expiresAt,
    attachment: resourceType === "raw"
  });
}
