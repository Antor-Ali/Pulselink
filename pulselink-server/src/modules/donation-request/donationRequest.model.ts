import { Schema, model, models, type HydratedDocument } from "mongoose";

export const DONATION_STATUSES = ["pending", "inprogress", "done", "canceled"] as const;
export type DonationStatus = (typeof DONATION_STATUSES)[number];

export type DonationRequest = {
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
  donationDate: string; // YYYY-MM-DD
  donationTime: string; // HH:mm
  requestMessage: string;
  donationStatus: DonationStatus;
  donorName?: string;
  donorEmail?: string;
  createdAt: Date;
  updatedAt: Date;
};

export type DonationRequestDocument = HydratedDocument<DonationRequest>;

const donationRequestSchema = new Schema<DonationRequest>(
  {
    requesterId: { type: String, required: true, index: true },
    requesterName: { type: String, required: true, trim: true },
    requesterEmail: { type: String, required: true, trim: true, lowercase: true },
    recipientName: { type: String, required: true, trim: true },
    recipientDistrict: { type: String, required: true, trim: true },
    recipientUpazila: { type: String, required: true, trim: true },
    hospitalName: { type: String, required: true, trim: true },
    fullAddress: { type: String, required: true, trim: true },
    bloodGroup: {
      type: String,
      required: true,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
    },
    donationDate: { type: String, required: true },
    donationTime: { type: String, required: true },
    requestMessage: { type: String, required: true, trim: true },
    donationStatus: {
      type: String,
      enum: DONATION_STATUSES,
      default: "pending",
      required: true,
      index: true,
    },
    donorName: { type: String, trim: true },
    donorEmail: { type: String, trim: true, lowercase: true },
  },
  { timestamps: true },
);

donationRequestSchema.index({ createdAt: -1 });

export const DonationRequestModel =
  models.DonationRequest || model<DonationRequest>("DonationRequest", donationRequestSchema);
