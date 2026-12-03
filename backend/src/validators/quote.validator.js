import { z } from "zod";
import { countryCodes } from "../config/countries.js";

const request = (body, params = z.object({}).strict(), query = z.object({}).strict()) =>
  z.object({ body, params, query }).strict();

export const createQuoteSchema = request(z.object({
  passportCountry: z.enum(countryCodes),
  residenceCountry: z.enum(countryCodes),
  destinationSlug: z.string().trim().min(2).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  travellerCount: z.number().int().min(1).max(20).default(1),
  deliverySpeed: z.enum(["STANDARD", "EXPRESS"]).default("STANDARD")
}).strict());
