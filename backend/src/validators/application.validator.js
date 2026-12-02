import { z } from "zod";

const id = z.string().regex(/^[a-f\d]{24}$/i);
const empty = z.object({}).strict();
const request = (body, params = empty, query = empty) => z.object({ body, params, query }).strict();
const traveler = z.object({
  name: z.string().trim().min(1).max(120),
  relationship: z.string().trim().max(60).optional(),
  dateOfBirth: z.coerce.date().optional()
}).strict();
const documentInput = z.object({
  travelerIndex: z.number().int().min(0).max(20),
  type: z.string().trim().min(1).max(100),
  publicId: z.string().trim().min(1).max(255)
}).strict();
const applicationBody = z.object({
  countryVisaId: id,
  travelDates: z.object({
    departure: z.coerce.date(),
    return: z.coerce.date()
  }).strict().refine((dates) => dates.return > dates.departure, "Return date must follow departure date"),
  coTravelers: z.array(traveler).max(20).default([]),
  documents: z.array(documentInput).max(100).default([])
}).strict();

export const createApplicationSchema = request(applicationBody);
export const updateApplicationSchema = request(applicationBody.partial().refine((value) => Object.keys(value).length > 0), z.object({
  id
}).strict());
export const applicationIdSchema = request(empty, z.object({ id }).strict());
