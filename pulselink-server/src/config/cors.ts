import type { CorsOptions } from "cors";
import { AppError } from "../utils/AppError";
import { env } from "./index";

export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser tools (no Origin header) and configured client origins.
    if (!origin || env.allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new AppError(403, "CORS: origin not allowed"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};
