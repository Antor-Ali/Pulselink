import { createAuthClient } from "better-auth/react";

const deriveBaseURL = () => {
  // Prefer explicit backend URL. Fallback: derive from API base URL.
  const explicit = process.env.NEXT_PUBLIC_BETTER_AUTH_URL;
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL;
  const fromApi = apiBase ? apiBase.replace(/\/api\/v1\/?$/, "") : undefined;

  // If both are set and explicit points to the Next app itself, use API-derived URL.
  if (explicit && fromApi) {
    try {
      const explicitOrigin = new URL(explicit).origin;
      const appOrigin = process.env.NEXT_PUBLIC_APP_URL
        ? new URL(process.env.NEXT_PUBLIC_APP_URL).origin
        : undefined;
      if (appOrigin && explicitOrigin === appOrigin) return fromApi;
    } catch {
      // fall through to explicit
    }
  }

  return explicit || fromApi || "http://localhost:5000";
};

export const authClient = createAuthClient({
  baseURL: deriveBaseURL(),
});

export const { useSession, signIn, signUp, signOut } = authClient;
