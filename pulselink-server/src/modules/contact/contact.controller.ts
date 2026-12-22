import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { AppError } from "../../utils/AppError";
import { createContactSchema } from "./contact.validation";
import { contactService } from "./contact.service";

export const createContact = catchAsync(async (req: Request, res: Response) => {
  const parsed = createContactSchema.safeParse(req.body);
  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => issue.message).join("; ");
    throw new AppError(400, message || "Invalid contact form data.");
  }

  const result = await contactService.create(parsed.data);
  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Thank you for contacting PulseLink. We will reply soon.",
    data: result,
  });
});

export const listContacts = catchAsync(async (_req: Request, res: Response) => {
  const messages = await contactService.list();
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Contact messages retrieved successfully",
    data: { messages },
  });
});