import crypto from "crypto";
import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { AppError } from "../../utils/AppError";
import { env } from "../../config";
import { createFundingSchema } from "./funding.validation";
import { fundingService, handleStripeCheckoutEvent, type StripeCheckoutEvent } from "./funding.service";

export const createFunding = catchAsync(async (req: Request, res: Response) => {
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
      : "Funding created. Complete the checkout to confirm your donation.",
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

const verifyStripeSignature = (raw: Buffer, header: string, secret: string) => {
  const parts = new Map<string, string>();
  for (const piece of header.split(",")) {
    const [key, value] = piece.split("=");
    if (key === "t" || key === "v1") parts.set(key, value ?? "");
  }
  const timestamp = parts.get("t");
  const signature = parts.get("v1");
  if (!timestamp || !signature) return false;

  const expected = crypto.createHmac("sha256", secret).update(`${timestamp}.`).update(raw).digest("hex");
  const valid = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  const withinTolerance = Math.abs(Date.now() / 1000 - Number(timestamp)) < 300;
  return valid && withinTolerance;
};

export const fundingWebhookHandler = catchAsync(async (req: Request, res: Response) => {
  const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from("");
  const signature = req.headers["stripe-signature"];
  const secret = env.stripeWebhookSecret;

  if (secret) {
    if (!signature || typeof signature !== "string" || !verifyStripeSignature(raw, signature, secret)) {
      throw new AppError(400, "Invalid Stripe webhook signature.");
    }
  } else if (env.nodeEnv === "production") {
    throw new AppError(503, "Stripe webhook secret is not configured.");
  }

  let event: StripeCheckoutEvent;
  try {
    event = JSON.parse(raw.toString("utf8")) as typeof event;
  } catch {
    throw new AppError(400, "Invalid webhook payload.");
  }

  const result = await handleStripeCheckoutEvent(event);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Stripe webhook received",
    data: result,
  });
});