import cors from "cors";
import express, { type Application, type Request, type Response } from "express";
import helmet from "helmet";
import { toNodeHandler } from "better-auth/node";
import { corsOptions } from "./config/cors";
import { globalErrorHandler } from "./middlewares/globalErrorHandler";
import { notFound } from "./middlewares/notFound";
import { getAuth } from "./modules/auth/auth";
import { apiRoutes } from "./routes";
import { fundingWebhookHandler } from "./modules/funding/funding.controller";
import { sendResponse } from "./utils/sendResponse";

const app: Application = express();

app.use(helmet());
app.use(cors(corsOptions));

// Mount Better Auth before body parsers (per official Express integration).
// Lazy handler so app import doesn't fail before auth is initialized.
app.all("/api/auth/*splat", (req, res, next) => {
  try {
    const handler = toNodeHandler(getAuth());
    return handler(req, res);
  } catch (error) {
    next(error);
  }
});

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Stripe webhook needs the raw request body for signature verification.
app.post("/api/fundings/webhook", express.raw({ type: "application/json" }), fundingWebhookHandler);

// Liveness/welcome endpoint. This confirms the API process is running.
app.get("/", (_req: Request, res: Response) => {
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Welcome to PulseLink API",
  });
});

app.use("/api", apiRoutes);

// Centralized 404 and error handlers (must be last).
app.use(notFound);
app.use(globalErrorHandler);

export default app;
