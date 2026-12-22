import { z } from "zod";
import { bloodGroups, districts, upazilas } from "@/data/bd-locations";

export const donationRequestSchema = z.object({
  recipientName: z.string().trim().min(2, "Recipient name is required.").max(80),
  recipientDistrict: z.string().trim().min(1, "Select a district."),
  recipientUpazila: z.string().trim().min(1, "Select an upazila."),
  hospitalName: z.string().trim().min(2, "Hospital name is required.").max(120),
  fullAddress: z.string().trim().min(5, "Full address is required.").max(300),
  bloodGroup: z.enum(bloodGroups, { message: "Select a blood group." }),
  donationDate: z.string().min(1, "Donation date is required."),
  donationTime: z.string().min(1, "Donation time is required."),
  requestMessage: z.string().trim().min(10, "Please add a short message (at least 10 characters).").max(1000),
}).superRefine((data, ctx) => {
  const district = districts.find((d) => d.name === data.recipientDistrict);
  if (!district) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["recipientDistrict"], message: "Select a valid district." });
    return;
  }
  const ok = upazilas.some((u) => u.districtId === district.id && u.name === data.recipientUpazila);
  if (!ok) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["recipientUpazila"], message: "Select a valid upazila for the chosen district." });
  }
});

export type DonationRequestFormValues = z.infer<typeof donationRequestSchema>;
