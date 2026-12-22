import { Router } from "express";
import { requireRole, verifyJWT } from "../../middlewares/verifyJWT";
import { createContact, listContacts } from "./contact.controller";

const router = Router();

router.post("/", createContact);
router.get("/", verifyJWT, requireRole("admin"), listContacts);

export const contactRoutes = router;