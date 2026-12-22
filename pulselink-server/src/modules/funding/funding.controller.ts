import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { AppError } from "../../utils/AppError";
import { env } from "../../config";
import { createFundingSchema } from "./funding.validation";
import { fundingService } from "./funding.service";

export const initFunding = catchAsync(async (req: Request, res: Response) => {
  if (!req.authUser?.id) throw new AppError(401, "Unauthorized: authentication required");

  const parsed = createFundingSchema.safeParse(req.body);
  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => issue.message).join("; ");
    throw new AppError(400, message || "Invalid funding amount.");
  }

  const result = await fundingService.create(req.authUser.id, parsed.data);
  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: result.demo
      ? "Demo funding recorded successfully"
      : "Funding initialized. Complete the SSLcommerz payment to confirm your donation.",
    data: result,
  });
});

export const listFundings = catchAsync(async (_req: Request, res: Response) => {
  if (!_req.authUser?.id) throw new AppError(401, "Unauthorized: authentication required");
  const fundings = await fundingService.list();
  const totals = await fundingService.totalSuccessful();
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Fundings retrieved successfully",
    data: { fundings, total: totals.total, count: totals.count },
  });
});

const toClientUrl = (payment: "success" | "failed" | "canceled") => {
  return `${env.clientUrl}/dashboard/funding?payment=${payment}`;
};

export const fundingSuccess = catchAsync(async (req: Request, res: Response) => {
  const valId = (req.query.val_id ?? req.body.val_id) as string | undefined;
  const tranId = (req.query.tran_id ?? req.body.tran_id) as string | undefined;

  if (valId) {
    await fundingService.handleSslcommerzPayment({
      status: "success",
      valId,
      tranId,
      amount: (req.query.amount ?? req.body.amount) as string | undefined,
      currency: (req.query.currency ?? req.body.currency) as string | undefined,
      storeAmount: (req.query.store_amount ?? req.body.store_amount) as string | undefined,
      cardType: (req.query.card_type ?? req.body.card_type) as string | undefined,
      bankTranId: (req.query.bank_tran_id ?? req.body.bank_tran_id) as string | undefined,
    });
  } else if (tranId) {
    await fundingService.handleSslcommerzPayment({ status: "success", tranId });
  }

  res.redirect(toClientUrl("success"));
});

export const fundingFail = catchAsync(async (req: Request, res: Response) => {
  const tranId = (req.query.tran_id ?? req.body.tran_id) as string | undefined;
  await fundingService.handleSslcommerzPayment({
    status: "fail",
    tranId,
    bankTranId: (req.query.bank_tran_id ?? req.body.bank_tran_id) as string | undefined,
    ...req.query,
    ...req.body,
  });
  res.redirect(toClientUrl("failed"));
});

export const fundingCancel = catchAsync(async (req: Request, res: Response) => {
  const tranId = (req.query.tran_id ?? req.body.tran_id) as string | undefined;
  await fundingService.handleSslcommerzPayment({ status: "cancel", tranId });
  res.redirect(toClientUrl("canceled"));
});

export const fundingIpn = catchAsync(async (req: Request, res: Response) => {
  const result = await fundingService.handleSslcommerzIpn(req.body as Record<string, unknown>);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "SSLcommerz IPN processed",
    data: result,
  });
});
