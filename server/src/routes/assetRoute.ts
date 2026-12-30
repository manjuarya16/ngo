import { Router, Request, Response } from "express";
import assetService from "@src/services/assetService";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";
import { validateAssetOut } from "@src/schemas/assetSchema";

const assetRouter = Router();
const { jwtAuth } = passportAuth;

// ── Asset Master (hierarchy like stock_master) ──
assetRouter.get("/master", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.getAllAssetMaster(req, res); });
assetRouter.post("/master/add", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.addAssetMaster(req, res); });
assetRouter.put("/master/update", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.updateAssetMaster(req, res); });
assetRouter.delete("/master/delete/:id", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.deleteAssetMaster(req, res); });
assetRouter.get("/master/values/:parentId", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.getAssetMasterValues(req, res); });

// ── Asset Items (quantity-tracked like stock_items) ──
assetRouter.get("/items/summary", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.getAssetItemSummary(req, res); });
/* Paginated routes - must come before /:id routes */
assetRouter.get("/items/paginated", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.getAssetItemsPaginated(req, res); });
assetRouter.get("/in/paginated", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.getAssetInPaginated(req, res); });
assetRouter.get("/items", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.getAssetItems(req, res); });
assetRouter.get("/items/:id", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.getAssetItemById(req, res); });
assetRouter.get("/items/:id/history", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.getAssetItemHistory(req, res); });
assetRouter.post("/items/add", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.addAssetItem(req, res); });
assetRouter.put("/items/update", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.updateAssetItem(req, res); });
assetRouter.delete("/items/delete/:id", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.deleteAssetItem(req, res); });

// ── Asset In / Ledger ──
assetRouter.get("/in", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.getAssetIn(req, res); });
assetRouter.post("/in/add", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.addAssetIn(req, res); });
assetRouter.get("/ledger", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.getAssetLedger(req, res); });

// ── Asset Out ──
assetRouter.get("/out", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.getAssetOut(req, res); });
assetRouter.post("/out/add", jwtAuth, checkAuth, validateAssetOut, (req: Request, res: Response) => { assetService.addAssetOut(req, res); });

// ── Categories ──
assetRouter.get("/categories", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.getCategories(req, res); });
assetRouter.post("/categories/save", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.saveCategory(req, res); });
assetRouter.delete("/categories/delete/:id", jwtAuth, checkAuth, (req: Request, res: Response) => { assetService.deleteCategory(req, res); });



export default assetRouter;
