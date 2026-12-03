import { Router } from "express";
import { optionalAuthenticate } from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import { supportLimiter } from "../middlewares/rateLimiter.middleware.js";
import { createSupportTicketSchema } from "../validators/support.validator.js";
import { createSupportTicket, supportAvailability } from "../controllers/account.controller.js";

const router = Router();
router.get("/availability", supportLimiter, supportAvailability);
router.post("/tickets", supportLimiter, optionalAuthenticate, validate(createSupportTicketSchema), createSupportTicket);

export default router;
