import type { Server } from "http";
import app from "./app";
import { env } from "./config";
import { connectDB, disconnectDB } from "./config/db";
import { initAuth } from "./modules/auth/auth";

let server: Server | undefined;

const startServer = async () => {
  try {
    await connectDB();
    // Initialize Better Auth after MongoDB is connected (reuses Mongoose connection).
    initAuth();

    server = app.listen(env.port, () => {
      console.log(
        `[PulseLink API] Running on http://localhost:${env.port} (${env.nodeEnv})`,
      );
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown startup error";
    console.error("[Startup] Failed to start server:", message);
    process.exit(1);
  }
};

const shutdown = async (signal: string) => {
  console.log(`[Shutdown] ${signal} received. Closing server...`);

  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server?.close((err) => (err ? reject(err) : resolve()));
      });
    }

    await disconnectDB();
    console.log("[Shutdown] Graceful shutdown complete.");
    process.exit(0);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown shutdown error";
    console.error("[Shutdown] Error during shutdown:", message);
    process.exit(1);
  }
};

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

process.on("unhandledRejection", (reason) => {
  console.error("[Process] Unhandled rejection:", reason);
  void shutdown("unhandledRejection");
});

process.on("uncaughtException", (error) => {
  console.error("[Process] Uncaught exception:", error.message);
  void shutdown("uncaughtException");
});

void startServer();
