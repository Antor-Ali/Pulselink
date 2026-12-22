import mongoose from "mongoose";
import { AppError } from "../../utils/AppError";
import type { ProfileUpdateInput } from "./user.validation";

export type SafeUserProfile = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  bloodGroup?: string | null;
  district?: string | null;
  upazila?: string | null;
  role: "donor" | "volunteer" | "admin";
  status: "active" | "blocked";
  emailVerified: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

const getUserCollection = () => {
  const db = mongoose.connection.db;
  if (!db) throw new AppError(500, "Database connection is not available.");
  // Better Auth default collection name is "user"
  return db.collection("user");
};

const toSafeUser = (user: Record<string, unknown>): SafeUserProfile => {
  const role = user.role === "admin" || user.role === "volunteer" ? user.role : "donor";
  const status = user.status === "blocked" ? "blocked" : "active";
  const id = typeof user._id === "string" ? user._id : (user._id as { toString?: () => string })?.toString?.() ?? String(user.id ?? "");
  return {
    id,
    name: typeof user.name === "string" ? user.name : "",
    email: typeof user.email === "string" ? user.email : "",
    image: typeof user.image === "string" ? user.image : (user.image as string | null | undefined) ?? null,
    bloodGroup: typeof user.bloodGroup === "string" ? user.bloodGroup : (user.bloodGroup as string | null | undefined) ?? null,
    district: typeof user.district === "string" ? user.district : (user.district as string | null | undefined) ?? null,
    upazila: typeof user.upazila === "string" ? user.upazila : (user.upazila as string | null | undefined) ?? null,
    role,
    status,
    emailVerified: Boolean(user.emailVerified),
    createdAt: user.createdAt as Date | string | undefined,
    updatedAt: user.updatedAt as Date | string | undefined,
  };
};

const buildIdFilter = (id: string) => {
  // Better Auth Mongo adapter may store ids as string or ObjectId depending on config.
  const ors: Record<string, unknown>[] = [{ id }, { _id: id }];
  if (mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id) {
    ors.push({ _id: new mongoose.Types.ObjectId(id) });
  }
  return { $or: ors };
};

export const userService = {
  async getMe(userId: string): Promise<SafeUserProfile> {
    const collection = getUserCollection();
    const user = await collection.findOne(buildIdFilter(userId), {
      projection: {
        // Never return sensitive auth internals.
        password: 0,
      },
    });

    if (!user) {
      throw new AppError(404, "User profile not found.");
    }

    return toSafeUser(user as Record<string, unknown>);
  },

  async updateMe(userId: string, payload: ProfileUpdateInput): Promise<SafeUserProfile> {
    const collection = getUserCollection();

    const update: Record<string, unknown> = {};
    if (typeof payload.name === "string") update.name = payload.name.trim();
    if (typeof payload.bloodGroup === "string") update.bloodGroup = payload.bloodGroup;
    if (typeof payload.district === "string") update.district = payload.district;
    if (typeof payload.upazila === "string") update.upazila = payload.upazila;
    if (typeof payload.image === "string") update.image = payload.image;

    // Explicitly block protected fields (defense in depth).
    delete (update as Record<string, unknown>).email;
    delete (update as Record<string, unknown>).role;
    delete (update as Record<string, unknown>).status;
    delete (update as Record<string, unknown>).id;
    delete (update as Record<string, unknown>)._id;

    if (Object.keys(update).length === 0) {
      throw new AppError(400, "No valid profile fields provided for update.");
    }

    update.updatedAt = new Date();

    const result = await collection.findOneAndUpdate(
      buildIdFilter(userId),
      { $set: update },
      { returnDocument: "after", projection: { password: 0 } },
    );

    const updated = (result as unknown as { value?: Record<string, unknown> | null })?.value ?? (result as unknown as Record<string, unknown> | null);
    if (!updated || typeof updated !== "object") {
      const fresh = await collection.findOne(buildIdFilter(userId), { projection: { password: 0 } });
      if (!fresh) throw new AppError(404, "User profile not found.");
      return toSafeUser(fresh as Record<string, unknown>);
    }

    // if result was a wrapper without value but also not a doc (unlikely), handle
    if (!("_id" in updated) && !("id" in updated) && !("email" in updated)) {
      const fresh = await collection.findOne(buildIdFilter(userId), { projection: { password: 0 } });
      if (!fresh) throw new AppError(404, "User profile not found.");
      return toSafeUser(fresh as Record<string, unknown>);
    }

    return toSafeUser(updated);
  },

  async setAvatar(userId: string, imageUrl: string): Promise<SafeUserProfile> {
    return this.updateMe(userId, { image: imageUrl });
  },
};
