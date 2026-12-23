import { apiFetch } from "@/lib/api-client";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export type FundingStatus = "pending" | "success" | "failed" | "canceled";

export type Funding = {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string;
  amount: number;
  currency: string;
  status: FundingStatus;
  provider: "sslcommerz" | "demo";
  transactionId?: string | null;
  paidAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type FundingListResponse = {
  fundings: Funding[];
  total: number;
  count: number;
};

export type CreateFundingResponse = {
  funding: Funding;
  checkoutUrl: string;
};

export async function createFunding(amount: number) {
  return apiFetch<ApiEnvelope<CreateFundingResponse>>("/api/fundings/init", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount }),
  });
}

export async function listFundings() {
  return apiFetch<ApiEnvelope<FundingListResponse>>("/api/fundings", { method: "GET" });
}
