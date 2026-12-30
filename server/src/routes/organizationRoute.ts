import { Router, Request, Response } from "express";
import organizationService from "@src/services/organizationService";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const organizationRouter = Router();
const { jwtAuth } = passportAuth;

organizationRouter.get(
  "/public/branding",
  (req: Request, res: Response) => {
    organizationService.getPublicBranding(req, res);
  },
);

organizationRouter.get(
  "/",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    organizationService.getOrganizations(req, res);
  },
);

organizationRouter.get(
  "/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    organizationService.getOrganizationById(req, res);
  },
);

organizationRouter.put(
  "/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    organizationService.updateOrganization(req, res);
  },
);

export default organizationRouter;
