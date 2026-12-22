import cors from "cors";
import express, { type Application, type Request, type Response } from "express";
import helmet from "helmet";
import { toNodeHandler } from "better-auth/node";
import { corsOptions } from "./config/cors";
import { globalErrorHandler } from "./middlewares/globalErrorHandler";
import { notFound } from "./middlewares/notFound";
import { requestLogger } from "./middlewares/requestLogger";
import { getAuth } from "./modules/auth/auth";
import { apiRoutes } from "./routes";
import { fundingWebhookHandler } from "./modules/funding/funding.controller";
import { sendResponse } from "./utils/sendResponse";
import { signJwt } from "./lib/jwt";
import mongoose from "mongoose";

const app: Application = express();

app.use(helmet());
app.use(cors(corsOptions));

// Exchange a valid Better Auth session (cookie) for a JWT Bearer token that
// the custom verifyJWT middleware can verify.
app.get("/api/auth/token", async (req, res, next) => {
  try {
    const cookieHeader = req.headers.cookie;
    if (!cookieHeader || typeof cookieHeader !== "string") {
      return res.status(401).json({ success: false, message: "Unauthorized: no session cookie" });
    }

    const match = cookieHeader.match(/better-auth\.session_token=([^;]+)/);
    if (!match) {
      return res.status(401).json({ success: false, message: "Unauthorized: no session token" });
    }

    // Cookie value is "sessionToken.signature"; use the first part as the token ID.
    const sessionToken = match[1].split(".")[0];

    const db = mongoose.connection.db;
    if (!db) throw new Error("Database connection is not available.");

    // Better Auth stores sessions in the "session" collection.
    const session = await db.collection("session").findOne({ token: sessionToken });
    if (!session) {
      return res.status(401).json({ success: false, message: "Unauthorized: session not found" });
    }

    // Check expiry
    const expiresAt = new Date(session.expiresAt);
    if (expiresAt < new Date()) {
      return res.status(401).json({ success: false, message: "Unauthorized: session expired" });
    }

    // Look up the user (handles both string _id and ObjectId _id).
    const userId = session.userId;
    const userFilters: Record<string, unknown>[] = [{ _id: userId }, { id: userId }];
    if (mongoose.Types.ObjectId.isValid(userId) && String(new mongoose.Types.ObjectId(userId)) === userId) {
      userFilters.push({ _id: new mongoose.Types.ObjectId(userId) });
    }
    const user = await db.collection("user").findOne({ $or: userFilters }, { projection: { password: 0 } });
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized: user not found" });
    }

    const userIdStr = typeof session.userId === "string" ? session.userId : session.userId.toString();

    const token = await signJwt({
      sub: userIdStr,
      id: userIdStr,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
    });
    return res.json({ success: true, token });
  } catch (error) {
    next(error);
  }
});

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

// Request logging for API requests.
app.use(requestLogger);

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
