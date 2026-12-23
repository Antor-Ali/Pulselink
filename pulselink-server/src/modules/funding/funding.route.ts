import { Router } from "express";
import { verifyJWT } from "../../middlewares/verifyJWT";
import { initFunding, listFundings } from "./funding.controller";
import { fundingSuccess, fundingFail, fundingCancel, fundingIpn } from "./funding.controller";

const router = Router();

router.post("/init", verifyJWT, initFunding);
// Convenience alias used by clients that POST directly to /api/fundings.
router.post("/", verifyJWT, initFunding);
router.get("/", verifyJWT, listFundings);

// SSLcommerz gateway callbacks (no auth; validated server-side).
router.post("/success", fundingSuccess);
router.get("/success", fundingSuccess);
router.post("/fail", fundingFail);
router.get("/fail", fundingFail);
router.post("/cancel", fundingCancel);
router.get("/cancel", fundingCancel);
router.post("/ipn", fundingIpn);

export const fundingRoutes = router;
