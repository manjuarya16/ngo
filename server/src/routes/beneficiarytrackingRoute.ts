import { Router, Request, Response } from "express";
import beneficiarytrackingService from "@src/services/beneficiarytrackingService";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const beneficiarytrackingRouter = Router();
const { jwtAuth } = passportAuth;

beneficiarytrackingRouter.post(
  "/add",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarytrackingService.createTrackingRecord(req, res);
  },
);

beneficiarytrackingRouter.put(
  "/update",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarytrackingService.updateTrackingRecord(req, res);
  },
);

beneficiarytrackingRouter.delete(
  "/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarytrackingService.deleteTrackingRecord(req, res);
  },
);

beneficiarytrackingRouter.delete(
  "/delete/beneficiary/:beneficiaryId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarytrackingService.deleteTrackingByBeneficiary(req, res);
  },
);

beneficiarytrackingRouter.get(
  "/",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarytrackingService.getBeneficiaryTrackingList(req, res);
  },
);

beneficiarytrackingRouter.get(
  "/history/beneficiary/:beneficiaryId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarytrackingService.getBeneficiaryHistory(req, res);
  },
);

beneficiarytrackingRouter.get(
  "/top-items",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarytrackingService.getTopItems(req, res);
  },
);

beneficiarytrackingRouter.get(
  "/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarytrackingService.getTrackingById(req, res);
  },
);

beneficiarytrackingRouter.post(
  "/report/category",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarytrackingService.getCategoryReport(req, res);
  },
);

beneficiarytrackingRouter.post(
  "/report/item",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarytrackingService.getItemReport(req, res);
  },
);

beneficiarytrackingRouter.post(
  "/report/date",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarytrackingService.getDateReport(req, res);
  },
);

beneficiarytrackingRouter.post(
  "/summary",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarytrackingService.getNGODistributionSummary(req, res);
  },
);

export default beneficiarytrackingRouter;
