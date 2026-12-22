import { z } from "zod";
import { bloodGroups, isValidLocation } from "../../constants/bd-locations";

export const bloodGroupSchema = z.enum(bloodGroups, {
  message: "Please select a valid blood group.",
});

export const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80, "Name is too long.").optional(),
    bloodGroup: bloodGroupSchema.optional(),
    district: z.string().trim().min(1, "District is required.").optional(),
    upazila: z.string().trim().min(1, "Upazila is required.").optional(),
    image: z
      .string()
      .url("Avatar must be a valid URL.")
      .max(500, "Avatar URL is too long.")
      .optional()
      .or(z.literal("")),
  })
  .strict()
  .superRefine((data, ctx) => {
    // Disallow attempts to change protected fields even if they sneak in.
    const forbidden = ["email", "role", "status", "password", "_id", "id"] as const;
    for (const key of forbidden) {
      if (key in (data as Record<string, unknown>)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${key} cannot be updated.`, path: [key] });
      }
    }

    const hasDistrict = typeof data.district === "string";
    const hasUpazila = typeof data.upazila === "string";
    if (hasDistrict !== hasUpazila) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "District and upazila must be provided together.",
        path: hasDistrict ? ["upazila"] : ["district"],
      });
    }
    if (hasDistrict && hasUpazila && data.district && data.upazila) {
      if (!isValidLocation(data.district, data.upazila)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Select a valid upazila for the chosen district.",
          path: ["upazila"],
        });
      }
    }
  });

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
