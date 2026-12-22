import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { AppError } from "../utils/AppError";
import { env } from "../config";
import { verifyJwt as localVerifyJwt } from "../lib/jwt";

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

const getBearerToken = (req: Request): string | null => {
  const header = req.headers.authorization;
  if (!header || typeof header !== "string") return null;
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;
  return token.trim();
};

const getUserCollection = () => {
  const db = mongoose.connection.db;
  if (!db) throw new AppError(500, "Database connection is not available.");
  // Better Auth default collection name is "user".
  return db.collection("user");
};

const buildIdFilter = (id: string) => {
  const ors: Record<string, unknown>[] = [{ id }, { _id: id }];
  if (mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id) {
    ors.push({ _id: new mongoose.Types.ObjectId(id) });
  }
  return { $or: ors };
};

const getActiveUser = async (id: string) => {
  const user = await getUserCollection().findOne(buildIdFilter(id), {
    projection: { password: 0 },
  });
  if (!user) {
    throw new AppError(401, "Unauthorized: user no longer exists.");
  }
  if (user.status === "blocked") {
    throw new AppError(403, "Account is blocked. Please contact support.");
  }
  return user;
};

export const verifyJWT = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const token = getBearerToken(req);
    if (!token) {
      throw new AppError(401, "Unauthorized: authentication required");
    }

    const payload = await localVerifyJwt(token);
    if (!payload || !payload.id) {
      throw new AppError(401, "Unauthorized: invalid or expired authentication token");
    }

    // Read role/status from the database so role changes and blocks take effect immediately.
    const user = await getUserCollection().findOne(buildIdFilter(payload.id), {
      projection: { password: 0 },
    });
    if (!user) {
      throw new AppError(401, "Unauthorized: user no longer exists.");
    }
    if (user.status === "blocked") {
      throw new AppError(403, "Account is blocked. Please contact support.");
    }

    req.authUser = {
      id: payload.id,
      sub: payload.id,
      email: typeof user.email === "string" ? user.email : undefined,
      name: typeof user.name === "string" ? user.name : undefined,
      role: user.role === "admin" || user.role === "volunteer" ? user.role : "donor",
      status: user.status as "active" | "blocked",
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

export const requireRole = (...roles: Array<"donor" | "volunteer" | "admin">) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.authUser) {
      next(new AppError(401, "Unauthorized: authentication required"));
      return;
    }
    const role = req.authUser.role;
    if (!role || !roles.includes(role)) {
      next(new AppError(403, "You do not have permission to perform this action."));
      return;
    }
    next();
  };
};
