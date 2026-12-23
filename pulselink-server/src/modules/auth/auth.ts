import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import mongoose from "mongoose";
import { APIError } from "better-auth/api";
import { env } from "../../config";
import { isValidLocation, isValidBloodGroup } from "../../constants/bd-locations";

const createAuth = (db: NonNullable<typeof mongoose.connection.db>) =>
  betterAuth({
    appName: "PulseLink",
    baseURL: env.betterAuthUrl,
    basePath: "/api/auth",
    secret: env.betterAuthSecret,
    trustedOrigins: env.betterAuthTrustedOrigins,
    database: mongodbAdapter(db as unknown as Parameters<typeof mongodbAdapter>[0]),
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
    user: {
      additionalFields: {
        // Stored for future phases; users cannot set these directly at signup.
        role: {
          type: "string",
          required: false,
          defaultValue: "donor",
          input: false,
        },
        status: {
          type: "string",
          required: false,
          defaultValue: "active",
          input: false,
        },
        bloodGroup: {
          type: "string",
          required: false,
          input: true,
        },
        district: {
          type: "string",
          required: false,
          input: true,
        },
        upazila: {
          type: "string",
          required: false,
          input: true,
        },
      },
    },
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            // Prevent blocked accounts from establishing new sessions.
            const userId = typeof session.userId === "string" ? session.userId : String(session.userId);
            const ors: Record<string, unknown>[] = [{ id: userId }, { _id: userId }];
            if (mongoose.Types.ObjectId.isValid(userId) && String(new mongoose.Types.ObjectId(userId)) === userId) {
              ors.push({ _id: new mongoose.Types.ObjectId(userId) });
            }
            const user = await db.collection("user").findOne({ $or: ors }, { projection: { status: 1 } });
            if (user?.status === "blocked") {
              throw new APIError("FORBIDDEN", { message: "Account is blocked. Please contact support." });
            }
          },
        },
      },
      user: {
        create: {
          before: async (user) => {
            const bloodGroup = typeof user.bloodGroup === "string" ? user.bloodGroup.trim() : "";
            const district = typeof user.district === "string" ? user.district.trim() : "";
            const upazila = typeof user.upazila === "string" ? user.upazila.trim() : "";

            // Allow creation only when profile location fields are valid.
            // (Keeps Phase 04 auth working while enforcing Phase 05 rules.)
            if (!bloodGroup || !isValidBloodGroup(bloodGroup)) {
              throw new APIError("BAD_REQUEST", { message: "A valid blood group is required." });
            }
            if (!district || !upazila || !isValidLocation(district, upazila)) {
              throw new APIError("BAD_REQUEST", { message: "A valid district and upazila are required." });
            }

            return {
              data: {
                ...user,
                bloodGroup,
                district,
                upazila,
                // Enforce server-owned defaults regardless of any input.
                role: "donor",
                status: "active",
              },
            };
          },
        },
      },
    },
    advanced: {
      defaultCookieAttributes: {
        httpOnly: true,
        // Browsers require SameSite=None + Secure when the client and API are on
        // different sites in production. When using the Next.js same-origin proxy
        // these attributes still work because the browser only sees the client origin.
        sameSite: env.nodeEnv === "production" ? "none" : "lax",
        secure: env.nodeEnv === "production",
      },
    },
    plugins: [
      jwt({
        jwt: {
          issuer: env.betterAuthUrl,
          audience: env.betterAuthUrl,
          expirationTime: "15m",
          definePayload: ({ user }) => {
            const role = (user as { role?: unknown }).role;
            const status = (user as { status?: unknown }).status;
            return {
              id: user.id,
              email: user.email,
              name: user.name,
              role: typeof role === "string" ? role : "donor",
              status: typeof status === "string" ? status : "active",
            };
          },
        },
      }),
    ],
  });

export type Auth = ReturnType<typeof createAuth>;
let authInstance: Auth | null = null;

/**
 * Initializes Better Auth using the existing Mongoose MongoDB connection.
 * Call this after connectDB() has succeeded.
 */
export const initAuth = (): Auth => {
  if (authInstance) return authInstance;

  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("Cannot initialize auth: MongoDB connection is not established.");
  }

  authInstance = createAuth(db);
  return authInstance;
};

export const getAuth = (): Auth => {
  if (!authInstance) {
    // Lazy init for cases where DB is already connected.
    if (mongoose.connection.readyState === 1) {
      return initAuth();
    }
    throw new Error("Auth is not initialized. Ensure the database is connected first.");
  }
  return authInstance;
};
