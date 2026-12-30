import { Router, Request, Response } from "express";
import stockmasterService from "@src/services/stockmasterService";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const stockmasterRouter = Router();
const { jwtAuth } = passportAuth;

stockmasterRouter.get(
  "/",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockmasterService.getStockMasterDetails(req, res);
  },
);

stockmasterRouter.post(
  "/add",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockmasterService.addStockMasterType(req, res);
  },
);

stockmasterRouter.put(
  "/update",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockmasterService.updateStockMasterType(req, res);
  },
);

stockmasterRouter.delete(
  "/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockmasterService.deleteStockMasterType(req, res);
  },
);

stockmasterRouter.get(
  "/categories",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockmasterService.getStockMasterCategories(req, res);
  },
);

stockmasterRouter.get(
  "/values/:parentId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockmasterService.getStockMasterValuesByParentId(req, res);
  },
);

stockmasterRouter.post(
  "/add-category-type",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockmasterService.addCategoryType(req, res);
  },
);

/* KEEP THIS LAST */
stockmasterRouter.get(
  "/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockmasterService.getStockMasterById(req, res);
  },
);

export default stockmasterRouter;
