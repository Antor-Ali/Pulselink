import type { ErrorRequestHandler } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { env } from "../config";
import { AppError } from "../utils/AppError";

type TErrorSource = {
  path: string | number;
  message: string;
};

export const globalErrorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  let message = "Something went wrong";
  let errorSources: TErrorSource[] = [];

  if (err instanceof ZodError) {
    statusCode = 400;
    message = "Validation error";
    errorSources = err.issues.map((issue) => {
      const last = issue.path[issue.path.length - 1];
      return {
        path: typeof last === "string" || typeof last === "number" ? last : "",
        message: issue.message,
      };
    });
  } else if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errorSources = [{ path: "", message: err.message }];
  } else if (err instanceof multer.MulterError) {
    statusCode = 400;
    message = err.code === "LIMIT_FILE_SIZE" ? "Image must be 5 MB or smaller." : "Invalid file upload.";
    errorSources = [{ path: "avatar", message }];
  } else if (err instanceof SyntaxError && "body" in err) {
    // Malformed JSON payload
    statusCode = 400;
    message = "Invalid JSON request body";
    errorSources = [{ path: "", message }];
  } else if (err instanceof Error) {
    // In production, avoid leaking unexpected internal error details.
    message = env.nodeEnv === "production" ? "Internal server error" : err.message;
    errorSources = [{ path: "", message }];
  }

  res.status(statusCode).json({
    success: false,
    message,
    errorSources,
    stack: env.nodeEnv === "development" && err instanceof Error ? err.stack : null,
  });
};
