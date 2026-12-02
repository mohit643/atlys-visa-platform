import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import { authLimiter } from "../middlewares/rateLimiter.middleware.js";
import { registerSchema, loginSchema, profileSchema } from "../validators/auth.validator.js";
import * as auth from "../controllers/auth.controller.js";

const router = Router();
router.use(authLimiter);
router.post("/register", validate(registerSchema), auth.register);
router.post("/login", validate(loginSchema), auth.login);
router.post("/refresh-token", auth.refreshToken);
router.post("/logout", authenticate, auth.logout);
router.get("/me", authenticate, auth.me);
router.put("/profile", authenticate, validate(profileSchema), auth.updateProfile);

export default router;
