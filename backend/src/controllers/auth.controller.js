import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const cookieOptions = () => ({
  httpOnly: true,
  secure: true,
  sameSite: "strict",
  path: "/api/v1/auth",
  maxAge: 7 * 24 * 60 * 60 * 1000
});

function hashRefreshToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function matchesRefreshToken(token, storedHash) {
  if (!storedHash || !/^[a-f\d]{64}$/i.test(storedHash)) return false;
  const candidate = Buffer.from(hashRefreshToken(token), "hex");
  const stored = Buffer.from(storedHash, "hex");
  return crypto.timingSafeEqual(candidate, stored);
}

function createTokens(userId, role) {
  const accessToken = jwt.sign({ type: "access", role }, process.env.JWT_ACCESS_SECRET, {
    subject: userId,
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
    algorithm: "HS256"
  });
  const refreshToken = jwt.sign({ type: "refresh", role, jti: crypto.randomUUID() }, process.env.JWT_REFRESH_SECRET, {
    subject: userId,
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
    algorithm: "HS256"
  });
  return { accessToken, refreshToken };
}

function respondWithTokens(res, user, tokens, statusCode = 200) {
  res.cookie("refreshToken", tokens.refreshToken, cookieOptions());
  res.status(statusCode).json(new ApiResponse(statusCode, {
    accessToken: tokens.accessToken,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, locale: user.locale || "en" }
  }));
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, nationality, locale } = req.validated.body;
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, password: passwordHash, phone, nationality, locale, role: "USER" });
  const tokens = createTokens(user.id, user.role);
  user.refreshTokenHash = hashRefreshToken(tokens.refreshToken);
  await user.save();
  respondWithTokens(res, user, tokens, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validated.body;
  const user = await User.findOne({ email, isActive: true }).select("+password +refreshTokenHash");
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new ApiError(401, "Invalid email or password");
  }
  const tokens = createTokens(user.id, user.role);
  user.refreshTokenHash = hashRefreshToken(tokens.refreshToken);
  await user.save();
  respondWithTokens(res, user, tokens);
});

export const refreshToken = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) throw new ApiError(401, "Refresh token required");
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET, { algorithms: ["HS256"] });
  } catch {
    throw new ApiError(401, "Invalid or expired refresh token");
  }
  if (payload.type !== "refresh" || !payload.sub) throw new ApiError(401, "Invalid refresh token");

  const user = await User.findById(payload.sub).select("+refreshTokenHash");
  if (!user?.isActive || !matchesRefreshToken(token, user.refreshTokenHash)) {
    throw new ApiError(401, "Refresh token has been revoked");
  }
  const tokens = createTokens(user.id, user.role);
  const nextHash = hashRefreshToken(tokens.refreshToken);
  const rotated = await User.findOneAndUpdate(
    { _id: user._id, refreshTokenHash: user.refreshTokenHash },
    { $set: { refreshTokenHash: nextHash } },
    { new: true }
  );
  if (!rotated) throw new ApiError(401, "Refresh token has already been used");
  respondWithTokens(res, rotated, tokens);
});

export const logout = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user.id }, { $unset: { refreshTokenHash: 1 } });
  const { maxAge, ...clearOptions } = cookieOptions();
  res.clearCookie("refreshToken", clearOptions);
  res.status(200).json(new ApiResponse(200, null, "Logged out"));
});

export const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select("name email phone nationality locale role createdAt");
  if (!user) throw new ApiError(404, "User not found");
  res.json(new ApiResponse(200, user));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user.id, req.validated.body, {
    new: true,
    runValidators: true,
    select: "name email phone nationality locale role"
  });
  if (!user) throw new ApiError(404, "User not found");
  res.json(new ApiResponse(200, user, "Profile updated"));
});
