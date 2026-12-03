import { z } from "zod";

export const createSupportTicketSchema = z.object({
  body: z.object({
    channel: z.enum(["CHAT", "WHATSAPP", "CALL"]),
    subject: z.string().trim().min(1).max(200),
    message: z.string().trim().min(1).max(10000),
    applicationId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
    consentGiven: z.boolean()
  }).strict(),
  params: z.object({}).strict(),
  query: z.object({}).strict()
}).strict();
