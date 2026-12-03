import { z } from "zod";

export const privacyRequestSchema = z.object({
  body: z.object({
    requestType: z.enum(["DATA_EXPORT", "ACCOUNT_DELETION"]),
    consentGiven: z.literal(true)
  }).strict(),
  params: z.object({}).strict(),
  query: z.object({}).strict()
}).strict();
