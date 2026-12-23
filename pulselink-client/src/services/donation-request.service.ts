import { apiFetch } from "@/lib/api-client";
import type {
  CreateDonationRequestPayload,
  DonationRequest,
  DonationStatus,
  PublicDonationRequest,
  UpdateDonationRequestPayload,
} from "@/types/donation-request";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export async function createDonationRequest(payload: CreateDonationRequestPayload) {
  return apiFetch<ApiEnvelope<{ request: DonationRequest }>>("/api/donation-requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function getMyDonationRequests(params: { page?: number; limit?: number; status?: DonationStatus | "all" } = {}) {
  const q = new URLSearchParams();
  if (params.page) q.set("page", String(params.page));
  if (params.limit) q.set("limit", String(params.limit));
  if (params.status && params.status !== "all") q.set("status", params.status);
  const suffix = q.toString() ? `?${q.toString()}` : "";
  return apiFetch<ApiEnvelope<{ items: DonationRequest[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>>(
    `/api/donation-requests/my-requests${suffix}`,
    { method: "GET" },
  );
}

export async function getMyDonationRequestById(id: string) {
  return apiFetch<ApiEnvelope<{ request: DonationRequest }>>(`/api/donation-requests/${id}`, { method: "GET" });
}

export async function updateDonationRequest(id: string, payload: UpdateDonationRequestPayload) {
  return apiFetch<ApiEnvelope<{ request: DonationRequest }>>(`/api/donation-requests/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function deleteDonationRequest(id: string) {
  return apiFetch<ApiEnvelope<{ id: string }>>(`/api/donation-requests/${id}`, { method: "DELETE" });
}

export async function updateDonationRequestStatus(id: string, status: DonationStatus) {
  return apiFetch<ApiEnvelope<{ request: DonationRequest }>>(`/api/donation-requests/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
}

export async function getRecentDonationRequests() {
  return apiFetch<ApiEnvelope<{ items: PublicDonationRequest[] }>>("/api/donation-requests/recent", { method: "GET" });
}

export async function getPublicDonationRequests() {
  return apiFetch<ApiEnvelope<{ items: PublicDonationRequest[] }>>("/api/donation-requests/public", { method: "GET" });
}

export async function getAllDonationRequests(params: { page?: number; limit?: number; status?: DonationStatus | "all" } = {}) {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.status && params.status !== "all") query.set("status", params.status);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<ApiEnvelope<{ items: DonationRequest[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>>(
    `/api/donation-requests/all${suffix}`,
    { method: "GET" },
  );
}

export async function getDonationRequestById(id: string) {
  return apiFetch<ApiEnvelope<{ request: DonationRequest }>>(`/api/donation-requests/${id}`, { method: "GET" });
}
