import "dotenv/config";
import { fileURLToPath } from "node:url";
import path from "node:path";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoSanitize from "express-mongo-sanitize";
import ApiError from "./src/utils/ApiError.js";
import { connectDatabase } from "./src/config/db.js";
import authRoutes from "./src/routes/auth.routes.js";
import visaRoutes from "./src/routes/visa.routes.js";
import uploadRoutes from "./src/routes/upload.routes.js";
import aiRoutes from "./src/routes/ai.routes.js";
import applicationRoutes from "./src/routes/application.routes.js";
import paymentRoutes from "./src/routes/payment.routes.js";
import adminRoutes from "./src/routes/admin.routes.js";
import countryRoutes from "./src/routes/country.routes.js";
import quoteRoutes from "./src/routes/quote.routes.js";
import assistantRoutes from "./src/routes/assistant.routes.js";
import toolRoutes from "./src/routes/tool.routes.js";
import recoveryRoutes from "./src/routes/recovery.routes.js";
import supportRoutes from "./src/routes/support.routes.js";
import { travellerRouter, documentVaultRouter, privacyRouter } from "./src/routes/account.routes.js";
import { globalLimiter } from "./src/middlewares/rateLimiter.middleware.js";
import { notFound, errorHandler } from "./src/middlewares/error.middleware.js";

const app = express();
const api = express.Router();
const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

for (const key of ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"]) {
  if (!process.env[key] || process.env[key].length < 32) {
    throw new Error(`${key} must contain at least 32 characters`);
  }
}
if (process.env.JWT_ACCESS_SECRET === process.env.JWT_REFRESH_SECRET) {
  throw new Error("Access and refresh token secrets must be different");
}

app.disable("x-powered-by");
app.set("trust proxy", process.env.TRUST_PROXY === "true" ? 1 : false);
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new ApiError(403, "Origin is not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "X-Assistant-Session-Token"]
}));
app.use(express.json({
  limit: "1mb",
  verify(req, res, buffer) {
    req.rawBody = Buffer.from(buffer);
  }
}));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));
app.use(cookieParser());

app.get("/health", (req, res) => res.status(200).json({ success: true, status: "ok" }));

api.use(globalLimiter);
api.use(mongoSanitize());
api.use("/auth", authRoutes);
api.use("/visas", visaRoutes);
api.use("/upload", uploadRoutes);
api.use("/ai", aiRoutes);
api.use("/applications", applicationRoutes);
api.use("/payments", paymentRoutes);
api.use("/admin", adminRoutes);
api.use("/countries", countryRoutes);
api.use("/quotes", quoteRoutes);
api.use("/assistant", assistantRoutes);
api.use("/tools", toolRoutes);
api.use("/recovery", recoveryRoutes);
api.use("/travellers", travellerRouter);
api.use("/documents", documentVaultRouter);
api.use("/privacy", privacyRouter);
api.use("/support", supportRoutes);
app.use("/api/v1", api);
app.use(notFound);
app.use(errorHandler);

export default app;

const isMainModule = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  const port = Number(process.env.PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be a valid TCP port");
  await connectDatabase();
  const server = app.listen(port, () => console.info(`API listening on port ${port}`));

  const shutdown = (signal) => {
    console.info(`${signal} received; closing server`);
    server.close(async (error) => {
      if (error) {
        console.error(error);
        process.exitCode = 1;
      }
      const mongoose = await import("mongoose");
      await mongoose.default.disconnect();
    });
  };
  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
}
