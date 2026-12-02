import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import { aiLimiter } from "../middlewares/rateLimiter.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import { processImageSchema } from "../validators/ai.validator.js";
import { extractPassport, processPhoto } from "../controllers/ai.controller.js";

const router = Router();
router.use(authenticate, authorize("USER"), aiLimiter);
router.post("/extract-passport", validate(processImageSchema), extractPassport);
router.post("/process-photo", validate(processImageSchema), processPhoto);

export default router;
