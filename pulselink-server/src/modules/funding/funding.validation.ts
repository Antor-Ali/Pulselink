import { z } from "zod";

export const createFundingSchema = z.object({
  amount: z.coerce.number().positive("Amount must be greater than zero.").max(1000000, "Amount cannot exceed 1,000,000 BDT."),
  currency: z.literal("BDT").optional().default("BDT"),
});

export type CreateFundingInput = z.infer<typeof createFundingSchema>;