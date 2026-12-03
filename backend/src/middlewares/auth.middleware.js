import jwt from "jsonwebtoken";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

export const authenticate = asyncHandler(async (req, res, next) => {
  const authorization = req.get("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : null;
  if (!token) throw new ApiError(401, "Authentication required");

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET, { algorithms: ["HS256"] });
  } catch {
    throw new ApiError(401, "Invalid or expired access token");
  }
  if (payload.type !== "access" || !payload.sub) throw new ApiError(401, "Invalid access token");

  const user = await User.findById(payload.sub).select("_id role isActive");
  if (!user || !user.isActive) throw new ApiError(401, "Account is unavailable");
  req.user = { id: user.id, role: user.role };
  next();
});

export const optionalAuthenticate = asyncHandler(async (req, res, next) => {
  const authorization = req.get("authorization");
  if (!authorization) return next();
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : null;
  if (!token) throw new ApiError(401, "Invalid access token");

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET, { algorithms: ["HS256"] });
  } catch {
    throw new ApiError(401, "Invalid or expired access token");
  }
  if (payload.type !== "access" || !payload.sub) throw new ApiError(401, "Invalid access token");

  const user = await User.findById(payload.sub).select("_id role isActive");
  if (!user || !user.isActive) throw new ApiError(401, "Account is unavailable");
  req.user = { id: user.id, role: user.role };
  next();
});

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, "Insufficient permissions"));
    }
    next();
  };
}
