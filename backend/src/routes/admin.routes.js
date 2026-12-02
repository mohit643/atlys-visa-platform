import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  createAgentSchema
} from "../validators/auth.validator.js";
import {
  createVisaSchema,
  updateVisaSchema,
  deleteVisaSchema
} from "../validators/visa.validator.js";
import {
  applicationQueueSchema,
  verifyDocumentSchema,
  updateApplicationStatusSchema,
  approveRefundSchema
} from "../validators/admin.validator.js";
import {
  listApplications,
  verifyDocument,
  updateApplicationStatus,
  createVisa,
  updateVisa,
  deleteVisa,
  createAgent,
  listAgents,
  listRefundRequests,
  approveRefund,
  analytics
} from "../controllers/admin.controller.js";

const router = Router();
router.use(authenticate);
router.get("/applications", authorize("AGENT", "ADMIN"), validate(applicationQueueSchema), listApplications);
router.patch("/applications/:id/verify-doc", authorize("AGENT", "ADMIN"), validate(verifyDocumentSchema), verifyDocument);
router.patch("/applications/:id/status", authorize("AGENT", "ADMIN"), validate(updateApplicationStatusSchema), updateApplicationStatus);
router.post("/visas", authorize("ADMIN"), validate(createVisaSchema), createVisa);
router.put("/visas/:id", authorize("ADMIN"), validate(updateVisaSchema), updateVisa);
router.delete("/visas/:id", authorize("ADMIN"), validate(deleteVisaSchema), deleteVisa);
router.get("/agents", authorize("ADMIN"), listAgents);
router.post("/create-agent", authorize("ADMIN"), validate(createAgentSchema), createAgent);
router.get("/payments/refund-requests", authorize("ADMIN"), listRefundRequests);
router.post("/payments/:paymentId/approve-refund", authorize("ADMIN"), validate(approveRefundSchema), approveRefund);
router.get("/analytics", authorize("ADMIN"), analytics);

export default router;
