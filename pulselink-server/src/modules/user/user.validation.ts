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

export const adminUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.enum(["active", "blocked"]).optional(),
  role: z.enum(["donor", "volunteer", "admin"]).optional(),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(["active", "blocked"]),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(["volunteer", "admin"]),
});

export const donorSearchQuerySchema = z
  .object({
    bloodGroup: bloodGroupSchema.optional(),
    district: z.string().trim().min(1, "District is required.").max(80).optional(),
    upazila: z.string().trim().min(1, "Upazila is required.").max(120).optional(),
  })
  .superRefine((data, ctx) => {
    const hasDistrict = typeof data.district === "string";
    const hasUpazila = typeof data.upazila === "string";
    // Searching by district alone (without narrowing to an upazila) is allowed.
    if (hasUpazila && !hasDistrict) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select a district before choosing an upazila.",
        path: ["district"],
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
