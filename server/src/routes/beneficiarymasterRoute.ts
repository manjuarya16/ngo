import { Router, Request, Response } from "express";
import beneficiarymasterService from "@src/services/beneficiarymasterSevice";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const beneficiarymasterRouter = Router();
const { jwtAuth } = passportAuth;

beneficiarymasterRouter.get(
  "/",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarymasterService.getBeneficiaryTypeDetails(req, res);
  },
);

beneficiarymasterRouter.post(
  "/add",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarymasterService.addBeneficiaryType(req, res);
  },
);

beneficiarymasterRouter.put(
  "/update",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarymasterService.updateBeneficiaryType(req, res);
  },
);

beneficiarymasterRouter.delete(
  "/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarymasterService.deleteBeneficiaryType(req, res);
  },
);

beneficiarymasterRouter.get(
  "/categories",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarymasterService.getCategories(req, res);
  },
);

beneficiarymasterRouter.get(
  "/values/:parentId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarymasterService.getValuesByParentId(req, res);
  },
);

beneficiarymasterRouter.post(
  "/add-category-type",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarymasterService.addCategoryType(req, res);
  },
);

/* KEEP THIS LAST */
beneficiarymasterRouter.get(
  "/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiarymasterService.getBeneficiaryTypeById(req, res);
  },
);

export default beneficiarymasterRouter;
