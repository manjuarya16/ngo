import { Router, Request, Response } from "express";
import departmentServices from "@src/services/departmentServices";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const departmentRouter = Router();
const { jwtAuth } = passportAuth;

departmentRouter.get("/", jwtAuth, checkAuth, (req: Request, res: Response) => {
  departmentServices.getDepartments(req, res);
});

departmentRouter.post(
  "/add",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    departmentServices.addDepartment(req, res);
  },
);

departmentRouter.put(
  "/update/",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    departmentServices.updateDepartment(req, res);
  },
);

departmentRouter.delete(
  "/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    departmentServices.deleteDepartment(req, res);
  },
);

/* KEEP THIS LAST */
departmentRouter.get(
  "/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    departmentServices.getDepartmentById(req, res);
  },
);

export default departmentRouter;
