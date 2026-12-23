import cors from "cors";
import express, { type Application, type Request, type Response } from "express";
import helmet from "helmet";
import { toNodeHandler, fromNodeHeaders } from "better-auth/node";
import { corsOptions } from "./config/cors";
import { globalErrorHandler } from "./middlewares/globalErrorHandler";
import { notFound } from "./middlewares/notFound";
import { requestLogger } from "./middlewares/requestLogger";
import { getAuth } from "./modules/auth/auth";
import { apiRoutes } from "./routes";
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
    // Resolve the signed session cookie through Better Auth itself so the
    // production cookie prefix/signature format is handled correctly.
    const session = await getAuth().api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!session?.user) {
      return res.status(401).json({ success: false, message: "Unauthorized: session not found or expired" });
    }

    const db = mongoose.connection.db;
    if (!db) throw new Error("Database connection is not available.");

    const userId = session.user.id;
    const userFilters: Record<string, unknown>[] = [{ id: userId }, { _id: userId }];
    if (mongoose.Types.ObjectId.isValid(userId) && String(new mongoose.Types.ObjectId(userId)) === userId) {
      userFilters.push({ _id: new mongoose.Types.ObjectId(userId) });
    }
    const user = await db.collection("user").findOne({ $or: userFilters }, { projection: { password: 0 } });
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized: user not found" });
    }
    if (user.status === "blocked") {
      return res.status(403).json({ success: false, message: "Account is blocked. Please contact support." });
    }

    const userIdStr = typeof user.id === "string" ? user.id : String(user._id);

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
