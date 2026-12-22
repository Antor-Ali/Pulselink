import { apiFetch } from "@/lib/api-client";
import type { AdminUsersResponse, PublicDonor, UserProfile } from "@/types/user";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export type UserListParams = {
  page?: number;
  limit?: number;
  status?: "active" | "blocked";
  role?: "donor" | "volunteer" | "admin";
};

export type DonorSearchParams = {
  bloodGroup?: string;
  district?: string;
  upazila?: string;
};

export async function getProfile() {
  return apiFetch<ApiEnvelope<{ user: UserProfile }>>("/api/users/me", { method: "GET" });
}

export type ProfileUpdatePayload = {
  name: string;
  bloodGroup: string;
  district: string;
  upazila: string;
};

export async function updateProfile(payload: ProfileUpdatePayload) {
  return apiFetch<ApiEnvelope<{ user: UserProfile }>>("/api/users/me", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function uploadAvatar(file: File) {
  const form = new FormData();
  form.append("avatar", file);
  return apiFetch<ApiEnvelope<{ user: UserProfile; imageUrl: string }>>("/api/users/me/avatar", {
    method: "POST",
    body: form,
  });
}

export async function listUsers(params: UserListParams = {}) {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.status) query.set("status", params.status);
  if (params.role) query.set("role", params.role);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<ApiEnvelope<AdminUsersResponse>>(`/api/users${suffix}`, { method: "GET" });
}

export async function updateUserStatus(userId: string, status: "active" | "blocked") {
  return apiFetch<ApiEnvelope<{ user: UserProfile }>>(`/api/users/${userId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
}

export async function updateUserRole(userId: string, role: "volunteer" | "admin") {
  return apiFetch<ApiEnvelope<{ user: UserProfile }>>(`/api/users/${userId}/role`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  });
}

export async function searchDonors(params: DonorSearchParams = {}) {
  const query = new URLSearchParams();
  if (params.bloodGroup) query.set("bloodGroup", params.bloodGroup);
  if (params.district) query.set("district", params.district);
  if (params.upazila) query.set("upazila", params.upazila);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<ApiEnvelope<{ donors: PublicDonor[] }>>(`/api/users/search${suffix}`, { method: "GET" });
}