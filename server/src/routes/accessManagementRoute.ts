import { Router, Request, Response } from "express";
import accessManagementService from "@src/services/accessManagementService";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const accessManagementRouter = Router();
const { jwtAuth } = passportAuth;

accessManagementRouter.get(
  "/role/:roleId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    accessManagementService.getRoleAccess(req, res);
  },
);

accessManagementRouter.put(
  "/role",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    accessManagementService.saveRoleAccess(req, res);
  },
);

accessManagementRouter.delete(
  "/role/:roleId/:moduleKey",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    accessManagementService.deleteRoleAccess(req, res);
  },
);

export default accessManagementRouter;
