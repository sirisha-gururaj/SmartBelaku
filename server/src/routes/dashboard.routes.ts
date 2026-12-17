import { Router } from "express";
import { dashboard } from "../controllers/dashboard.controller";
import { verifyToken, requireRole } from "../middleware/auth.middleware";
const router = Router();

router.get("/", verifyToken, requireRole("ADMIN"), dashboard);

export default router;