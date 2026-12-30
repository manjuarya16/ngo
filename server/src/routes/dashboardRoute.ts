import { Router, Request, Response } from "express";
import dashboardService from "@src/services/dashboardService";
import reportService from "@src/services/reportService";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const dashboardRouter = Router();
const { jwtAuth } = passportAuth;

dashboardRouter.get(
  "/summary",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    dashboardService.getDashboardSummary(req, res);
  },
);

dashboardRouter.get(
  "/donations",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    dashboardService.getDonationsDashboard(req, res);
  },
);

dashboardRouter.get(
  "/assets",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    dashboardService.getAssetsDashboard(req, res);
  },
);

dashboardRouter.get(
  "/projects",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    dashboardService.getProjectsDashboard(req, res);
  },
);

dashboardRouter.get(
  "/salary",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    dashboardService.getSalaryDashboard(req, res);
  },
);

dashboardRouter.get(
  "/vulnerabilities",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    dashboardService.getVulnerabilitiesSnapshot(req, res);
  },
);

dashboardRouter.get(
  "/reports/projects",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    reportService.getProjectReports(req, res);
  },
);

dashboardRouter.get(
  "/reports/donations",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    reportService.getDonationReports(req, res);
  },
);

dashboardRouter.get(
  "/reports/assets",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    reportService.getAssetReports(req, res);
  },
);
dashboardRouter.get(
  "/reports/volunteers",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    reportService.getVolunteerReports(req, res);
  },
);

dashboardRouter.get(
  "/reports/salary",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    reportService.getSalaryReports(req, res);
  },
);
dashboardRouter.get(
  "/reports/attendance",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    reportService.getAttendanceReports(req, res);
  },
);

export default dashboardRouter;
