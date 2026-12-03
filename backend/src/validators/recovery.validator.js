import { z } from "zod";

const request = (body, params = z.object({}).strict()) => z.object({
  body, params, query: z.object({}).strict()
}).strict();

export const createRecoverySchema = request(z.object({
  destinationCountry: z.string().trim().min(1).max(120),
  refusalText: z.string().trim().max(20000).optional(),
  documentPublicId: z.string().trim().min(1).max(255).optional()
}).strict().refine((value) => Boolean(value.refusalText || value.documentPublicId), {
  message: "Provide refusal text or an uploaded refusal document"
}));

export const recoveryIdSchema = request(z.object({}).strict(), z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i)
}).strict());
