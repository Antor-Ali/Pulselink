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

export type PublicDonor = {
  id: string;
  name: string;
  image?: string | null;
  bloodGroup?: string | null;
  district?: string | null;
  upazila?: string | null;
  role: "donor" | "volunteer" | "admin";
};

const toPublicDonor = (user: Record<string, unknown>): PublicDonor => ({
  id: typeof user.id === "string" ? user.id : String(user._id),
  name: typeof user.name === "string" ? user.name : "",
  image: typeof user.image === "string" ? user.image : (user.image as string | null | undefined) ?? null,
  bloodGroup: typeof user.bloodGroup === "string" ? user.bloodGroup : (user.bloodGroup as string | null | undefined) ?? null,
  district: typeof user.district === "string" ? user.district : (user.district as string | null | undefined) ?? null,
  upazila: typeof user.upazila === "string" ? user.upazila : (user.upazila as string | null | undefined) ?? null,
  role: user.role === "volunteer" || user.role === "admin" ? user.role : "donor",
});

const buildIdFilter = (id: string) => {
  // Better Auth Mongo adapter may store ids as string or ObjectId depending on config.
  const ors: Record<string, unknown>[] = [{ id }, { _id: id }];
  if (mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id) {
    ors.push({ _id: new mongoose.Types.ObjectId(id) });
  }
  return { $or: ors };
};

const getUserId = (doc: Record<string, unknown>) =>
  typeof doc.id === "string" ? doc.id : String(doc._id);

const countActiveAdmins = async () => {
  const collection = getUserCollection();
  return collection.countDocuments({ role: "admin", status: "active" });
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

  async getById(userId: string): Promise<SafeUserProfile | null> {
    const collection = getUserCollection();
    const user = await collection.findOne(buildIdFilter(userId), { projection: { password: 0 } });
    return user ? toSafeUser(user as Record<string, unknown>) : null;
  },

  async listUsers(opts: { page: number; limit: number; status?: string; role?: string }) {
    const collection = getUserCollection();
    const filter: Record<string, unknown> = {};
    if (opts.status) filter.status = opts.status;
    if (opts.role) filter.role = opts.role;
    const skip = (opts.page - 1) * opts.limit;

    const [items, total] = await Promise.all([
      collection
        .find(filter, { projection: { password: 0 } })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(opts.limit)
        .toArray(),
      collection.countDocuments(filter),
    ]);

    return {
      users: items.map((user) => toSafeUser(user as Record<string, unknown>)),
      pagination: {
        page: opts.page,
        limit: opts.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / opts.limit)),
      },
    };
  },

  async updateUserStatus(targetId: string, actorId: string, status: "active" | "blocked") {
    const collection = getUserCollection();
    const target = await collection.findOne(buildIdFilter(targetId), { projection: { password: 0 } });
    if (!target) throw new AppError(404, "User not found.");

    const targetDoc = target as Record<string, unknown>;
    if (getUserId(targetDoc) === actorId) {
      throw new AppError(400, "You cannot change your own account status.");
    }

    if (status === "blocked" && targetDoc.status !== "blocked") {
      if (targetDoc.role === "admin" && (await countActiveAdmins()) <= 1) {
        throw new AppError(400, "You cannot block the last active administrator.");
      }
    }

    const updated = await collection.findOneAndUpdate(
      buildIdFilter(targetId),
      { $set: { status, updatedAt: new Date() } },
      { returnDocument: "after", projection: { password: 0 } },
    );
    const doc = (updated as unknown as { value?: Record<string, unknown> } | null)?.value ?? (updated as unknown as Record<string, unknown> | null);
    if (!doc) throw new AppError(404, "User not found.");

    if (status === "blocked") {
      // Revoke active sessions immediately when an account is blocked.
      try {
        const db = mongoose.connection.db;
        if (db) {
          const ids = Array.from(
            new Set(
              [targetId, getUserId(targetDoc), String(targetDoc._id ?? "")]
                .filter(Boolean)
                .flatMap((value) => {
                  const asString = String(value);
                  return [value, asString];
                }),
            ),
          );
          await db.collection("session").deleteMany({ userId: { $in: ids } });
        }
      } catch {
        // Blocking still takes effect through verifyJWT even if session cleanup fails.
      }
    }

    return toSafeUser(doc);
  },

  async updateUserRole(targetId: string, actorId: string, role: "volunteer" | "admin") {
    const collection = getUserCollection();
    const target = await collection.findOne(buildIdFilter(targetId), { projection: { password: 0 } });
    if (!target) throw new AppError(404, "User not found.");

    const targetDoc = target as Record<string, unknown>;
    if (getUserId(targetDoc) === actorId) {
      throw new AppError(400, "You cannot change your own role.");
    }

    if (targetDoc.role === "admin" && role !== "admin" && (await countActiveAdmins()) <= 1) {
      throw new AppError(400, "You cannot demote the last active administrator.");
    }

    const updated = await collection.findOneAndUpdate(
      buildIdFilter(targetId),
      { $set: { role, updatedAt: new Date() } },
      { returnDocument: "after", projection: { password: 0 } },
    );
    const doc = (updated as unknown as { value?: Record<string, unknown> } | null)?.value ?? (updated as unknown as Record<string, unknown> | null);
    if (!doc) throw new AppError(404, "User not found.");
    return toSafeUser(doc);
  },

  async searchActiveDonors(opts: { bloodGroup?: string; district?: string; upazila?: string }) {
    const collection = getUserCollection();
    const filter: Record<string, unknown> = { status: "active", role: "donor" };
    if (opts.bloodGroup) filter.bloodGroup = opts.bloodGroup;
    if (opts.district) filter.district = opts.district;
    if (opts.upazila) filter.upazila = opts.upazila;

    const users = await collection
      .find(filter, {
        projection: {
          _id: 1,
          id: 1,
          name: 1,
          image: 1,
          bloodGroup: 1,
          district: 1,
          upazila: 1,
          role: 1,
        },
      })
      .sort({ name: 1 })
      .limit(100)
      .toArray();

    return users
      .filter((user) => user.role === "donor" || user.role === "volunteer")
      .map((user) => toPublicDonor(user as Record<string, unknown>));
  },
};
