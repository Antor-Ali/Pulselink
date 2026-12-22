import { Router } from "express";
import { verifyJWT } from "../../middlewares/verifyJWT";
import { createFunding, listFundings } from "./funding.controller";

const router = Router();

router.post("/", verifyJWT, createFunding);
router.get("/", verifyJWT, listFundings);

export const fundingRoutes = router;