import { apiFetch } from "@/lib/api-client";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export type ContactPayload = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

export async function submitContact(payload: ContactPayload) {
  return apiFetch<ApiEnvelope<{ id: string; name: string; email: string; subject: string; createdAt: string }>>(
    "/api/contact",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
}