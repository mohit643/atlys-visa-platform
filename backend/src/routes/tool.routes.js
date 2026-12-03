import { Router } from "express";
import validate from "../middlewares/validate.middleware.js";
import { publicToolsLimiter } from "../middlewares/rateLimiter.middleware.js";
import { uploadPublicPhoto, handleUploadError } from "../middlewares/upload.middleware.js";
import { requirementsToolSchema, precheckToolSchema } from "../validators/tool.validator.js";
import { checkPhoto, checkRequirements, runPrecheck } from "../controllers/tool.controller.js";

const router = Router();
router.post("/photo", publicToolsLimiter, uploadPublicPhoto, handleUploadError, checkPhoto);
router.post("/requirements", publicToolsLimiter, validate(requirementsToolSchema), checkRequirements);
router.post("/precheck", publicToolsLimiter, validate(precheckToolSchema), runPrecheck);

export default router;
