import { Router } from "express";
import { verifyJWT } from "../../middlewares/verifyJWT";
import {
  createDonationRequest,
  deleteMyDonationRequest,
  getMyDonationRequestById,
  getMyDonationRequests,
  getRecentDonationRequests,
  updateDonationRequestStatus,
  updateMyDonationRequest,
} from "./donationRequest.controller";

const router = Router();

// Public: recent pending requests for homepage/landing section
router.get("/recent", getRecentDonationRequests);

// Protected donor routes
router.post("/", verifyJWT, createDonationRequest);
router.get("/my-requests", verifyJWT, getMyDonationRequests);
router.get("/:id", verifyJWT, getMyDonationRequestById);
router.patch("/:id/status", verifyJWT, updateDonationRequestStatus);
router.patch("/:id", verifyJWT, updateMyDonationRequest);
router.delete("/:id", verifyJWT, deleteMyDonationRequest);

export const donationRequestRoutes = router;
