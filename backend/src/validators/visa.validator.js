import { z } from "zod";

const request = (body, params, query = z.object({}).strict()) => z.object({
  body, params, query
}).strict();
const empty = z.object({}).strict();
const httpsUrl = z.string().url().max(2048).refine((value) => new URL(value).protocol === "https:", "Source URLs must use HTTPS");
const visaBody = z.object({
  countryName: z.string().trim().min(1).max(120),
  countryCode: z.string().trim().min(2).max(3),
  slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  visaType: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(10000),
  fees: z.object({
    visaFee: z.number().finite().nonnegative().refine((value) => Number.isInteger(value * 100)),
    serviceFee: z.number().finite().nonnegative().refine((value) => Number.isInteger(value * 100)),
    taxes: z.number().finite().nonnegative().refine((value) => Number.isInteger(value * 100)),
    currency: z.literal("INR").default("INR")
  }).strict(),
  processingHours: z.number().int().positive(),
  validityDays: z.number().int().positive().optional(),
  maxStayDays: z.number().int().positive().optional(),
  requiredDocs: z.array(z.string().trim().min(1).max(100)).min(1).max(50),
  rulesSourceUrl: httpsUrl.optional(),
  rulesLastVerifiedAt: z.coerce.date().optional(),
  faqs: z.array(z.object({
    question: z.string().trim().min(1).max(500),
    answer: z.string().trim().min(1).max(3000)
  }).strict()).max(100),
  isActive: z.boolean().optional()
}).strict();

export const visaSearchSchema = request(empty, empty, z.object({
  search: z.string().trim().max(120).optional(),
  visaType: z.string().trim().max(100).optional()
}).strict());
export const visaSlugSchema = request(empty, z.object({ slug: z.string().min(1).max(160) }).strict());
export const createVisaSchema = request(visaBody, empty);
export const updateVisaSchema = request(visaBody.partial().refine((value) => Object.keys(value).length > 0), z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i)
}).strict());
export const deleteVisaSchema = request(empty, z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }).strict());
