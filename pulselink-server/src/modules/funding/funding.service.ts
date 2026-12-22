import mongoose from "mongoose";
import { AppError } from "../../utils/AppError";
import { env } from "../../config";
import { sslcommerz, isSslcommerzConfigured } from "../../config/sslcommerz";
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
  sessionKey?: string | null;
  paidAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SslcommerzPaymentResult = {
  status: "success" | "failed" | "canceled" | "ignored";
  updated: boolean;
  validation?: Record<string, unknown>;
};

export type SslcommerzIpnResult = {
  received: boolean;
  updated?: boolean;
  status?: "success" | "failed" | "ignored";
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
  sessionKey: doc.sessionKey ?? null,
  paidAt: doc.paidAt ? new Date(doc.paidAt).toISOString() : null,
  createdAt: new Date(doc.createdAt).toISOString(),
  updatedAt: new Date(doc.updatedAt).toISOString(),
});

const getUser = async (userId: string) => {
  const user = await getUserCollection().findOne(buildIdFilter(userId), { projection: { password: 0 } });
  if (!user) throw new AppError(401, "Unauthorized: user not found.");
  if (user.status === "blocked") throw new AppError(403, "Blocked users cannot give funding.");
  return user;
};

const createDemoFunding = async (userId: string, user: Record<string, unknown>, amount: number) => {
  const transactionId = `DEMO-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const doc = await FundingModel.create({
    userId,
    userName: typeof user.name === "string" ? user.name : "PulseLink supporter",
    userEmail: typeof user.email === "string" ? user.email : "",
    amount,
    currency: "BDT",
    status: "success",
    provider: "demo",
    transactionId,
    paidAt: new Date(),
  });
  return { funding: toDto(doc.toObject() as Funding), demo: true };
};

const createSslcommerzSession = async (fundingId: string, amount: number, user: Record<string, unknown>) => {
  if (!isSslcommerzConfigured()) {
    throw new AppError(503, "SSLcommerz is not configured on the server.");
  }

  const body = new URLSearchParams();
  body.set("store_id", sslcommerz.storeId);
  body.set("store_passwd", sslcommerz.storePassword);
  body.set("total_amount", String(Math.round(amount)));
  body.set("currency", "BDT");
  body.set("tran_id", fundingId);
  body.set("success_url", sslcommerz.successUrl);
  body.set("fail_url", sslcommerz.failUrl);
  body.set("cancel_url", sslcommerz.cancelUrl);
  body.set("ipn_url", sslcommerz.ipnUrl);
  body.set("cus_name", typeof user.name === "string" ? user.name : "PulseLink supporter");
  body.set("cus_email", typeof user.email === "string" ? user.email : "");
  body.set("cus_add1", "Dhaka");
  body.set("cus_city", "Dhaka");
  body.set("cus_postcode", "1200");
  body.set("cus_country", "Bangladesh");
  body.set("cus_phone", "01700000000");
  body.set("shipping_method", "NO");
  body.set("product_name", "PulseLink community funding");
  body.set("product_category", "donation");
  body.set("product_profile", "general");
  body.set("value_a", fundingId);
  body.set("value_b", "");
  body.set("value_c", "");
  body.set("value_d", "");

  const response = await fetch(sslcommerz.gatewayUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  const text = await response.text();
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(text) as Record<string, unknown>;
  } catch {
    for (const pair of text.split("&")) {
      const [k, v] = pair.split("=");
      if (k !== undefined) data[k] = v ?? "";
    }
  }

  const sessionKey =
    typeof data.sessionkey === "string"
      ? data.sessionkey
      : typeof data.session_key === "string"
        ? data.session_key
        : "";
  const gatewayPageUrl =
    typeof data.GatewayPageURL === "string"
      ? data.GatewayPageURL
      : typeof data.gatewaypageurl === "string"
        ? data.gatewaypageurl
        : "";

  if (!sessionKey || !gatewayPageUrl) {
    throw new AppError(502, "SSLcommerz session could not be created.");
  }

  return { sessionKey, gatewayPageUrl };
};

const validateSslcommerzTransaction = async (valId: string): Promise<Record<string, unknown>> => {
  const body = new URLSearchParams();
  body.set("val_id", valId);
  body.set("store_id", sslcommerz.storeId);
  body.set("store_passwd", sslcommerz.storePassword);
  body.set("v", "1");
  body.set("format", "json");

  const response = await fetch(`${sslcommerz.validationUrl}?${body.toString()}`, { method: "GET" });
  const text = await response.text();
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(text) as Record<string, unknown>;
  } catch {
    data = {};
  }

  if (data.status !== "VALID") {
    throw new AppError(400, `SSLcommerz validation failed: ${String(data.status ?? "")}`);
  }
  return data;
};

export type FundingCreationResult = {
  funding: FundingDto;
  checkoutUrl?: string;
  demo: boolean;
};

export const fundingService = {
  async create(userId: string, payload: CreateFundingInput): Promise<FundingCreationResult> {
    const user = await getUser(userId);
    const amount = Math.round((payload.amount + Number.EPSILON) * 100) / 100;
    const resolvedUserId = typeof user.id === "string" ? user.id : String(user._id ?? userId);

    const funding = await FundingModel.create({
      userId: resolvedUserId,
      userName: typeof user.name === "string" ? user.name : "PulseLink supporter",
      userEmail: typeof user.email === "string" ? user.email : "",
      amount,
      currency: "BDT",
      status: "pending",
      provider: env.paymentDemo || !isSslcommerzConfigured() ? "demo" : "sslcommerz",
    });

    if (env.paymentDemo || !isSslcommerzConfigured()) {
      await FundingModel.updateOne(
        { _id: funding._id },
        {
          $set: {
            status: "success",
            provider: "demo",
            transactionId: `DEMO-${Date.now()}`,
            paidAt: new Date(),
          },
        },
      );
      const doc = await FundingModel.findById(funding._id);
      return { funding: toDto(doc!.toObject() as Funding), demo: true };
    }

    try {
      const { gatewayPageUrl } = await createSslcommerzSession(String(funding._id), amount, user);
      await FundingModel.updateOne(
        { _id: funding._id },
        { $set: { sessionKey: String(funding._id), transactionId: String(funding._id) } },
      );
      return {
        funding: toDto(funding.toObject() as Funding),
        checkoutUrl: gatewayPageUrl,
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

  async markSuccess(fundingId: string, transactionId?: string, gatewayResponse?: Record<string, unknown>) {
    const result = await FundingModel.updateOne(
      { _id: fundingId, status: "pending" },
      {
        $set: {
          status: "success",
          transactionId: transactionId ?? null,
          gatewayResponse: gatewayResponse ? JSON.stringify(gatewayResponse) : null,
          paidAt: new Date(),
          updatedAt: new Date(),
        },
      },
    );
    return result.modifiedCount > 0;
  },

  async markFailed(fundingId: string, transactionId?: string, gatewayResponse?: Record<string, unknown>) {
    const result = await FundingModel.updateOne(
      { _id: fundingId, status: { $in: ["pending", "success"] } },
      {
        $set: {
          status: "failed",
          transactionId: transactionId ?? null,
          gatewayResponse: gatewayResponse ? JSON.stringify(gatewayResponse) : null,
          updatedAt: new Date(),
        },
      },
    );
    return result.modifiedCount > 0;
  },

  async handleSslcommerzPayment(params: {
    status: "success" | "fail" | "cancel";
    valId?: string;
    tranId?: string;
    amount?: string;
    currency?: string;
    storeAmount?: string;
    cardType?: string;
    bankTranId?: string;
    riskTitle?: string;
    riskLevel?: string;
    [key: string]: unknown;
  }): Promise<SslcommerzPaymentResult> {
    if (params.status === "success" && params.valId) {
      const validation = await validateSslcommerzTransaction(String(params.valId));
      const tranId = String(params.tranId || validation.tran_id || params.valId);
      const updated = await fundingService.markSuccess(tranId, String(validation.bank_tran_id || ""), validation);
      return { status: "success", updated, validation };
    }

    if (params.status === "fail") {
      const updated = await fundingService.markFailed(String(params.tranId || ""), String(params.bankTranId || ""), params);
      return { status: "failed", updated };
    }

    if (params.status === "cancel") {
      const updated = await fundingService.markFailed(String(params.tranId || ""), undefined, params);
      return { status: "canceled", updated };
    }

    return { status: "ignored", updated: false };
  },

  async handleSslcommerzIpn(body: Record<string, unknown>): Promise<SslcommerzIpnResult> {
    const status = String(body.status ?? "");
    const tranId = String(body.tran_id ?? "");

    if (status === "VALID") {
      const updated = await fundingService.markSuccess(tranId, String(body.bank_tran_id ?? ""), body);
      return { received: true, updated, status: "success" };
    }

    if (status === "FAILED" || status === "CANCELLED") {
      const updated = await fundingService.markFailed(tranId, String(body.bank_tran_id ?? ""), body);
      return { received: true, updated, status: "failed" };
    }

    return { received: true, status: "ignored" };
  },
};
