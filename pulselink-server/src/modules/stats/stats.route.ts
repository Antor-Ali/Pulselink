import { Router } from "express";
import { requireRole, verifyJWT } from "../../middlewares/verifyJWT";
import { getDashboardStats } from "./stats.controller";

const router = Router();

router.get("/", verifyJWT, requireRole("admin", "volunteer"), getDashboardStats);

export const statsRoutes = router;