import ApiError from "../utils/ApiError.js";

export function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, req, res, next) {
  const statusCode = Number.isInteger(err.statusCode) ? err.statusCode
    : err.name === "ValidationError" ? 400
      : err.code === 11000 ? 409 : 500;
  if (statusCode >= 500) console.error(err);
  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? "Internal server error" : err.message,
    ...(err.details ? { details: err.details } : {})
  });
}
