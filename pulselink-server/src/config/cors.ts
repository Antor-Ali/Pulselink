import type { CorsOptions } from "cors";
import { env } from "./index";

const allowedOrigins = [env.clientUrl];

export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser tools (no Origin header) and the configured client.
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error("CORS: origin not allowed"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};
