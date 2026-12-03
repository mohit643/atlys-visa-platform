import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import { aiLimiter } from "../middlewares/rateLimiter.middleware.js";
import { createRecoverySchema, recoveryIdSchema } from "../validators/recovery.validator.js";
import { createRecoveryCase, getRecoveryCase } from "../controllers/recovery.controller.js";

const router = Router();
router.use(authenticate, authorize("USER"), aiLimiter);
router.post("/", validate(createRecoverySchema), createRecoveryCase);
router.get("/:id", validate(recoveryIdSchema), getRecoveryCase);

export default router;
