import crypto from "node:crypto";
import razorpay from "../config/razorpay.js";
import Application from "../models/Application.js";
import Transaction from "../models/Transaction.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

function hmac(secret, value) {
  return crypto.createHmac("sha256", secret).update(value).digest();
}

function timingSafeHexEqual(actual, expected) {
  if (!/^[a-f\d]{64}$/i.test(actual || "")) return false;
  return crypto.timingSafeEqual(Buffer.from(actual, "hex"), expected);
}

function assertOwner(application, user) {
  if (!application) throw new ApiError(404, "Application not found");
  if (!["AGENT", "ADMIN"].includes(user.role) && application.userId.toString() !== user.id) {
    throw new ApiError(403, "You do not have access to this application");
  }
}

export const createOrder = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.validated.body.applicationId);
  assertOwner(application, req.user);
  if (application.status !== "DRAFT") throw new ApiError(409, "Application is not payable");
  if (application.fee.currency !== "INR") throw new ApiError(400, "Razorpay checkout currently supports INR only");
  const amount = Math.round(application.fee.total * 100);
  if (!Number.isSafeInteger(amount) || amount < 100) throw new ApiError(400, "Application fee is invalid");

  const existing = await Transaction.findOne({ applicationId: application._id, status: "CREATED" });
  if (existing) {
    return res.status(200).json(new ApiResponse(200, {
      orderId: existing.razorpayOrderId,
      amount: existing.amount,
      currency: existing.currency,
      keyId: process.env.RAZORPAY_KEY_ID
    }));
  }
  const order = await razorpay.orders.create({
    amount,
    currency: application.fee.currency,
    receipt: `visa-${application.id}`,
    notes: { applicationId: application.id, userId: req.user.id }
  });
  await Transaction.create({
    applicationId: application._id,
    userId: req.user.id,
    razorpayOrderId: order.id,
    amount,
    currency: order.currency,
    status: "CREATED"
  });
  res.status(201).json(new ApiResponse(201, {
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: process.env.RAZORPAY_KEY_ID
  }));
});

async function finalizePayment(transaction, paymentId) {
  const application = await Application.findById(transaction.applicationId);
  if (!application) throw new ApiError(404, "Payment application no longer exists");
  if (transaction.status === "SUCCESS" && application.status === "PAID") return application;
  if (transaction.status !== "CREATED" || application.status !== "DRAFT") {
    throw new ApiError(409, "Payment or application is no longer payable");
  }
  const bufferHours = Number(process.env.VISA_PROCESSING_BUFFER_HOURS || 24);
  if (!Number.isFinite(bufferHours) || bufferHours < 0) throw new ApiError(500, "Invalid processing buffer configuration");
  const promisedDeliveryDate = new Date(Date.now() + (application.processingHours + bufferHours) * 60 * 60 * 1000);
  const paidApplication = await Application.findOneAndUpdate(
    { _id: application._id, status: "DRAFT" },
    {
      $set: { status: "PAID", promisedDeliveryDate },
      $push: { timeline: { status: "PAID", message: "Payment confirmed" } }
    },
    { new: true }
  );
  if (!paidApplication) throw new ApiError(409, "Application is no longer payable");
  const paidTransaction = await Transaction.findOneAndUpdate(
    { _id: transaction._id, status: "CREATED" },
    { $set: { status: "SUCCESS", razorpayPaymentId: paymentId, paidAt: new Date() } },
    { new: true }
  );
  if (!paidTransaction) {
    await Application.updateOne(
      { _id: application._id, status: "PAID" },
      { $set: { status: "DRAFT" }, $unset: { promisedDeliveryDate: 1 }, $pull: { timeline: { status: "PAID" } } }
    );
    throw new ApiError(409, "Payment has already been processed");
  }
  return paidApplication;
}

export const verifyPayment = asyncHandler(async (req, res) => {
  const { applicationId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.validated.body;
  const transaction = await Transaction.findOne({ razorpayOrderId: razorpay_order_id, applicationId, userId: req.user.id });
  if (!transaction) throw new ApiError(404, "Payment order not found");
  const expected = hmac(process.env.RAZORPAY_KEY_SECRET, `${razorpay_order_id}|${razorpay_payment_id}`);
  if (!timingSafeHexEqual(razorpay_signature, expected)) throw new ApiError(400, "Invalid payment signature");
  const application = await finalizePayment(transaction, razorpay_payment_id);
  res.json(new ApiResponse(200, { applicationId: application.id, status: application.status }, "Payment verified"));
});

export const paymentWebhook = asyncHandler(async (req, res) => {
  const signature = req.get("x-razorpay-signature");
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !req.rawBody || !timingSafeHexEqual(signature, hmac(secret, req.rawBody))) {
    throw new ApiError(400, "Invalid webhook signature");
  }
  const event = req.body.event;
  const payment = req.body.payload?.payment?.entity;
  if (!payment?.order_id) return res.status(200).json({ received: true });

  const transaction = await Transaction.findOne({ razorpayOrderId: payment.order_id });
  if (!transaction) return res.status(200).json({ received: true });
  if (event === "payment.captured" || event === "order.paid") {
    if (transaction.status === "CREATED") await finalizePayment(transaction, payment.id);
  } else if (event === "payment.failed" && transaction.status === "CREATED") {
    await Transaction.updateOne({ _id: transaction._id, status: "CREATED" }, { $set: { status: "FAILED" } });
  }
  res.status(200).json({ received: true });
});

export const claimRefund = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.validated.body.applicationId);
  assertOwner(application, req.user);
  if (!application.promisedDeliveryDate || Date.now() <= application.promisedDeliveryDate.getTime()) {
    throw new ApiError(409, "The promised delivery date has not passed");
  }
  if (["APPROVED", "DELIVERED"].includes(application.status) || ["REFUND_REQUESTED", "REFUNDED"].includes(application.status)) {
    throw new ApiError(409, "This application is not eligible for a refund claim");
  }
  const transaction = await Transaction.findOne({ applicationId: application._id, status: "SUCCESS" });
  if (!transaction) throw new ApiError(404, "Successful payment not found");
  await Transaction.updateOne({ _id: transaction._id, status: "SUCCESS" }, {
    $set: { status: "REFUND_REQUESTED", refundReason: "Promised delivery date exceeded" }
  });
  application.status = "REFUND_REQUESTED";
  application.timeline.push({ status: "REFUND_REQUESTED", message: "Customer requested a late-delivery refund" });
  await application.save();
  res.json(new ApiResponse(200, { applicationId: application.id, status: application.status }, "Refund claim submitted"));
});
