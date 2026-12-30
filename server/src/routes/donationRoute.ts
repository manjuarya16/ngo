import { Router, Request, Response } from "express";
import donationService from "@src/services/donationService";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const donationRouter = Router();
const { jwtAuth } = passportAuth;

/* ── PAGINATED ROUTES ── */
donationRouter.get(
  "/donors/paginated",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.getDonorsPaginated(req, res);
  },
);

donationRouter.get(
  "/donors/next-code",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.getNextDonorCodeEndpoint(req, res);
  },
);

donationRouter.get(
  "/donors/names",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.getDonorNames(req, res);
  },
);

donationRouter.get(
  "/paginated",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.getDonationsPaginated(req, res);
  },
);

/* ── DONORS LIST (must come BEFORE /:id route) ── */
donationRouter.get(
  "/donors",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.getDonors(req, res);
  },
);

/* ── DONOR BY ID (must come BEFORE /:id route) ── */
donationRouter.get(
  "/donor/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.getDonorByIdEndpoint(req, res);
  },
);

/* ── DELETE DONOR (must come BEFORE /:id route) ── */
donationRouter.delete(
  "/donor/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.deleteDonor(req, res);
  },
);

/* ── LIST ── */
donationRouter.get("/", jwtAuth, checkAuth, (req: Request, res: Response) => {
  donationService.getDonations(req, res);
});

/* ── ALL DROPDOWNS IN ONE CALL ── */
donationRouter.get(
  "/dropdowns/all",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.getAllDropdowns(req, res);
  },
);

/* ── MASTER CATEGORIES ── */
donationRouter.get(
  "/master/categories",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.getDonationMasterCategories(req, res);
  },
);

/* ── MASTER VALUES BY PARENT ── */
donationRouter.get(
  "/master/values/:parentId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.getDonationMasterValues(req, res);
  },
);

/* ── DROPDOWN BY CATEGORY NAME ── */
donationRouter.get(
  "/dropdown/:category",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.getDonationDropdown(req, res);
  },
);

/* ── CREATE ── */
donationRouter.post(
  "/add",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.addDonation(req, res);
  },
);

/* ── SAVE TAB ── */
donationRouter.post(
  "/save-tab",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.saveTab(req, res);
  },
);

/* ── UPDATE ── */
donationRouter.put(
  "/update",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.updateDonation(req, res);
  },
);

/* ── DELETE ── */
donationRouter.delete(
  "/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.deleteDonation(req, res);
  },
);

/* ── GET FUND USAGE ── */
donationRouter.get(
  "/:id/fund-usage",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.getDonationFundUsage(req, res);
  },
);

/* ── GET BY ID (KEEP LAST) ── */
donationRouter.get(
  "/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    donationService.getDonationById(req, res);
  },
);

export default donationRouter;
