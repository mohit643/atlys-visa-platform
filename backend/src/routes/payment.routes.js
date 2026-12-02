import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import { createOrderSchema, verifyPaymentSchema, claimRefundSchema } from "../validators/payment.validator.js";
import { createOrder, verifyPayment, paymentWebhook, claimRefund } from "../controllers/payment.controller.js";

const router = Router();
router.post("/webhook", paymentWebhook);
router.post("/create-order", authenticate, authorize("USER"), validate(createOrderSchema), createOrder);
router.post("/verify", authenticate, authorize("USER"), validate(verifyPaymentSchema), verifyPayment);
router.post("/claim-refund", authenticate, authorize("USER"), validate(claimRefundSchema), claimRefund);

export default router;
