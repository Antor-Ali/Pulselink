import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { statsService } from "./stats.service";

export const getDashboardStats = catchAsync(async (_req: Request, res: Response) => {
  const stats = await statsService.dashboard();
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Dashboard statistics retrieved successfully",
    data: stats,
  });
});