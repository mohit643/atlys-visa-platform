import bcrypt from "bcryptjs";
import Application from "../models/Application.js";
import AuditLog from "../models/AuditLog.js";
import CountryVisa from "../models/CountryVisa.js";
import Transaction from "../models/Transaction.js";
import User from "../models/User.js";
import razorpay from "../config/razorpay.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { createSignedDocumentUrl } from "../utils/signedUrl.js";

async function recordAudit(req, action, resourceType, resourceId, details = {}) {
  await AuditLog.create({
    actorId: req.user.id,
    action,
    resourceType,
    resourceId,
    details,
    ipAddress: req.ip
  });
}

export const listApplications = asyncHandler(async (req, res) => {
  const filter = req.validated.query.status ? { status: req.validated.query.status } : {};
  const applications = await Application.find(filter).sort({ createdAt: 1 }).limit(200).populate("userId", "name email");
  const result = applications.map((application) => {
    const data = application.toObject();
    data.documents = data.documents.map((document) => ({
      ...document,
      signedUrl: createSignedDocumentUrl(document.publicId, document.format, document.resourceType)
    }));
    return data;
  });
  res.json(new ApiResponse(200, result));
});

export const verifyDocument = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.validated.params.id);
  if (!application) throw new ApiError(404, "Application not found");
  if (!["PAID", "IN_REVIEW", "ACTION_REQUIRED"].includes(application.status)) {
    throw new ApiError(409, "Application is not in document review");
  }
  const document = application.documents.id(req.validated.body.documentId);
  if (!document) throw new ApiError(404, "Application document not found");
  const { decision, rejectionReason } = req.validated.body;
  document.status = decision === "APPROVED" ? "VERIFIED" : "REJECTED";
  document.rejectionReason = decision === "REJECTED" ? rejectionReason : undefined;
  document.verifiedBy = req.user.id;
  document.verifiedAt = new Date();
  if (decision === "REJECTED") {
    application.status = "ACTION_REQUIRED";
    application.timeline.push({ status: "ACTION_REQUIRED", message: `Document rejected: ${document.type}` });
  } else if (application.status === "ACTION_REQUIRED"
    && application.documents.every((item) => item.status !== "REJECTED")) {
    application.status = "PAID";
    application.timeline.push({ status: "PAID", message: "Replacement document accepted" });
  }
  await application.save();
  await recordAudit(req, `DOCUMENT_${decision}`, "Application", application._id, {
    documentId: document._id.toString(),
    documentType: document.type,
    rejectionReason: decision === "REJECTED" ? rejectionReason : undefined
  });
  res.json(new ApiResponse(200, application, "Document review saved"));
});

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.validated.params.id);
  if (!application) throw new ApiError(404, "Application not found");
  const { status, approvedVisaPdfUrl } = req.validated.body;
  const transitions = {
    PAID: ["IN_REVIEW", "READY_TO_SUBMIT", "SUBMITTED", "PROCESSING", "EMBASSY_SUBMITTED", "REFUSED", "REJECTED", "CANCELLED"],
    IN_REVIEW: ["READY_TO_SUBMIT", "ACTION_REQUIRED", "REFUSED", "REJECTED", "CANCELLED"],
    READY_TO_SUBMIT: ["SUBMITTED", "ACTION_REQUIRED", "CANCELLED"],
    SUBMITTED: ["PROCESSING", "ACTION_REQUIRED", "REFUSED", "REJECTED"],
    PROCESSING: ["APPROVED", "REFUSED", "REJECTED", "ACTION_REQUIRED"],
    EMBASSY_SUBMITTED: ["PROCESSING", "APPROVED", "REFUSED", "REJECTED", "ACTION_REQUIRED"],
    APPROVED: ["DELIVERED"],
    ACTION_REQUIRED: ["IN_REVIEW", "READY_TO_SUBMIT", "CANCELLED"]
  };
  if (!transitions[application.status]?.includes(status)) {
    throw new ApiError(409, `Cannot transition application from ${application.status} to ${status}`);
  }
  if (["SUBMITTED", "EMBASSY_SUBMITTED"].includes(status) && application.documents.some((document) => document.status !== "VERIFIED")) {
    throw new ApiError(409, "All application documents must be verified before embassy submission");
  }
  if (["SUBMITTED", "EMBASSY_SUBMITTED"].includes(status)) {
    const visa = await CountryVisa.findById(application.countryVisaId).select("requiredDocs");
    const travelers = application.coTravelers.length + 1;
    const hasRequiredDocs = visa?.requiredDocs.every((requiredType) => {
      const required = requiredType.toLowerCase();
      for (let travelerIndex = 0; travelerIndex < travelers; travelerIndex += 1) {
        const present = application.documents.some((document) =>
          document.travelerIndex === travelerIndex
          && document.type.toLowerCase() === required
          && document.status === "VERIFIED"
        );
        if (!present) return false;
      }
      return true;
    });
    if (!hasRequiredDocs) throw new ApiError(409, "All required documents must be verified for every traveler");
  }
  application.status = status;
  if (status === "APPROVED") application.approvedVisaPdfUrl = approvedVisaPdfUrl;
  application.timeline.push({ status, message: `Application status updated to ${status}` });
  await application.save();
  await recordAudit(req, "APPLICATION_STATUS_UPDATED", "Application", application._id, {
    status,
    approvedVisaPdfUrl: status === "APPROVED" ? approvedVisaPdfUrl : undefined
  });
  res.json(new ApiResponse(200, application, "Application status updated"));
});

export const createVisa = asyncHandler(async (req, res) => {
  const visa = await CountryVisa.create(req.validated.body);
  await recordAudit(req, "VISA_CREATED", "CountryVisa", visa._id, { slug: visa.slug });
  res.status(201).json(new ApiResponse(201, visa, "Visa configuration created"));
});

export const updateVisa = asyncHandler(async (req, res) => {
  const visa = await CountryVisa.findByIdAndUpdate(req.validated.params.id, req.validated.body, {
    new: true,
    runValidators: true
  });
  if (!visa) throw new ApiError(404, "Visa configuration not found");
  await recordAudit(req, "VISA_UPDATED", "CountryVisa", visa._id, { changes: req.validated.body });
  res.json(new ApiResponse(200, visa, "Visa configuration updated"));
});

export const deleteVisa = asyncHandler(async (req, res) => {
  const visa = await CountryVisa.findByIdAndUpdate(req.validated.params.id, { isActive: false }, { new: true });
  if (!visa) throw new ApiError(404, "Visa configuration not found");
  await recordAudit(req, "VISA_DEACTIVATED", "CountryVisa", visa._id);
  res.json(new ApiResponse(200, visa, "Visa configuration deactivated"));
});

export const createAgent = asyncHandler(async (req, res) => {
  const { name, email, password } = req.validated.body;
  const agent = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 12),
    role: "AGENT"
  });
  await recordAudit(req, "AGENT_CREATED", "User", agent._id, { email: agent.email });
  res.status(201).json(new ApiResponse(201, {
    id: agent.id,
    name: agent.name,
    email: agent.email,
    role: agent.role
  }, "Agent created"));
});

export const listAgents = asyncHandler(async (req, res) => {
  const agents = await User.find({ role: "AGENT", isActive: true }).select("name email createdAt").sort({ createdAt: -1 });
  res.json(new ApiResponse(200, agents));
});

export const listRefundRequests = asyncHandler(async (req, res) => {
  const transactions = await Transaction.find({ status: "REFUND_REQUESTED" })
    .sort({ createdAt: 1 })
    .populate({
      path: "applicationId",
      select: "countryName visaType fee promisedDeliveryDate userId",
      populate: { path: "userId", select: "name email" }
    });
  const requests = transactions.filter((transaction) => transaction.applicationId).map((transaction) => ({
    transactionId: transaction.id,
    applicationId: transaction.applicationId.id,
    applicantName: transaction.applicationId.userId?.name || "Traveler",
    applicantEmail: transaction.applicationId.userId?.email || "",
    country: transaction.applicationId.countryName,
    visaType: transaction.applicationId.visaType,
    amount: transaction.amount / 100,
    currency: transaction.currency,
    promisedDeliveryDate: transaction.applicationId.promisedDeliveryDate
  }));
  res.json(new ApiResponse(200, requests));
});

export const approveRefund = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findById(req.validated.params.paymentId);
  if (!transaction) throw new ApiError(404, "Payment not found");
  if (transaction.status !== "REFUND_REQUESTED" || !transaction.razorpayPaymentId) {
    throw new ApiError(409, "Payment is not awaiting a refund");
  }
  const refund = await razorpay.payments.refund(transaction.razorpayPaymentId, {
    amount: transaction.amount,
    notes: { applicationId: transaction.applicationId.toString(), reason: transaction.refundReason || "Approved by admin" }
  });
  const updated = await Transaction.findOneAndUpdate(
    { _id: transaction._id, status: "REFUND_REQUESTED" },
    { $set: { status: "REFUNDED", razorpayRefundId: refund.id, refundedAt: new Date() } },
    { new: true }
  );
  if (!updated) throw new ApiError(409, "Refund status changed while processing");
  const application = await Application.findByIdAndUpdate(transaction.applicationId, {
    $set: { status: "REFUNDED" },
    $push: { timeline: { status: "REFUNDED", message: "Refund processed" } }
  }, { new: true });
  if (!application) throw new ApiError(404, "Refund application not found");
  await recordAudit(req, "REFUND_APPROVED", "Transaction", transaction._id, { refundId: refund.id });
  res.json(new ApiResponse(200, { transaction: updated, application }, "Refund processed"));
});

export const analytics = asyncHandler(async (req, res) => {
  const [revenue, totalApplications, statusBreakdown] = await Promise.all([
    Transaction.aggregate([
      { $match: { status: "SUCCESS" } },
      { $group: { _id: null, amount: { $sum: "$amount" }, currency: { $first: "$currency" } } }
    ]),
    Application.countDocuments(),
    Application.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
  ]);
  res.json(new ApiResponse(200, {
    totalRevenue: (revenue[0]?.amount || 0) / 100,
    currency: revenue[0]?.currency || "INR",
    totalApplications,
    statusBreakdown: Object.fromEntries(statusBreakdown.map((item) => [item._id, item.count]))
  }));
});
