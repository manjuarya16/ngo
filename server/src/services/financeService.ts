import pool from "../db/db";

export class FinanceService {
  async getTransactionLedger(startDate?: string, endDate?: string, paymentMode?: string) {
    const query = `SELECT * FROM public.fn_get_transaction_ledger($1, $2, $3)`;
    
    const params: any[] = [
      startDate || null,
      endDate || null,
      paymentMode || null
    ];

    const result = await pool.query(query, params);
    return result.rows;
  }

}

export const financeService = new FinanceService();
