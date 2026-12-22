import type { Response } from "express";

type TResponse<T> = {
  statusCode: number;
  success: boolean;
  message: string;
  data?: T;
};

export const sendResponse = <T>(res: Response, payload: TResponse<T>) => {
  const body: Record<string, unknown> = {
    success: payload.success,
    message: payload.message,
  };

  if (payload.data !== undefined) {
    body.data = payload.data;
  }

  return res.status(payload.statusCode).json(body);
};
