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
    message: "Funding initialized. Complete the SSLcommerz payment to confirm your donation.",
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
  const body = (req.body ?? {}) as Record<string, unknown>;
  const valId = (req.query.val_id ?? body.val_id) as string | undefined;
  const tranId = (req.query.tran_id ?? body.tran_id) as string | undefined;

  // A success redirect without SSLcommerz's val_id cannot be trusted.
  if (!valId) {
    res.redirect(toClientUrl("failed"));
    return;
  }

  try {
    const result = await fundingService.handleSslcommerzPayment({
      status: "success",
      valId,
      tranId,
      amount: (req.query.amount ?? body.amount) as string | undefined,
      currency: (req.query.currency ?? body.currency) as string | undefined,
      storeAmount: (req.query.store_amount ?? body.store_amount) as string | undefined,
      cardType: (req.query.card_type ?? body.card_type) as string | undefined,
      bankTranId: (req.query.bank_tran_id ?? body.bank_tran_id) as string | undefined,
    });
    res.redirect(toClientUrl(result.status === "success" ? "success" : "failed"));
  } catch {
    // Keep the payer on the app instead of showing a raw API error page.
    res.redirect(toClientUrl("failed"));
  }
});

export const fundingFail = catchAsync(async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const tranId = (req.query.tran_id ?? body.tran_id) as string | undefined;
  await fundingService.handleSslcommerzPayment({
    ...req.query,
    ...body,
    status: "fail",
    tranId,
    bankTranId: (req.query.bank_tran_id ?? body.bank_tran_id) as string | undefined,
  });
  res.redirect(toClientUrl("failed"));
});

export const fundingCancel = catchAsync(async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const tranId = (req.query.tran_id ?? body.tran_id) as string | undefined;
  await fundingService.handleSslcommerzPayment({ status: "cancel", tranId });
  res.redirect(toClientUrl("canceled"));
});

export const fundingIpn = catchAsync(async (req: Request, res: Response) => {
  const result = await fundingService.handleSslcommerzIpn((req.body ?? {}) as Record<string, unknown>);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "SSLcommerz IPN processed",
    data: result,
  });
});
