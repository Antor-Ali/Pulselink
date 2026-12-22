import type { NextFunction, Request, Response } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { AppError } from "../utils/AppError";
import { env } from "../config";

export type AuthJwtPayload = {
  id: string;
  email?: string;
  name?: string;
  role?: "donor" | "volunteer" | "admin";
  status?: "active" | "blocked";
  sub?: string;
};

declare module "express-serve-static-core" {
  interface Request {
    authUser?: AuthJwtPayload;
  }
}

const jwks = createRemoteJWKSet(new URL(`${env.betterAuthUrl}/api/auth/jwks`));

const getBearerToken = (req: Request): string | null => {
  const header = req.headers.authorization;
  if (!header || typeof header !== "string") return null;
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;
  return token.trim();
};

export const verifyJWT = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const token = getBearerToken(req);
    if (!token) {
      throw new AppError(401, "Unauthorized: authentication required");
    }

    const { payload } = await jwtVerify(token, jwks, {
      issuer: env.betterAuthUrl,
      audience: env.betterAuthUrl,
    });

    const id =
      typeof payload.id === "string"
        ? payload.id
        : typeof payload.sub === "string"
          ? payload.sub
          : null;

    if (!id) {
      throw new AppError(401, "Unauthorized: invalid authentication token");
    }

    const role = payload.role;
    const status = payload.status;
    req.authUser = {
      id,
      sub: typeof payload.sub === "string" ? payload.sub : undefined,
      email: typeof payload.email === "string" ? payload.email : undefined,
      name: typeof payload.name === "string" ? payload.name : undefined,
      role: role === "donor" || role === "volunteer" || role === "admin" ? role : undefined,
      status: status === "active" || status === "blocked" ? status : undefined,
    };

    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    // Missing/expired/invalid/signature errors all return a consistent 401.
    next(new AppError(401, "Unauthorized: invalid or expired authentication token"));
  }
};
