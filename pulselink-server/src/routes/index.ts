import type { Request, Response } from "express";
import { Router } from "express";
import { getDbStatus } from "../config/db";
import { sendResponse } from "../utils/sendResponse";
import { userRoutes } from "../modules/user/user.route";
import { donationRequestRoutes } from "../modules/donation-request/donationRequest.route";
import { fundingRoutes } from "../modules/funding/funding.route";
import { statsRoutes } from "../modules/stats/stats.route";
import { chatbotRoutes } from "../modules/chatbot/chatbot.route";
import { contactRoutes } from "../modules/contact/contact.route";

const router = Router();

router.get("/", (_req: Request, res: Response) => {
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "PulseLink API v1.0.0",
    data: {
      name: "PulseLink API",
      version: "1.0.0",
      modules: ["users", "donation-requests", "fundings", "stats", "chatbot", "contact"],
      endpoints: {
        auth: "/api/auth/*",
        health: "/api/health",
        users: "/api/users",
        donationRequests: "/api/donation-requests",
        fundings: "/api/fundings",
        stats: "/api/stats",
        chatbot: "/api/chatbot",
        contact: "/api/contact",
      },
    },
  });
});

router.get("/health", (_req: Request, res: Response) => {
  const db = getDbStatus();
  const isHealthy = db.connected;
  const mem = process.memoryUsage();

  sendResponse(res, {
    statusCode: isHealthy ? 200 : 503,
    success: isHealthy,
    message: isHealthy
      ? "PulseLink API is healthy"
      : "PulseLink API is running but the database is not connected",
    data: {
      status: isHealthy ? "ok" : "degraded",
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV ?? "development",
      nodeVersion: process.version,
      memory: {
        rss: Math.round(mem.rss / 1024 / 1024),
        heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
        heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
        external: Math.round(mem.external / 1024 / 1024),
      },
      database: {
        connected: db.connected,
        state: db.state,
        name: db.dbName,
      },
    },
  });
});

router.use("/users", userRoutes);
router.use("/donation-requests", donationRequestRoutes);
router.use("/fundings", fundingRoutes);
router.use("/stats", statsRoutes);
router.use("/chatbot", chatbotRoutes);
router.use("/contact", contactRoutes);

export const apiRoutes = router;
