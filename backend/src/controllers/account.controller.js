import User from "../models/User.js";
import Application from "../models/Application.js";
import PrivacyRequest from "../models/PrivacyRequest.js";
import SupportTicket from "../models/SupportTicket.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { createSignedDocumentUrl } from "../utils/signedUrl.js";

export const listSavedTravellers = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select("savedTravellers");
  if (!user) throw new ApiError(404, "User not found");
  res.json(new ApiResponse(200, user.savedTravellers));
});

export const createSavedTraveller = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select("savedTravellers");
  if (!user) throw new ApiError(404, "User not found");
  user.savedTravellers.push(req.validated.body);
  await user.save();
  res.status(201).json(new ApiResponse(201, user.savedTravellers.at(-1), "Traveller saved"));
});

export const listDocuments = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select("uploadedDocuments");
  if (!user) throw new ApiError(404, "User not found");
  const documents = user.uploadedDocuments.map((document) => ({
    id: document.id,
    format: document.format,
    resourceType: document.resourceType,
    createdAt: document.createdAt,
    signedUrl: createSignedDocumentUrl(document.publicId, document.format, document.resourceType)
  }));
  res.json(new ApiResponse(200, documents));
});

export const createPrivacyRequest = asyncHandler(async (req, res) => {
  const privacyRequest = await PrivacyRequest.create({
    userId: req.user.id,
    requestType: req.validated.body.requestType,
    consentGiven: req.validated.body.consentGiven
  });
  res.status(201).json(new ApiResponse(201, privacyRequest, "Privacy request submitted"));
});

export const supportAvailability = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, {
    liveChatAvailable: process.env.LIVE_SUPPORT_ENABLED === "true",
    channels: ["CHAT", "WHATSAPP", "CALL"],
    hours: process.env.SUPPORT_HOURS || "Hours are not configured",
    timezone: process.env.SUPPORT_TIMEZONE || "UTC"
  }));
});

export const createSupportTicket = asyncHandler(async (req, res) => {
  const { channel, subject, message, applicationId, consentGiven } = req.validated.body;
  if ((applicationId || channel === "WHATSAPP" || channel === "CALL") && !consentGiven) {
    throw new ApiError(400, "Consent is required before sharing contact or application details");
  }
  if (applicationId && !req.user) throw new ApiError(401, "Sign in before attaching an application");
  if (req.user && req.user.role !== "USER") throw new ApiError(403, "Support tickets are available to customer accounts");

  if (applicationId) {
    const application = await Application.findOne({ _id: applicationId, userId: req.user.id }).select("_id");
    if (!application) throw new ApiError(404, "Application not found");
  }
  const ticket = await SupportTicket.create({
    userId: req.user?.id,
    channel,
    subject,
    message,
    applicationId,
    consentGiven
  });
  res.status(201).json(new ApiResponse(201, {
    ticketId: ticket.id,
    channel: ticket.channel,
    status: ticket.status,
    createdAt: ticket.createdAt
  }, "Support ticket created"));
});
