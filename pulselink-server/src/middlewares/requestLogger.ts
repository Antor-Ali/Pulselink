import type { Request, Response, NextFunction } from "express";

export const requestLogger = (_req: Request, _res: Response, next: NextFunction) => {
  const start = Date.now();
  const originalSend = _res.send;
  _res.send = function (body: unknown) {
    const duration = Date.now() - start;
    const message = `[${new Date().toISOString()}] ${_req.method} ${_req.originalUrl} ${_res.statusCode} - ${duration}ms`;
    console.log(message);
    return originalSend.call(this, body);
  };
  next();
};
