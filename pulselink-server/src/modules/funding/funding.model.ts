import { Schema, model, models } from "mongoose";

export const FUNDING_STATUSES = ["pending", "success", "failed", "canceled"] as const;
export type FundingStatus = (typeof FUNDING_STATUSES)[number];
export type FundingProvider = "sslcommerz" | "demo";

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
  sessionKey?: string | null;
  gatewayResponse?: string | null;
  paidAt?: Date | null;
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
    provider: { type: String, required: true, enum: ["sslcommerz", "demo"], default: "sslcommerz" },
    transactionId: { type: String, trim: true },
    sessionKey: { type: String, trim: true },
    gatewayResponse: { type: String, trim: true },
    paidAt: { type: Date },
  },
  { timestamps: true },
);

fundingSchema.index({ createdAt: -1 });
fundingSchema.index({ status: 1, createdAt: -1 });
fundingSchema.index({ transactionId: 1 }, { unique: true, partialFilterExpression: { transactionId: { $exists: true, $ne: null } } });

export const FundingModel = models.Funding || model<Funding>("Funding", fundingSchema);
