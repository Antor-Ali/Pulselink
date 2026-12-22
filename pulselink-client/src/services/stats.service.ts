import { apiFetch } from "@/lib/api-client";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export type ChartPoint = { label: string; value: number };

export type DashboardStats = {
  totalUsers: number;
  totalDonors: number;
  totalRequests: number;
  pendingRequests: number;
  totalFunding: number;
  fundingCount: number;
  charts: {
    daily: ChartPoint[];
    weekly: ChartPoint[];
    monthly: ChartPoint[];
  };
};

export async function getDashboardStats() {
  return apiFetch<ApiEnvelope<DashboardStats>>("/api/stats", { method: "GET" });
}