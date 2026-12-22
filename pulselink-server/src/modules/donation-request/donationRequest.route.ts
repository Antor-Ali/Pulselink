import { Router } from "express";
import { requireRole, verifyJWT } from "../../middlewares/verifyJWT";
import {
  createDonationRequest,
  deleteMyDonationRequest,
  getAllDonationRequests,
  getMyDonationRequestById,
  getMyDonationRequests,
  getPublicDonationRequests,
  getRecentDonationRequests,
  updateDonationRequestStatus,
  updateMyDonationRequest,
} from "./donationRequest.controller";

const router = Router();

// Public: recent pending requests for homepage/landing section
router.get("/recent", getRecentDonationRequests);

// Public: all pending requests for the public donation requests page
router.get("/public", getPublicDonationRequests);

// Admin/volunteer: manage every donation request
router.get("/all", verifyJWT, requireRole("admin", "volunteer"), getAllDonationRequests);

// Protected donor routes
router.post("/", verifyJWT, createDonationRequest);
router.get("/my-requests", verifyJWT, getMyDonationRequests);
router.get("/:id", verifyJWT, getMyDonationRequestById);
router.patch("/:id/status", verifyJWT, updateDonationRequestStatus);
router.patch("/:id", verifyJWT, updateMyDonationRequest);
router.delete("/:id", verifyJWT, deleteMyDonationRequest);

export const donationRequestRoutes = router;
