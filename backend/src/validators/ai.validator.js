import { z } from "zod";

const request = z.object({
  body: z.object({
    publicId: z.string().trim().min(1).max(255),
    format: z.string().trim().min(3).max(5).optional()
  }).strict(),
  params: z.object({}).strict(),
  query: z.object({}).strict()
}).strict();

export const processImageSchema = request;
