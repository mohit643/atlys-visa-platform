import { z } from "zod";

const empty = z.object({}).strict();
const request = (body, params = empty) => z.object({
  body, params, query: empty
}).strict();

const tripProfile = z.object({
  passport: z.string().trim().max(120).optional(),
  residence: z.string().trim().max(120).optional(),
  destination: z.string().trim().max(160).optional(),
  travelDates: z.object({
    arrival: z.coerce.date().optional(),
    departure: z.coerce.date().optional()
  }).strict().optional(),
  purpose: z.string().trim().max(500).optional(),
  travellers: z.number().int().min(1).max(20).optional()
}).strict();

export const createAssistantSessionSchema = request(z.object({
  tripProfile: tripProfile.default({})
}).strict());

export const assistantMessageSchema = request(z.object({
  message: z.string().trim().min(1).max(5000),
  tripProfile: tripProfile.optional(),
  handover: z.boolean().default(false)
}).strict(), z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i)
}).strict());
