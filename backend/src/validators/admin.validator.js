import { z } from "zod";

const empty = z.object({}).strict();
const request = (body, params = empty, query = empty) => z.object({ body, params, query }).strict();
const id = z.string().regex(/^[a-f\d]{24}$/i);
const statuses = ["DRAFT", "PAID", "ACTION_REQUIRED", "EMBASSY_SUBMITTED", "APPROVED", "REJECTED", "REFUND_REQUESTED", "REFUNDED"];

export const applicationQueueSchema = request(empty, empty, z.object({
  status: z.enum(statuses).optional()
}).strict());
export const verifyDocumentSchema = request(z.object({
  documentId: id,
  decision: z.enum(["APPROVED", "REJECTED"]),
  rejectionReason: z.string().trim().min(1).max(1000).optional()
}).strict().refine((value) => value.decision !== "REJECTED" || Boolean(value.rejectionReason), {
  path: ["rejectionReason"],
  message: "A rejection reason is required"
}), z.object({ id }).strict());
export const updateApplicationStatusSchema = request(z.object({
  status: z.enum(["EMBASSY_SUBMITTED", "APPROVED", "REJECTED"]),
  approvedVisaPdfUrl: z.string().url().max(2048).refine((value) => {
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  }).optional()
}).strict().refine((value) => value.status !== "APPROVED" || Boolean(value.approvedVisaPdfUrl), {
  path: ["approvedVisaPdfUrl"],
  message: "The approved visa PDF URL is required when approving"
}), z.object({ id }).strict());
export const approveRefundSchema = request(empty, z.object({ paymentId: id }).strict());
