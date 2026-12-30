import { Router, Request, Response } from "express";
import branchService from "@src/services/branchServices";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const branchRouter = Router();
const { jwtAuth } = passportAuth;

branchRouter.get("/", jwtAuth, checkAuth, (req: Request, res: Response) => {
  branchService.getBranchDetails(req, res);
});

branchRouter.post("/add", jwtAuth, checkAuth, (req: Request, res: Response) => {
  branchService.addBranch(req, res);
});

branchRouter.put(
  "/update/",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    branchService.updateBranch(req, res);
  },
);

branchRouter.delete(
  "/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    branchService.deleteBranch(req, res);
  },
);

/* KEEP THIS LAST */
branchRouter.get("/:id", jwtAuth, checkAuth, (req: Request, res: Response) => {
  branchService.getBranchById(req, res);
});

export default branchRouter;
