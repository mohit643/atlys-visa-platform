import { Router } from "express";
import validate from "../middlewares/validate.middleware.js";
import { visaSearchSchema, visaSlugSchema } from "../validators/visa.validator.js";
import { listVisas, getVisa } from "../controllers/visa.controller.js";

const router = Router();
router.get("/", validate(visaSearchSchema), listVisas);
router.get("/:slug", validate(visaSlugSchema), getVisa);

export default router;
