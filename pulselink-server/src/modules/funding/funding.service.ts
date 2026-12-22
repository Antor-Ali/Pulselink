import mongoose from "mongoose";
import { AppError } from "../../utils/AppError";
import { env } from "../../config";
import { FundingModel, type Funding } from "./funding.model";
import { type CreateFundingInput } from "./funding.validation";

type FundingDto = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  amount: number;
  currency: string;
  status: Funding["status"];
  provider: Funding["provider"];
  transactionId?: string | null;
  createdAt: string;
  updatedAt: string;
};

const getUserCollection = () => {
  const db = mongoose.connection.db;
  if (!db) throw new AppError(500, "Database connection is not available.");
  return db.collection("user");
};

const buildIdFilter = (id: string) => {
  const ors: Record<string, unknown>[] = [{ id }, { _id: id }];
  if (mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id) {
    ors.push({ _id: new mongoose.Types.ObjectId(id) });
  }
  return { $or: ors };
};

const toDto = (doc: Funding): FundingDto => ({
  id: String(doc._id),
  userId: doc.userId,
  userName: doc.userName,
  userEmail: doc.userEmail,
  amount: doc.amount,
  currency: doc.currency,
  status: doc.status,
  provider: doc.provider,
  transactionId: doc.transactionId ?? null,
  createdAt: new Date(doc.createdAt).toISOString(),
  updatedAt: new Date(doc.updatedAt).toISOString(),
});

const getUser = async (userId: string) => {
  const user = await getUserCollection().findOne(buildIdFilter(userId), { projection: { password: 0 } });
  if (!user) throw new AppError(401, "Unauthorized: user not found.");
  if (user.status === "blocked") throw new AppError(403, "Blocked users cannot give funding.");
  return user;
};

const createDemoFunding = async (userId: string, user: Record<string, unknown>, amount: number): Promise<FundingCreationResult> => {
  const doc = await FundingModel.create({
    userId,
    userName: typeof user.name === "string" ? user.name : "PulseLink supporter",
    userEmail: typeof user.email === "string" ? user.email : "",
    amount,
    currency: "BDT",
    status: "success",
    provider: "demo",
    transactionId: `DEMO-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  });
  return { funding: toDto(doc.toObject() as Funding), demo: true };
};

export type FundingCreationResult = {
  funding: FundingDto;
  checkoutUrl?: string;
  demo: boolean;
};

const createStripeCheckoutSession = async (fundingId: string, amount: number) => {
  const body = new URLSearchParams();
  body.set("mode", "payment");
  body.set("line_items[0][quantity]", "1");
  body.set("line_items[0][price_data][currency]", "bdt");
  body.set("line_items[0][price_data][unit_amount]", String(Math.round(amount * 100)));
  body.set("line_items[0][price_data][product_data][name]", "PulseLink community funding");
  body.set("success_url", `${env.appUrl}/dashboard/funding?payment=success&funding_id=${encodeURIComponent(fundingId)}`);
  body.set("cancel_url", `${env.appUrl}/dashboard/funding?payment=cancelled`);
  body.set("metadata[fundingId]", fundingId);
  body.set("client_reference_id", fundingId);

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.stripeSecretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new AppError(502, `Stripe checkout could not be created. ${detail}`.slice(0, 300));
  }

  const session = (await response.json()) as { id?: string; url?: string; payment_intent?: string };
  if (!session.url) throw new AppError(502, "Stripe did not return a checkout URL.");
  return session;
};

export const fundingService = {
  async create(userId: string, payload: CreateFundingInput): Promise<FundingCreationResult> {
    const user = await getUser(userId);
    const amount = Math.round((payload.amount + Number.EPSILON) * 100) / 100;

    if (!env.stripeSecretKey) {
      if (!env.paymentDemo) {
        throw new AppError(503, "Payments are not configured. Please contact support.");
      }
      const resolvedUserId = typeof user.id === "string" ? user.id : String(user._id ?? userId);
      return createDemoFunding(resolvedUserId, user, amount);
    }

    const funding = await FundingModel.create({
      userId,
      userName: typeof user.name === "string" ? user.name : "PulseLink supporter",
      userEmail: typeof user.email === "string" ? user.email : "",
      amount,
      currency: "BDT",
      status: "pending",
      provider: "stripe",
    });

    try {
      const session = await createStripeCheckoutSession(String(funding._id), amount);
      await FundingModel.updateOne(
        { _id: funding._id },
        { $set: { checkoutSessionId: session.id, transactionId: session.payment_intent ?? session.id } },
      );
      return {
        funding: toDto(funding.toObject() as Funding),
        checkoutUrl: session.url,
        demo: false,
      };
    } catch (error) {
      await FundingModel.deleteOne({ _id: funding._id });
      throw error;
    }
  },

  async list() {
    const docs = await FundingModel.find({}).sort({ createdAt: -1 }).limit(200).exec();
    return docs.map((doc) => toDto(doc.toObject() as Funding));
  },

  async totalSuccessful() {
    const [result] = await FundingModel.aggregate([
      { $match: { status: "success" } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]);
    return { total: result?.total ?? 0, count: result?.count ?? 0 };
  },

  async markSuccess(fundingId: string, transactionId?: string, sessionId?: string) {
    const result = await FundingModel.updateOne(
      { _id: fundingId, status: "pending" },
      {
        $set: {
          status: "success",
          provider: "stripe",
          transactionId: transactionId ?? sessionId ?? null,
          updatedAt: new Date(),
        },
      },
    );
    return result.modifiedCount > 0;
  },
};

export type StripeCheckoutSession = {
  id?: string;
  payment_status?: string;
  payment_intent?: string;
  metadata?: Record<string, string>;
};

export type StripeCheckoutEvent = {
  type?: string;
  data?: { object?: StripeCheckoutSession };
};

export const handleStripeCheckoutEvent = async (event: StripeCheckoutEvent) => {
  const type = event?.type;
  if (type !== "checkout.session.completed" && type !== "checkout.session.async_payment_succeeded") {
    return { received: true, ignored: true };
  }

  const session = event.data?.object;
  if (!session) return { received: true, ignored: true };
  if (session.payment_status && session.payment_status !== "paid") return { received: true, ignored: true };

  const fundingId = session.metadata?.fundingId;
  if (!fundingId) return { received: true, ignored: true };

  const transactionId = session.payment_intent ?? session.id;
  const updated = await fundingService.markSuccess(fundingId, transactionId, session.id);
  return { received: true, updated };
};