import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  createApplicationSchema,
  updateApplicationSchema,
  applicationIdSchema
} from "../validators/application.validator.js";
import {
  createApplication,
  updateApplication,
  listMyApplications,
  getApplication
} from "../controllers/application.controller.js";

const router = Router();
router.use(authenticate, authorize("USER"));
router.post("/", validate(createApplicationSchema), createApplication);
router.get("/my-applications", listMyApplications);
router.put("/:id", validate(updateApplicationSchema), updateApplication);
router.get("/:id", validate(applicationIdSchema), getApplication);

export default router;
