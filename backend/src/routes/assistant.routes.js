import { Router } from "express";
import { optionalAuthenticate } from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import { assistantLimiter } from "../middlewares/rateLimiter.middleware.js";
import { createAssistantSessionSchema, assistantMessageSchema } from "../validators/assistant.validator.js";
import { createAssistantSession, sendAssistantMessage } from "../controllers/assistant.controller.js";

const router = Router();
router.use(assistantLimiter, optionalAuthenticate);
router.post("/sessions", validate(createAssistantSessionSchema), createAssistantSession);
router.post("/sessions/:id/messages", validate(assistantMessageSchema), sendAssistantMessage);

export default router;
