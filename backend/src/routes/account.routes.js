import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import { accountLimiter } from "../middlewares/rateLimiter.middleware.js";
import { savedTravellerSchema } from "../validators/traveller.validator.js";
import {
  listSavedTravellers,
  createSavedTraveller,
  listDocuments,
  createPrivacyRequest
} from "../controllers/account.controller.js";
import { privacyRequestSchema } from "../validators/privacy.validator.js";

export const travellerRouter = Router();
travellerRouter.use(accountLimiter, authenticate, authorize("USER"));
travellerRouter.get("/", listSavedTravellers);
travellerRouter.post("/", validate(savedTravellerSchema), createSavedTraveller);

export const documentVaultRouter = Router();
documentVaultRouter.use(accountLimiter, authenticate, authorize("USER"));
documentVaultRouter.get("/", listDocuments);

export const privacyRouter = Router();
privacyRouter.use(accountLimiter, authenticate, authorize("USER"));
privacyRouter.post("/requests", validate(privacyRequestSchema), createPrivacyRequest);
