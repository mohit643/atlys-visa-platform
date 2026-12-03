import multer from "multer";
import ApiError from "../utils/ApiError.js";

const allowedTypes = new Set(["image/jpeg", "image/png", "application/pdf"]);

export const uploadDocument = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(req, file, callback) {
    if (!allowedTypes.has(file.mimetype)) {
      return callback(new ApiError(415, "Only JPG, PNG, and PDF files are allowed"));
    }
    callback(null, true);
  }
}).single("file");

export const uploadPublicPhoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(req, file, callback) {
    if (!["image/jpeg", "image/png"].includes(file.mimetype)) {
      return callback(new ApiError(415, "Only JPG and PNG photos are allowed"));
    }
    callback(null, true);
  }
}).single("file");

export function verifyFileSignature(file) {
  const bytes = file?.buffer;
  if (!bytes || bytes.length < 4) throw new ApiError(400, "Uploaded file is empty or invalid");
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isPdf = bytes.subarray(0, 5).toString("ascii") === "%PDF-";
  const valid = (file.mimetype === "image/jpeg" && isJpeg)
    || (file.mimetype === "image/png" && isPng)
    || (file.mimetype === "application/pdf" && isPdf);
  if (!valid) throw new ApiError(415, "File contents do not match an allowed file type");
  return file.mimetype === "image/jpeg" ? "jpg" : file.mimetype === "image/png" ? "png" : "pdf";
}

export function handleUploadError(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    return next(new ApiError(err.code === "LIMIT_FILE_SIZE" ? 413 : 400, err.message));
  }
  next(err);
}
