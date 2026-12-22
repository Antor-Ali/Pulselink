import type { Request, Response } from "express";
import { Router } from "express";
import { sendResponse } from "../utils/sendResponse";

const router = Router();

router.get("/health", (_req: Request, res: Response) => {
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "PulseLink API is healthy",
  });
});

export const apiRoutes = router;
