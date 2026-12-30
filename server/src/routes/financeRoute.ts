import { Router } from "express";
import { getTransactionLedger } from "../controllers/financeController";

const router = Router();

router.get("/transaction-ledger", getTransactionLedger);

export default router;
