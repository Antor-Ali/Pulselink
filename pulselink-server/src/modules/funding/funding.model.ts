import { Schema, model, models } from "mongoose";

export const FUNDING_STATUSES = ["pending", "success", "failed"] as const;
export type FundingStatus = (typeof FUNDING_STATUSES)[number];
export type FundingProvider = "stripe" | "demo";

export type Funding = {
  _id?: string;
  userId: string;
  userName: string;
  userEmail: string;
  amount: number;
  currency: "BDT";
  status: FundingStatus;
  provider: FundingProvider;
  transactionId?: string | null;
  checkoutSessionId?: string | null;
  createdAt: Date;
  updatedAt: Date;
};

const fundingSchema = new Schema<Funding>(
  {
    userId: { type: String, required: true, index: true },
    userName: { type: String, required: true, trim: true },
    userEmail: { type: String, required: true, trim: true, lowercase: true },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, default: "BDT", enum: ["BDT"] },
    status: { type: String, required: true, enum: FUNDING_STATUSES, default: "pending", index: true },
    provider: { type: String, required: true, enum: ["stripe", "demo"], default: "demo" },
    transactionId: { type: String, trim: true },
    checkoutSessionId: { type: String, trim: true },
  },
  { timestamps: true },
);

fundingSchema.index({ createdAt: -1 });
fundingSchema.index({ status: 1, createdAt: -1 });

export const FundingModel = models.Funding || model<Funding>("Funding", fundingSchema);