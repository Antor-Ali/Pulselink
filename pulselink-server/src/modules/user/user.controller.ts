import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { AppError } from "../../utils/AppError";
import { profileUpdateSchema } from "./user.validation";
import { userService } from "./user.service";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export const getMe = catchAsync(async (req: Request, res: Response) => {
  // req.authUser is set by verifyJWT; we still fetch from DB by verified id.
  if (!req.authUser?.id) {
    throw new AppError(401, "Unauthorized: authentication required");
  }

  const profile = await userService.getMe(req.authUser.id);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Profile retrieved successfully",
    data: { user: profile },
  });
});

export const updateMe = catchAsync(async (req: Request, res: Response) => {
  if (!req.authUser?.id) {
    throw new AppError(401, "Unauthorized: authentication required");
  }

  // Reject attempts to change protected fields explicitly.
  const body = req.body as Record<string, unknown>;
  for (const key of ["email", "role", "status", "id", "_id"]) {
    if (key in body) {
      throw new AppError(400, `${key} cannot be updated.`);
    }
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues.map((i) => i.message).join("; ");
    throw new AppError(400, message || "Invalid profile data.");
  }

  const profile = await userService.updateMe(req.authUser.id, parsed.data);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Profile updated successfully",
    data: { user: profile },
  });
});

export const uploadAvatar = catchAsync(async (req: Request, res: Response) => {
  if (!req.authUser?.id) {
    throw new AppError(401, "Unauthorized: authentication required");
  }

  const file = req.file;
  if (!file) {
    throw new AppError(400, "An image file is required.");
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
    throw new AppError(400, "Only JPG, PNG, WEBP, or GIF images are allowed.");
  }
  if (file.size > MAX_AVATAR_BYTES) {
    throw new AppError(400, "Image must be 5 MB or smaller.");
  }

  const apiKey = process.env.IMAGEBB_API_KEY;
  if (!apiKey) {
    throw new AppError(500, "Image upload is not configured on the server.");
  }

  const form = new FormData();
  form.append("image", file.buffer.toString("base64"));

  const imgbbRes = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    body: form,
  });

  if (!imgbbRes.ok) {
    throw new AppError(502, "Image upload failed. Please try again.");
  }

  const json = (await imgbbRes.json()) as {
    success?: boolean;
    data?: { display_url?: string; url?: string };
  };

  const imageUrl = json?.data?.display_url || json?.data?.url;
  if (!json?.success || !imageUrl) {
    throw new AppError(502, "Image upload failed. Please try again.");
  }

  const profile = await userService.setAvatar(req.authUser.id, imageUrl);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Avatar uploaded successfully",
    data: { imageUrl, user: profile },
  });
});
