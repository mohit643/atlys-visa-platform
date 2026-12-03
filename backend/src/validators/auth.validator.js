import { z } from "zod";

const email = z.string().email().max(254).transform((value) => value.toLowerCase());
const password = z.string().min(12).max(128).regex(/[a-z]/).regex(/[A-Z]/).regex(/[0-9]/).regex(/[^A-Za-z0-9]/);
const request = (body, params = z.object({}).strict()) => z.object({
  body, params, query: z.object({}).strict()
}).strict();

export const registerSchema = request(z.object({
  name: z.string().trim().min(1).max(120),
  email,
  password,
  phone: z.string().trim().max(32).optional(),
  nationality: z.string().trim().length(2).or(z.string().trim().length(3)).optional(),
  locale: z.enum(["en", "ar"]).optional()
}).strict());

export const loginSchema = request(z.object({
  email,
  password: z.string().min(1).max(128)
}).strict());

export const profileSchema = request(z.object({
  name: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().max(32).optional(),
  nationality: z.string().trim().min(2).max(3).optional(),
  locale: z.enum(["en", "ar"]).optional()
}).strict().refine((value) => Object.keys(value).length > 0, "Provide at least one profile field"));

export const createAgentSchema = request(z.object({
  name: z.string().trim().min(1).max(120),
  email,
  password
}).strict());
