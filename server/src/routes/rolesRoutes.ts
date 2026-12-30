import { Router, Request, Response } from "express";
import rolesServices from "@src/services/rolesServices";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const rolesRouter = Router();
const { jwtAuth } = passportAuth;

rolesRouter.get("/", jwtAuth, checkAuth, (req: Request, res: Response) => {
  rolesServices.getRoles(req, res);
});

rolesRouter.post(
  "/create",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    console.log("Request body:", req.body);
    rolesServices.addRole(req, res);
  },
);

rolesRouter.put(
  "/update",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    rolesServices.updateRole(req, res);
  },
);

rolesRouter.delete(
  "/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    rolesServices.deleteRole(req, res);
  },
);

/* KEEP THIS LAST */
rolesRouter.get("/:id", jwtAuth, checkAuth, (req: Request, res: Response) => {
  rolesServices.getRoleById(req, res);
});

export default rolesRouter;
