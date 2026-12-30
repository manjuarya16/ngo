import { Router } from "express";
import { getStockDashboardData, getStockReportData } from "../services/stockDashboardService";
import { checkAuth } from "@src/common/middleware/authMiddleware";
import passportAuth from "@src/passport/passport";

const stockDashboardRouter = Router();
const { jwtAuth } = passportAuth;

// Apply auth middleware to all routes
stockDashboardRouter.use(jwtAuth, checkAuth);

stockDashboardRouter.get("/", getStockDashboardData);
stockDashboardRouter.get("/reports", getStockReportData);

export default stockDashboardRouter;
