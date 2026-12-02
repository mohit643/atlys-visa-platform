import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import { uploadDocument, handleUploadError } from "../middlewares/upload.middleware.js";
import { uploadDocument as uploadDocumentController } from "../controllers/upload.controller.js";

const router = Router();
router.post("/document", authenticate, authorize("USER"), uploadDocument, handleUploadError, uploadDocumentController);

export default router;
