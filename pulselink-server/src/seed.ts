import mongoose from "mongoose";
import { connectDB, disconnectDB } from "./config/db";
import { initAuth } from "./modules/auth/auth";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "admin@pulselink.dev";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "PulseLinkAdmin123!";
const ADMIN_NAME = process.env.ADMIN_NAME ?? "PulseLink Admin";

const main = async () => {
  await connectDB();
  const auth = initAuth();
  const collection = mongoose.connection.db?.collection("user");
  if (!collection) throw new Error("MongoDB user collection is not available.");

  const existing = await collection.findOne({ email: ADMIN_EMAIL });

  if (existing) {
    await collection.updateOne(
      { email: ADMIN_EMAIL },
      { $set: { role: "admin", status: "active", emailVerified: true } },
    );
    console.log(`Admin account updated: ${ADMIN_EMAIL}`);
  } else {
    await auth.api.signUpEmail({
      body: {
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        bloodGroup: "O+",
        district: "Dhaka",
        upazila: "Savar",
      },
      headers: new Headers(),
    });

    await collection.updateOne(
      { email: ADMIN_EMAIL },
      { $set: { role: "admin", status: "active", emailVerified: true } },
    );
    console.log(`Admin account created: ${ADMIN_EMAIL}`);
  }

  console.log(`You can log in with ${ADMIN_EMAIL} and your admin password.`);
  await disconnectDB();
};

main().catch(async (error) => {
  console.error("[Seed] Failed:", error instanceof Error ? error.message : error);
  await disconnectDB();
  process.exit(1);
});