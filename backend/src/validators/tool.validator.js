import { z } from "zod";

const request = (body) => z.object({
  body, params: z.object({}).strict(), query: z.object({}).strict()
}).strict();
const destinationSlug = z.string().trim().min(2).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const requirementsToolSchema = request(z.object({
  destinationSlug,
  documents: z.array(z.string().trim().min(1).max(100)).max(100).default([])
}).strict());

export const precheckToolSchema = request(z.object({
  passportCountry: z.string().trim().length(2).toUpperCase(),
  residenceCountry: z.string().trim().length(2).toUpperCase(),
  destinationSlug,
  travelDate: z.coerce.date().optional(),
  documents: z.array(z.string().trim().min(1).max(100)).max(100).default([]),
  travellerCount: z.number().int().min(1).max(20).default(1)
}).strict());
