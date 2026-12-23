import { z } from "zod";

export const createFundingSchema = z.object({
  amount: z.coerce
    .number()
    .min(1, "Amount must be at least 1 BDT.")
    .max(1000000, "Amount cannot exceed 1,000,000 BDT."),
  currency: z.literal("BDT").optional().default("BDT"),
}).strict();

export type CreateFundingInput = z.infer<typeof createFundingSchema>;