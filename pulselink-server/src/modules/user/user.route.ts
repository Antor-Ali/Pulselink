import { Router } from "express";
import multer from "multer";
import { verifyJWT } from "../../middlewares/verifyJWT";
import { getMe, updateMe, uploadAvatar } from "./user.controller";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.get("/me", verifyJWT, getMe);
router.patch("/me", verifyJWT, updateMe);
router.post("/me/avatar", verifyJWT, upload.single("avatar"), uploadAvatar);

export const userRoutes = router;
