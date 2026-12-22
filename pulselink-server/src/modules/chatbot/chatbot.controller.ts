import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { AppError } from "../../utils/AppError";
import { chatbotMessageSchema } from "./chatbot.validation";
import { chatbotService } from "./chatbot.service";

export const chat = catchAsync(async (req: Request, res: Response) => {
  const parsed = chatbotMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => issue.message).join("; ");
    throw new AppError(400, message || "Invalid message.");
  }

  const reply = await chatbotService.ask(parsed.data.message);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Reply generated",
    data: { reply },
  });
});