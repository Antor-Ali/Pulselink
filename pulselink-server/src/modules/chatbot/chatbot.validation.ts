import { z } from "zod";

export const chatbotMessageSchema = z.object({
  message: z.string().trim().min(2, "Message must be at least 2 characters.").max(500, "Message must be under 500 characters."),
});