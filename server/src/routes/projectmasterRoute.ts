import { Router, Request, Response } from "express";
import projectmasterService from "@src/services/projectmasterService";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const projectmasterRouter = Router();
const { jwtAuth } = passportAuth;

projectmasterRouter.get(
  "/",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectmasterService.getProjectMasterDetails(req, res);
  },
);

projectmasterRouter.post(
  "/add",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectmasterService.addProjectMaster(req, res);
  },
);

projectmasterRouter.put(
  "/update",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectmasterService.updateProjectMaster(req, res);
  },
);

projectmasterRouter.delete(
  "/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectmasterService.deleteProjectMaster(req, res);
  },
);

projectmasterRouter.get(
  "/type/:masterType",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectmasterService.getProjectMastersByType(req, res);
  },
);

/* KEEP THIS LAST */
projectmasterRouter.get(
  "/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectmasterService.getProjectMasterById(req, res);
  },
);

export default projectmasterRouter;
