import Application from "../models/Application.js";
import CountryVisa from "../models/CountryVisa.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { createSignedDocumentUrl } from "../utils/signedUrl.js";

function assertApplicationAccess(application, user) {
  if (!application) throw new ApiError(404, "Application not found");
  if (!["AGENT", "ADMIN"].includes(user.role) && application.userId.toString() !== user.id) {
    throw new ApiError(403, "You do not have access to this application");
  }
}

async function prepareDocuments(userId, documents, travelerCount) {
  if (!documents) return undefined;
  const user = await User.findById(userId).select("uploadedDocuments");
  const uploads = new Map((user?.uploadedDocuments || []).map((document) => [document.publicId, document]));
  const requested = new Set();
  return documents.map((document) => {
    if (document.travelerIndex > travelerCount) {
      throw new ApiError(400, "Document refers to an unknown traveler");
    }
    if (requested.has(document.publicId)) throw new ApiError(400, "Duplicate document reference");
    requested.add(document.publicId);
    const metadata = uploads.get(document.publicId);
    if (!metadata) throw new ApiError(400, "Every application document must belong to the current user");
    return {
      ...document,
      format: metadata.format,
      resourceType: metadata.resourceType,
      status: "PENDING"
    };
  });
}

function calculateFee(visa, travelerCount) {
  if (!visa) throw new ApiError(404, "Visa configuration not found");
  const perTravelerCents = ["visaFee", "serviceFee", "taxes"]
    .map((key) => Math.round(visa.fees[key] * 100))
    .reduce((sum, value) => sum + value, 0);
  const totalCents = perTravelerCents * travelerCount;
  if (!Number.isSafeInteger(totalCents) || totalCents < 1) {
    throw new ApiError(400, "Visa fee configuration is invalid");
  }
  return {
    visaFee: Math.round(visa.fees.visaFee * 100) * travelerCount / 100,
    serviceFee: Math.round(visa.fees.serviceFee * 100) * travelerCount / 100,
    taxes: Math.round(visa.fees.taxes * 100) * travelerCount / 100,
    total: totalCents / 100,
    currency: visa.fees.currency
  };
}

export const createApplication = asyncHandler(async (req, res) => {
  const input = req.validated.body;
  const visa = await CountryVisa.findOne({ _id: input.countryVisaId, isActive: true });
  if (!visa) throw new ApiError(404, "Active visa configuration not found");
  const travelers = input.coTravelers.length + 1;
  const documents = await prepareDocuments(req.user.id, input.documents, input.coTravelers.length);
  const fee = calculateFee(visa, travelers);
  const application = await Application.create({
    userId: req.user.id,
    countryVisaId: visa._id,
    countryName: visa.countryName,
    visaType: visa.visaType,
    processingHours: visa.processingHours,
    travelDates: input.travelDates,
    coTravelers: input.coTravelers,
    documents,
    fee,
    timeline: [{ status: "DRAFT", message: "Application draft created" }]
  });
  res.status(201).json(new ApiResponse(201, application, "Application created"));
});

export const updateApplication = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.validated.params.id);
  assertApplicationAccess(application, req.user);
  if (!["DRAFT", "ACTION_REQUIRED"].includes(application.status)) {
    throw new ApiError(409, "Only draft or action-required applications can be updated");
  }
  const input = req.validated.body;
  if (application.status === "ACTION_REQUIRED" && Object.keys(input).some((key) => key !== "documents")) {
    throw new ApiError(409, "Only rejected documents can be re-uploaded at this stage");
  }
  if (input.countryVisaId) {
    const visa = await CountryVisa.findOne({ _id: input.countryVisaId, isActive: true });
    if (!visa) throw new ApiError(404, "Active visa configuration not found");
    application.countryVisaId = visa._id;
    application.countryName = visa.countryName;
    application.visaType = visa.visaType;
    application.processingHours = visa.processingHours;
    application.fee = calculateFee(visa, (input.coTravelers || application.coTravelers).length + 1);
  }
  if (input.travelDates) application.travelDates = input.travelDates;
  if (input.coTravelers) {
    application.coTravelers = input.coTravelers;
    const visa = await CountryVisa.findById(application.countryVisaId);
    if (!visa) throw new ApiError(404, "Visa configuration not found");
    application.fee = calculateFee(visa, input.coTravelers.length + 1);
  }
  if (input.documents) {
    const prepared = await prepareDocuments(req.user.id, input.documents, (input.coTravelers || application.coTravelers).length);
    if (application.status === "ACTION_REQUIRED") {
      if (prepared.some((replacement) => !application.documents.some((doc) =>
        doc.status === "REJECTED"
        && doc.travelerIndex === replacement.travelerIndex
        && doc.type === replacement.type
      ))) {
        throw new ApiError(400, "Only rejected documents can be replaced");
      }
      for (const replacement of prepared) {
        const index = application.documents.findIndex((doc) =>
          doc.status === "REJECTED"
          && doc.travelerIndex === replacement.travelerIndex
          && doc.type === replacement.type
        );
        if (index >= 0) application.documents[index] = replacement;
        else throw new ApiError(400, "Rejected document was not found");
      }
      application.timeline.push({ status: "ACTION_REQUIRED", message: "Replacement documents submitted for review" });
    } else {
      application.documents = prepared;
      application.timeline.push({ status: "DRAFT", message: "Application details or documents updated" });
    }
  }
  if (application.documents.some((document) => document.travelerIndex > application.coTravelers.length)) {
    throw new ApiError(400, "A traveler with attached documents cannot be removed");
  }
  if (!input.documents) {
    application.timeline.push({ status: application.status, message: "Application details updated" });
  }
  await application.save();
  res.json(new ApiResponse(200, application, "Application updated"));
});

export const listMyApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ userId: req.user.id }).sort({ createdAt: -1 });
  res.json(new ApiResponse(200, applications));
});

export const getApplication = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.validated.params.id);
  assertApplicationAccess(application, req.user);
  const data = application.toObject();
  data.documents = data.documents.map((document) => ({
    ...document,
    signedUrl: createSignedDocumentUrl(document.publicId, document.format, document.resourceType)
  }));
  res.json(new ApiResponse(200, data));
});
