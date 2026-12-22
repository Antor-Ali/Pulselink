import { Router } from "express";
import { chat } from "./chatbot.controller";

const router = Router();

router.post("/", chat);

export const chatbotRoutes = router;