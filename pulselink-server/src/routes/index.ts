import type { Request, Response } from "express";
import { Router } from "express";
import { getDbStatus } from "../config/db";
import { sendResponse } from "../utils/sendResponse";
import { userRoutes } from "../modules/user/user.route";
import { donationRequestRoutes } from "../modules/donation-request/donationRequest.route";

const router = Router();

router.get("/health", (_req: Request, res: Response) => {
  const db = getDbStatus();
  const isHealthy = db.connected;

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

export const apiRoutes = router;
