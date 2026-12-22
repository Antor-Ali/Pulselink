import { Router } from "express";
import multer from "multer";
import { requireRole, verifyJWT } from "../../middlewares/verifyJWT";
import {
  getMe,
  listUsers,
  searchDonors,
  updateMe,
  updateUserRole,
  updateUserStatus,
  uploadAvatar,
} from "./user.controller";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.get("/search", searchDonors);

router.get("/", verifyJWT, requireRole("admin"), listUsers);
router.patch("/:id/status", verifyJWT, requireRole("admin"), updateUserStatus);
router.patch("/:id/role", verifyJWT, requireRole("admin"), updateUserRole);

router.get("/me", verifyJWT, getMe);
router.patch("/me", verifyJWT, updateMe);
router.post("/me/avatar", verifyJWT, upload.single("avatar"), uploadAvatar);

export const userRoutes = router;
