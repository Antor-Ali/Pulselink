import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { AppError } from "../../utils/AppError";
import {
  allRequestsQuerySchema,
  createDonationRequestSchema,
  myRequestsQuerySchema,
  updateDonationRequestSchema,
  updateStatusSchema,
} from "./donationRequest.validation";
import { donationRequestService } from "./donationRequest.service";

const getParamId = (req: Request): string => {
  const id = req.params.id;
  if (typeof id !== "string" || !id) throw new AppError(400, "Invalid donation request id.");
  return id;
};

export const createDonationRequest = catchAsync(async (req: Request, res: Response) => {
  if (!req.authUser?.id) throw new AppError(401, "Unauthorized: authentication required");

  const parsed = createDonationRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    const message = parsed.error.issues.map((i) => i.message).join("; ");
    throw new AppError(400, message || "Invalid donation request data.");
  }

  const item = await donationRequestService.create(req.authUser.id, parsed.data);
  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Donation request created successfully",
    data: { request: item },
  });
});

export const getMyDonationRequests = catchAsync(async (req: Request, res: Response) => {
  if (!req.authUser?.id) throw new AppError(401, "Unauthorized: authentication required");
  const parsed = myRequestsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    const message = parsed.error.issues.map((i) => i.message).join("; ");
    throw new AppError(400, message || "Invalid query parameters.");
  }

  const result = await donationRequestService.getMyRequests(req.authUser.id, parsed.data);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Donation requests retrieved successfully",
    data: result,
  });
});

export const getMyDonationRequestById = catchAsync(async (req: Request, res: Response) => {
  if (!req.authUser?.id) throw new AppError(401, "Unauthorized: authentication required");
  const item = await donationRequestService.getById(getParamId(req));
  sendResponse(res, { statusCode: 200, success: true, message: "Donation request retrieved successfully", data: { request: item } });
});

export const getAllDonationRequests = catchAsync(async (req: Request, res: Response) => {
  if (!req.authUser?.id) throw new AppError(401, "Unauthorized: authentication required");
  const parsed = allRequestsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => issue.message).join("; ");
    throw new AppError(400, message || "Invalid query parameters.");
  }

  const result = await donationRequestService.listAll(parsed.data);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Donation requests retrieved successfully",
    data: result,
  });
});

export const updateMyDonationRequest = catchAsync(async (req: Request, res: Response) => {
  if (!req.authUser?.id) throw new AppError(401, "Unauthorized: authentication required");

  // Block attempts to tamper with identity/status via body
  const body = req.body as Record<string, unknown>;
  for (const key of ["requesterId", "requesterName", "requesterEmail", "donationStatus", "donorName", "donorEmail", "_id", "id"]) {
    if (key in body) throw new AppError(400, `${key} cannot be updated.`);
  }

  const parsed = updateDonationRequestSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues.map((i) => i.message).join("; ");
    throw new AppError(400, message || "Invalid donation request data.");
  }

const item =
    req.authUser.role === "admin"
      ? await donationRequestService.updateAny(getParamId(req), req.authUser.id, parsed.data)
      : await donationRequestService.updateOwn(getParamId(req), req.authUser.id, parsed.data);
  sendResponse(res, { statusCode: 200, success: true, message: "Donation request updated successfully", data: { request: item } });
});

export const deleteMyDonationRequest = catchAsync(async (req: Request, res: Response) => {
  if (!req.authUser?.id) throw new AppError(401, "Unauthorized: authentication required");
  const result =
    req.authUser.role === "admin"
      ? await donationRequestService.removeAny(getParamId(req), req.authUser.id)
      : await donationRequestService.removeOwn(getParamId(req), req.authUser.id);
  sendResponse(res, { statusCode: 200, success: true, message: "Donation request deleted successfully", data: result });
});

export const updateDonationRequestStatus = catchAsync(async (req: Request, res: Response) => {
  if (!req.authUser?.id) throw new AppError(401, "Unauthorized: authentication required");
  const parsed = updateStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    const message = parsed.error.issues.map((i) => i.message).join("; ");
    throw new AppError(400, message || "Invalid status.");
  }

  const item = await donationRequestService.updateStatus(getParamId(req), req.authUser.id, parsed.data.status);
  sendResponse(res, { statusCode: 200, success: true, message: "Donation request status updated successfully", data: { request: item } });
});

export const getRecentDonationRequests = catchAsync(async (_req: Request, res: Response) => {
  const items = await donationRequestService.getRecent(6);
  sendResponse(res, { statusCode: 200, success: true, message: "Recent donation requests retrieved successfully", data: { items } });
});

export const getPublicDonationRequests = catchAsync(async (_req: Request, res: Response) => {
  const items = await donationRequestService.getPublicPending(100);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Public donation requests retrieved successfully",
    data: { items },
  });
});
