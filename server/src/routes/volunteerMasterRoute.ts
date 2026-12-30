import { Router, Request, Response } from "express";
import volunteerMasterService from "@src/services/volunteerMasterService";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const { jwtAuth } = passportAuth;

const volunteerMasterRouter = Router();

volunteerMasterRouter.get(
  "/master",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerMasterService.getAllVolunteerMaster(req, res);
  },
);

volunteerMasterRouter.post(
  "/master/add",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerMasterService.addVolunteerMaster(req, res);
  },
);

volunteerMasterRouter.put(
  "/master/update",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerMasterService.updateVolunteerMaster(req, res);
  },
);

volunteerMasterRouter.delete(
  "/master/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerMasterService.deleteVolunteerMaster(req, res);
  },
);

volunteerMasterRouter.get(
  "/master/values/:parentId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerMasterService.getVolunteerMasterValues(req, res);
  },
);

export default volunteerMasterRouter;
