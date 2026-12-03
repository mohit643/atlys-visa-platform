import { Router } from "express";
import { optionalAuthenticate } from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import { quoteLimiter } from "../middlewares/rateLimiter.middleware.js";
import { createQuoteSchema } from "../validators/quote.validator.js";
import { createQuote } from "../controllers/quote.controller.js";

const router = Router();
router.post("/", quoteLimiter, optionalAuthenticate, validate(createQuoteSchema), createQuote);

export default router;
