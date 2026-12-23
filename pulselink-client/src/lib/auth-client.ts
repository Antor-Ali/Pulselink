import { createAuthClient } from "better-auth/react";

const normalize = (value: string) => value.replace(/\/api\/v1\/?$/, "").replace(/\/+$/, "");

const getAppOrigin = () => {
  if (typeof window !== "undefined") return window.location.origin;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  return appUrl ? normalize(appUrl) : "";
};

const deriveBaseURL = () => {
  const rawApi = process.env.NEXT_PUBLIC_API_BASE_URL;
  const appOrigin = getAppOrigin();

  const isRelative = (value: string | undefined) => value === "" || value === "/";
  const apiBase = isRelative(rawApi)
    ? appOrigin
    : rawApi === undefined
      ? "http://localhost:5000"
      : normalize(rawApi);

  const rawExplicit = process.env.NEXT_PUBLIC_BETTER_AUTH_URL;
  const explicit = isRelative(rawExplicit) ? appOrigin : rawExplicit ? normalize(rawExplicit) : "";

  // If an explicit auth URL points at the Next app itself but requests are proxied
  // to a separate API origin, prefer the API origin so Better Auth calls reach Express.
  if (explicit && apiBase) {
    try {
      const explicitOrigin = new URL(explicit).origin;
      const apiOrigin = new URL(apiBase).origin;
      const appUrlOrigin = appOrigin ? new URL(appOrigin).origin : undefined;
      if (appUrlOrigin && explicitOrigin === appUrlOrigin && apiOrigin !== appUrlOrigin) {
        return apiBase;
      }
    } catch {
      // ignore malformed optional values and fall through
    }
  }

  return explicit || apiBase || "http://localhost:5000";
};

export const authClient = createAuthClient({
  baseURL: deriveBaseURL(),
});

export const { useSession, signIn, signUp, signOut } = authClient;
