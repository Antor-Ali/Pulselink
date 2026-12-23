import mongoose from "mongoose";
import { AppError } from "../../utils/AppError";
import { isValidLocation } from "../../constants/bd-locations";
import { DonationRequestModel, type DonationStatus } from "./donationRequest.model";
import type { CreateDonationRequestInput, UpdateDonationRequestInput } from "./donationRequest.validation";

const getUserCollection = () => {
  const db = mongoose.connection.db;
  if (!db) throw new AppError(500, "Database connection is not available.");
  return db.collection("user");
};

const getUserById = async (id: string) => {
  const col = getUserCollection();
  const ors: Record<string, unknown>[] = [{ id }, { _id: id }];
  if (mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id) {
    ors.push({ _id: new mongoose.Types.ObjectId(id) });
  }
  return col.findOne({ $or: ors }, { projection: { name: 1, email: 1, status: 1, role: 1 } });
};

type DonationRequestLike = {
  _id: unknown;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  donationStatus: DonationStatus;
  donorName?: string | null;
  donorEmail?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
  toObject?: () => DonationRequestLike;
};

const toPublic = (doc: DonationRequestLike) => {
  const obj = typeof doc.toObject === "function" ? doc.toObject() : doc;
  return {
    id: String(obj._id),
    requesterId: obj.requesterId,
    requesterName: obj.requesterName,
    requesterEmail: obj.requesterEmail,
    recipientName: obj.recipientName,
    recipientDistrict: obj.recipientDistrict,
    recipientUpazila: obj.recipientUpazila,
    hospitalName: obj.hospitalName,
    fullAddress: obj.fullAddress,
    bloodGroup: obj.bloodGroup,
    donationDate: obj.donationDate,
    donationTime: obj.donationTime,
    requestMessage: obj.requestMessage,
    donationStatus: obj.donationStatus,
    donorName: obj.donorName ?? null,
    donorEmail: obj.donorEmail ?? null,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
};

// Public endpoints only expose the fields needed by the public cards/pages.
// Requester email, full address, messages, and donor details stay private.
const toPublicSummary = (doc: DonationRequestLike) => {
  const obj = typeof doc.toObject === "function" ? doc.toObject() : doc;
  return {
    id: String(obj._id),
    recipientName: obj.recipientName,
    recipientDistrict: obj.recipientDistrict,
    recipientUpazila: obj.recipientUpazila,
    hospitalName: obj.hospitalName,
    bloodGroup: obj.bloodGroup,
    donationDate: obj.donationDate,
    donationTime: obj.donationTime,
    donationStatus: obj.donationStatus,
    createdAt: obj.createdAt,
  };
};

const assertObjectId = (id: string, label = "Donation request") => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, `Invalid ${label.toLowerCase()} id.`);
  }
};

export const donationRequestService = {
  async create(userId: string, payload: CreateDonationRequestInput) {
    const user = await getUserById(userId);
    if (!user) throw new AppError(401, "Unauthorized: user not found.");
    const status = user.status === "blocked" ? "blocked" : "active";
    const role = user.role === "admin" || user.role === "volunteer" || user.role === "donor" ? user.role : "donor";
if (status === "blocked") throw new AppError(403, "Blocked users cannot create donation requests.");
    if (!["donor", "volunteer", "admin"].includes(role)) {
      throw new AppError(403, "Only active volunteers and donors can create donation requests.");
    }

    const requesterName = typeof user.name === "string" ? user.name : "";
    const requesterEmail = typeof user.email === "string" ? user.email : "";
    if (!requesterName || !requesterEmail) {
      throw new AppError(400, "Your profile is missing name or email. Please update your profile.");
    }

    const doc = await DonationRequestModel.create({
      requesterId: userId,
      requesterName,
      requesterEmail,
      recipientName: payload.recipientName,
      recipientDistrict: payload.recipientDistrict,
      recipientUpazila: payload.recipientUpazila,
      hospitalName: payload.hospitalName,
      fullAddress: payload.fullAddress,
      bloodGroup: payload.bloodGroup,
      donationDate: payload.donationDate,
      donationTime: payload.donationTime,
      requestMessage: payload.requestMessage,
      donationStatus: "pending",
    });

    return toPublic(doc as unknown as DonationRequestLike);
  },

  async getMyRequests(userId: string, opts: { page: number; limit: number; status?: DonationStatus }) {
    const filter: Record<string, unknown> = { requesterId: userId };
    if (opts.status) filter.donationStatus = opts.status;
    const skip = (opts.page - 1) * opts.limit;

    const [items, total] = await Promise.all([
      DonationRequestModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(opts.limit),
      DonationRequestModel.countDocuments(filter),
    ]);

    return {
      items: items.map((d) => toPublic(d as unknown as DonationRequestLike)),
      pagination: {
        page: opts.page,
        limit: opts.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / opts.limit)),
      },
    };
  },

async getById(id: string) {
    assertObjectId(id);
    const doc = await DonationRequestModel.findById(id);
    if (!doc) throw new AppError(404, "Donation request not found.");
    return toPublic(doc as unknown as DonationRequestLike);
  },

  async listAll(opts: { page: number; limit: number; status?: DonationStatus }) {
    const filter: Record<string, unknown> = {};
    if (opts.status) filter.donationStatus = opts.status;
    const skip = (opts.page - 1) * opts.limit;

    const [items, total] = await Promise.all([
      DonationRequestModel.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(opts.limit)
        .exec(),
      DonationRequestModel.countDocuments(filter),
    ]);

    return {
      items: items.map((d) => toPublic(d as unknown as DonationRequestLike)),
      pagination: {
        page: opts.page,
        limit: opts.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / opts.limit)),
      },
    };
  },

  async getRecent(limit = 6) {
    const items = await DonationRequestModel.find({ donationStatus: "pending" })
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
    return items.map((d) => toPublicSummary(d as unknown as DonationRequestLike));
  },

  async getPublicPending(limit = 100) {
    const items = await DonationRequestModel.find({ donationStatus: "pending" })
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
    return items.map((d) => toPublicSummary(d as unknown as DonationRequestLike));
  },

  async updateOwn(id: string, userId: string, payload: UpdateDonationRequestInput) {
    assertObjectId(id);
    const doc = await DonationRequestModel.findById(id);
    if (!doc) throw new AppError(404, "Donation request not found.");
    if (doc.requesterId !== userId) throw new AppError(403, "You can only edit your own donation request.");

    // only pending requests can be edited (keeps lifecycle clear)
    if (doc.donationStatus !== "pending") {
      throw new AppError(400, "Only pending requests can be edited.");
    }

    // requester identity/status fields are never updatable
    const allowed: (keyof UpdateDonationRequestInput)[] = [
      "recipientName",
      "recipientDistrict",
      "recipientUpazila",
      "hospitalName",
      "fullAddress",
      "bloodGroup",
      "donationDate",
      "donationTime",
      "requestMessage",
    ];
    for (const key of allowed) {
      const value = payload[key];
      if (value !== undefined) {
      (doc as unknown as Record<string, unknown>)[key] = value;
      }
    }

    if (!isValidLocation(doc.recipientDistrict, doc.recipientUpazila)) {
      throw new AppError(400, "Select a valid upazila for the chosen district.");
    }

    await doc.save();
    return toPublic(doc as unknown as DonationRequestLike);
  },

  async updateAny(id: string, actorId: string, payload: UpdateDonationRequestInput) {
    assertObjectId(id);
    const actor = await getUserById(actorId);
    if (!actor || actor.role !== "admin") {
      throw new AppError(403, "Only administrators can edit this donation request.");
    }

    const doc = await DonationRequestModel.findById(id);
    if (!doc) throw new AppError(404, "Donation request not found.");

    const allowed: (keyof UpdateDonationRequestInput)[] = [
      "recipientName",
      "recipientDistrict",
      "recipientUpazila",
      "hospitalName",
      "fullAddress",
      "bloodGroup",
      "donationDate",
      "donationTime",
      "requestMessage",
    ];
    for (const key of allowed) {
      const value = payload[key];
      if (value !== undefined) {
        (doc as unknown as Record<string, unknown>)[key] = value;
      }
    }

    if (!isValidLocation(doc.recipientDistrict, doc.recipientUpazila)) {
      throw new AppError(400, "Select a valid upazila for the chosen district.");
    }

    await doc.save();
    return toPublic(doc as unknown as DonationRequestLike);
  },

  async removeAny(id: string, actorId: string) {
    assertObjectId(id);
    const actor = await getUserById(actorId);
    if (!actor || actor.role !== "admin") {
      throw new AppError(403, "Only administrators can delete this donation request.");
    }
    const doc = await DonationRequestModel.findById(id);
    if (!doc) throw new AppError(404, "Donation request not found.");
    await doc.deleteOne();
    return { id };
  },

  async removeOwn(id: string, userId: string) {
    assertObjectId(id);
    const doc = await DonationRequestModel.findById(id);
    if (!doc) throw new AppError(404, "Donation request not found.");
    if (doc.requesterId !== userId) throw new AppError(403, "You can only delete your own donation request.");
    await doc.deleteOne();
    return { id };
  },

async updateStatus(id: string, actorUserId: string, nextStatus: DonationStatus) {
    assertObjectId(id);
    const doc = await DonationRequestModel.findById(id);
    if (!doc) throw new AppError(404, "Donation request not found.");

    const actor = await getUserById(actorUserId);
    if (!actor) throw new AppError(401, "Unauthorized: user not found.");

    const isAdmin = actor.role === "admin";
    const isVolunteer = actor.role === "volunteer";
    const current = doc.donationStatus as DonationStatus;

    // Transitions: pending -> inprogress (donor accepts) ; inprogress -> done/canceled (requester/admin/volunteer)
    if (nextStatus === "inprogress") {
      if (current !== "pending") {
        throw new AppError(400, "Only pending requests can be marked as in progress.");
      }
      if (doc.requesterId === actorUserId && !isAdmin) {
        throw new AppError(403, "You cannot donate to your own request.");
      }
      if (doc.donorEmail || doc.donorName) {
        throw new AppError(409, "This request has already been accepted by a donor.");
      }
      if (!isAdmin && !isVolunteer && actor.role !== "donor") {
        throw new AppError(403, "Only donors, volunteers, and administrators can accept this request.");
      }
      const actorName = typeof actor.name === "string" ? actor.name : "";
      const actorEmail = typeof actor.email === "string" ? actor.email : "";
      if (!actorName || !actorEmail) throw new AppError(400, "Your profile is missing name or email.");
      // Atomic transition so two donors cannot accept the same pending request.
      const accepted = await DonationRequestModel.findOneAndUpdate(
        {
          _id: doc._id,
          donationStatus: "pending",
          $or: [{ donorEmail: { $exists: false } }, { donorEmail: null }, { donorEmail: "" }],
        },
        {
          $set: {
            donationStatus: "inprogress",
            donorName: actorName,
            donorEmail: actorEmail,
          },
        },
        { new: true },
      );
      if (!accepted) {
        throw new AppError(409, "This request has already been accepted or is no longer pending.");
      }
      return toPublic(accepted as unknown as DonationRequestLike);
    }

    if (nextStatus === "done" || nextStatus === "canceled") {
      if (current !== "inprogress") {
        throw new AppError(400, "Only in-progress requests can be marked as done or canceled.");
      }
      const canManage = isAdmin || isVolunteer || doc.requesterId === actorUserId;
      if (!canManage) {
        throw new AppError(403, "Only the requester, a volunteer, or an administrator can update this request.");
      }
      const updated = await DonationRequestModel.findOneAndUpdate(
        { _id: doc._id, donationStatus: "inprogress" },
        { $set: { donationStatus: nextStatus } },
        { new: true },
      );
      if (!updated) {
        throw new AppError(409, "This request is no longer in progress.");
      }
      return toPublic(updated as unknown as DonationRequestLike);
    }

    throw new AppError(400, "Invalid status transition.");
  },
};

