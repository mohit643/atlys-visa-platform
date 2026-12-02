import { z } from "zod";

const empty = z.object({}).strict();
const request = (body, params = empty) => z.object({ body, params, query: empty }).strict();

export const createOrderSchema = request(z.object({
  applicationId: z.string().regex(/^[a-f\d]{24}$/i)
}).strict());
export const verifyPaymentSchema = request(z.object({
  applicationId: z.string().regex(/^[a-f\d]{24}$/i),
  razorpay_order_id: z.string().min(1).max(100),
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_signature: z.string().regex(/^[a-f\d]{64}$/i)
}).strict());
export const claimRefundSchema = request(z.object({
  applicationId: z.string().regex(/^[a-f\d]{24}$/i)
}).strict());
