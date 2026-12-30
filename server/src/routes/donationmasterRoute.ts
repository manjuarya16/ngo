import { Router, Request, Response } from "express";
import donationmasterService from "@src/services/donationmasterService";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const donationmasterRouter = Router();
const { jwtAuth } = passportAuth;

donationmasterRouter.get(
  "/",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationmasterService.getDonationTypeDetails(req, res);
  },
);

donationmasterRouter.post(
  "/add",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationmasterService.addDonationType(req, res);
  },
);

donationmasterRouter.put(
  "/update",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationmasterService.updateDonationType(req, res);
  },
);

donationmasterRouter.delete(
  "/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationmasterService.deleteDonationType(req, res);
  },
);

donationmasterRouter.get(
  "/categories",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationmasterService.getCategories(req, res);
  },
);

donationmasterRouter.get(
  "/values/:parentId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationmasterService.getValuesByParentId(req, res);
  },
);

donationmasterRouter.post(
  "/add-category-type",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationmasterService.addCategoryType(req, res);
  },
);

/* KEEP THIS LAST */
donationmasterRouter.get(
  "/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationmasterService.getDonationTypeById(req, res);
  },
);

export default donationmasterRouter;
