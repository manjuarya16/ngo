import { Router, Request, Response } from "express";
import stockService from "@src/services/stockService";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";
import { validateStockIssueRequest } from "@src/middleware/projectExecutionValidation";

const stockRouter = Router();
const { jwtAuth } = passportAuth;

stockRouter.get(
  "/summary",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.getSummary(req, res);
  },
);

/* Paginated routes - must come before /:id routes */
stockRouter.get(
  "/items/paginated",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.getItemsPaginated(req, res);
  },
);

stockRouter.get(
  "/in/paginated",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.getStockInPaginated(req, res);
  },
);

stockRouter.get(
  "/out/paginated",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.getStockOutPaginated(req, res);
  },
);

stockRouter.get("/items", jwtAuth, checkAuth, (req: Request, res: Response) => {
  stockService.getItems(req, res);
});

stockRouter.get(
  "/items/:id/detail",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.getItemDetail(req, res);
  },
);

stockRouter.get(
  "/items/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.getItemById(req, res);
  },
);

stockRouter.post(
  "/items/add",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.addItem(req, res);
  },
);

stockRouter.put(
  "/items/update",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.updateItem(req, res);
  },
);

stockRouter.delete(
  "/items/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.deleteItem(req, res);
  },
);

stockRouter.get("/in", jwtAuth, checkAuth, (req: Request, res: Response) => {
  stockService.getStockIn(req, res);
});

stockRouter.get("/in/vendors", jwtAuth, checkAuth, (req: Request, res: Response) => {
  stockService.getVendorNames(req, res);
});

stockRouter.post(
  "/in/add",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.addStockIn(req, res);
  },
);

stockRouter.get("/out", jwtAuth, checkAuth, (req: Request, res: Response) => {
  stockService.getStockOut(req, res);
});

stockRouter.post(
  "/out/add",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.addStockOut(req, res);
  },
);

stockRouter.put(
  "/out/update/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.updateStockOut(req, res);
  },
);

stockRouter.delete(
  "/out/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.deleteStockOut(req, res);
  },
);

stockRouter.get(
  "/ledger",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.getLedger(req, res);
  },
);

// Beneficiary master dropdowns — used when creating/editing stock items
stockRouter.get(
  "/master-categories",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.getBenefitCategories(req, res);
  },
);

stockRouter.get(
  "/master-items",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.getBenefitItems(req, res);
  },
);

stockRouter.get(
  "/donation-items-pending",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.getPendingDonationItems(req, res);
  },
);

// Debug: lookup fund by receipt_no or id
stockRouter.get(
  "/debug/fund",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.getFundDebug(req, res);
  },
);

// Batch stock in — one receipt with multiple line items
stockRouter.post(
  "/in/add-batch",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.addStockInBatch(req, res);
  },
);

// Donor contribution history — filter by donor name
stockRouter.get(
  "/donors",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.getStockDonors(req, res);
  },
);

stockRouter.get(
  "/donors/history",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.getDonorHistory(req, res);
  },
);

stockRouter.get(
  "/donation-funds",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.getDonationFunds(req, res);
  },
);

stockRouter.get("/funds", jwtAuth, checkAuth, (req: Request, res: Response) => {
  stockService.getNgoFundsData(req, res);
});

stockRouter.get(
  "/funds/balance",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.getNgoFundBalance(req, res);
  },
);

stockRouter.post(
  "/funds/transaction",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    stockService.addNgoFundTransaction(req, res);
  },
);

export default stockRouter;
