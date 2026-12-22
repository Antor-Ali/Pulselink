import { z } from "zod";
import { bloodGroups, isValidLocation } from "../../constants/bd-locations";
import { DONATION_STATUSES } from "./donationRequest.model";

export const donationStatusSchema = z.enum(DONATION_STATUSES);

export const createDonationRequestSchema = z.object({
  recipientName: z.string().trim().min(2, "Recipient name is required.").max(80),
  recipientDistrict: z.string().trim().min(1, "Recipient district is required."),
  recipientUpazila: z.string().trim().min(1, "Recipient upazila is required."),
  hospitalName: z.string().trim().min(2, "Hospital name is required.").max(120),
  fullAddress: z.string().trim().min(5, "Full address is required.").max(300),
  bloodGroup: z.enum(bloodGroups, { message: "Please select a valid blood group." }),
  donationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Donation date must be YYYY-MM-DD."),
  donationTime: z.string().regex(/^\d{2}:\d{2}$/, "Donation time must be HH:mm."),
  requestMessage: z.string().trim().min(10, "Please provide a short message (min 10 characters).").max(1000),
}).superRefine((data, ctx) => {
  if (!isValidLocation(data.recipientDistrict, data.recipientUpazila)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Select a valid upazila for the chosen district.",
      path: ["recipientUpazila"],
    });
  }
  // basic date sanity (not in past by day)
  const date = new Date(`${data.donationDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Invalid donation date.", path: ["donationDate"] });
  }
});

export const updateDonationRequestSchema = z.object({
  recipientName: z.string().trim().min(2, "Recipient name is required.").max(80).optional(),
  recipientDistrict: z.string().trim().min(1, "Recipient district is required.").optional(),
  recipientUpazila: z.string().trim().min(1, "Recipient upazila is required.").optional(),
  hospitalName: z.string().trim().min(2, "Hospital name is required.").max(120).optional(),
  fullAddress: z.string().trim().min(5, "Full address is required.").max(300).optional(),
  bloodGroup: z.enum(bloodGroups, { message: "Please select a valid blood group." }).optional(),
  donationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Donation date must be YYYY-MM-DD.").optional(),
  donationTime: z.string().regex(/^\d{2}:\d{2}$/, "Donation time must be HH:mm.").optional(),
  requestMessage: z.string().trim().min(10, "Please provide a short message (min 10 characters).").max(1000).optional(),
}).superRefine((data, ctx) => {
  // if either district/upazila present, require valid combo when both present
  if (data.recipientDistrict && data.recipientUpazila) {
    if (!isValidLocation(data.recipientDistrict, data.recipientUpazila)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Select a valid upazila for the chosen district.", path: ["recipientUpazila"] });
    }
  } else if (data.recipientDistrict || data.recipientUpazila) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "District and upazila must be provided together.", path: ["recipientUpazila"] });
  }
});

export const updateStatusSchema = z.object({
  status: donationStatusSchema,
});

export const myRequestsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: donationStatusSchema.optional(),
});

export const allRequestsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: donationStatusSchema.optional(),
});

export type CreateDonationRequestInput = z.infer<typeof createDonationRequestSchema>;
export type UpdateDonationRequestInput = z.infer<typeof updateDonationRequestSchema>;
