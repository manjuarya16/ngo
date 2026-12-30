import { Request, Response } from "express";
import { financeService } from "../services/financeService";

export const getTransactionLedger = async (req: Request, res: Response) => {
  try {
    const { startDate, endDate, paymentMode } = req.query;
    const data = await financeService.getTransactionLedger(
      startDate as string, 
      endDate as string,
      paymentMode as string
    );
    res.status(200).json(data);
  } catch (error: any) {
    console.error("Error fetching transaction ledger:", error);
    res.status(500).json({ message: error.message });
  }
};
