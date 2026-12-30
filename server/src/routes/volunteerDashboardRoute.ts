import { Router } from "express";
import volunteerDashboardController from "@src/controllers/volunteerDashboardController";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const router = Router();
const { jwtAuth } = passportAuth;

router.get("/", jwtAuth, checkAuth, volunteerDashboardController.getDashboardData);

export default router;
