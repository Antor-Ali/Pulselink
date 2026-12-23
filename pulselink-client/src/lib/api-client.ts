const rawApiBase = process.env.NEXT_PUBLIC_API_BASE_URL;

// - Unset: local development default (Express on :5000).
// - "/" or "" (empty): same-origin requests (Next.js rewrite proxy to BACKEND_URL).
// - Absolute URL: direct cross-origin requests to the Express API.
export const API_BASE_URL =
  rawApiBase === undefined
    ? "http://localhost:5000"
    : rawApiBase === "" || rawApiBase === "/"
      ? ""
      : rawApiBase.replace(/\/api\/v1\/?$/, "").replace(/\/+$/, "");

export async function getAuthToken(): Promise<string | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/token`, {
      method: "GET",
      credentials: "include",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { token?: string };
    return typeof data.token === "string" ? data.token : null;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getAuthToken();
  const headers = new Headers(init.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  const contentType = res.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await res.json() : null;

  if (!res.ok) {
    const message =
      (payload && typeof payload.message === "string" && payload.message) ||
      (res.status === 401 ? "Your session has expired. Please log in again." : "Request failed.");
    const error = new Error(message) as Error & { status?: number; payload?: unknown };
    error.status = res.status;
    error.payload = payload;
    throw error;
  }

  return payload as T;
}
