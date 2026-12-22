import { apiFetch } from "@/lib/api-client";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export type Funding = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  amount: number;
  currency: string;
  status: "pending" | "success" | "failed";
  provider: "sslcommerz" | "demo";
  transactionId?: string | null;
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
  checkoutUrl?: string;
  demo: boolean;
};

export async function createFunding(amount: number) {
  return apiFetch<ApiEnvelope<CreateFundingResponse>>("/api/fundings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount }),
  });
}

export async function listFundings() {
  return apiFetch<ApiEnvelope<FundingListResponse>>("/api/fundings", { method: "GET" });
}