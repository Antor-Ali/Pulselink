import { SignJWT, jwtVerify, type JWK } from "jose";

let secret: Uint8Array | null = null;

function ensureSecret() {
  if (secret) return;
  // Derive a stable secret from BETTER_AUTH_SECRET so keys persist across hot restarts.
  const encoder = new TextEncoder();
  const envSecret = typeof process.env.BETTER_AUTH_SECRET === "string" && process.env.BETTER_AUTH_SECRET.length > 0
    ? process.env.BETTER_AUTH_SECRET
    : "pulselink-dev-secret-change-me";
  secret = encoder.encode(envSecret);
}

export function getSecret(): Uint8Array {
  ensureSecret();
  if (!secret) throw new Error("JWT secret not initialized.");
  return secret;
}

export async function signJwt(payload: Record<string, unknown>, opts?: { expiresIn?: string }): Promise<string> {
  const key = getSecret();
  const jwt = new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(opts?.expiresIn ?? "15m");
  return await jwt.sign(key);
}

export async function verifyJwt(token: string): Promise<{ id: string; email?: string; name?: string; role?: string; status?: string } | null> {
  try {
    const key = getSecret();
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    return {
      id: typeof payload.sub === "string" ? payload.sub : String(payload.id ?? ""),
      email: typeof payload.email === "string" ? payload.email : undefined,
      name: typeof payload.name === "string" ? payload.name : undefined,
      role: typeof payload.role === "string" ? payload.role : undefined,
      status: typeof payload.status === "string" ? payload.status : undefined,
    };
  } catch {
    return null;
  }
}

export function publicJwk(): JWK {
  ensureSecret();
  if (!secret) throw new Error("JWT secret not initialized.");
  // HMAC is symmetric; expose a placeholder JWK for compatibility.
  return { kty: "oct", kid: "pulselink-v1" } as JWK;
}
