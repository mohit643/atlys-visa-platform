import { Router } from "express";
import { listCountries } from "../controllers/quote.controller.js";

const router = Router();
router.get("/", listCountries);

export default router;
