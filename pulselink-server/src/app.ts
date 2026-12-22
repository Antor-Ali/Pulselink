import cors from "cors";
import express, { type Application, type Request, type Response } from "express";
import helmet from "helmet";
import { corsOptions } from "./config/cors";
import { globalErrorHandler } from "./middlewares/globalErrorHandler";
import { notFound } from "./middlewares/notFound";
import { apiRoutes } from "./routes";
import { sendResponse } from "./utils/sendResponse";

const app: Application = express();

app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req: Request, res: Response) => {
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Welcome to PulseLink API",
  });
});

app.use("/api", apiRoutes);

app.use(notFound);
app.use(globalErrorHandler);

export default app;
