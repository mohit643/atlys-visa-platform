import { z } from "zod";

const request = (body) => z.object({
  body, params: z.object({}).strict(), query: z.object({}).strict()
}).strict();

export const savedTravellerSchema = request(z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  passportNumber: z.string().trim().min(3).max(32),
  dob: z.coerce.date(),
  expiryDate: z.coerce.date(),
  nationality: z.string().trim().min(2).max(3).transform((value) => value.toUpperCase()),
  guardianConsent: z.boolean().default(false)
}).strict().refine((value) => value.expiryDate > value.dob, {
  message: "Passport expiry date must be after date of birth"
}));
