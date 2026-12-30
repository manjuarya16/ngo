import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";

const logger = pino();

export const getStockDashboardData = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    const dbRes = await connection.query(
      `SELECT * FROM public.fn_get_stock_dashboard_stats($1::bigint)`,
      [orgId]
    );
    const stats = dbRes.rows[0].fn_get_stock_dashboard_stats;

    // Build the expected response format from the JSON payload
    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: {
        totalItems: parseInt(stats.items.total_items, 10),
        totalCategories: parseInt(stats.items.total_categories, 10),
        totalSubCategories: parseInt(stats.items.total_subcategories, 10),
        consumableCount: parseInt(stats.items.consumable_count, 10),
        nonConsumableCount: parseInt(stats.items.non_consumable_count, 10),
        currentStock: parseInt(stats.items.current_stock || 0, 10),
        lowStockItems: parseInt(stats.items.low_stock_items, 10),
        outOfStockItems: parseInt(stats.items.out_of_stock_items, 10),
        deadStockItems: parseInt(stats.items.dead_stock_items, 10),
        inventoryValue: parseFloat(stats.valuation.total_value),
        totalCash: parseFloat(stats.finance.total_cash),
        totalOnline: parseFloat(stats.finance.total_online),
        categoryValuation: stats.category_valuation,
        totalIn: parseInt(stats.in_out.total_in, 10),
        totalOut: parseInt(stats.in_out.total_out, 10),
        categoryMix: stats.category_mix,
        monthlyTrend: stats.monthly_trend,
        fundSummary: stats.fund_summary
      },
    });
  } catch (error: any) {
    logger.error("Error fetching stock dashboard data:", error);
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

export const getStockReportData = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const { type, fromDate, toDate, category, item, source, vendor, location, item_type, project, beneficiary } = req.query;
    const orgId = getActiveOrganizationId(req);

    connection = await pool.connect();

    switch (type) {
      case 'stock-in': {
        const inRes = await connection.query(
          `SELECT * FROM public.fn_get_stock_in_report($1, $2, $3, $4, $5, $6, $7)`,
          [fromDate || null, toDate || null, category ? String(category) : null, item ? String(item) : null, source ? String(source) : null, vendor ? String(vendor) : null, orgId]
        );
        res.status(HttpStatusCodes.OK).json({ success: true, data: inRes.rows });
        break;
      }

      case 'stock-out': {
        const outRes = await connection.query(
          `SELECT * FROM public.fn_get_stock_out_report($1, $2, $3, $4, $5, $6, $7)`,
          [fromDate || null, toDate || null, category ? String(category) : null, item ? String(item) : null, project ? String(project) : null, beneficiary ? String(beneficiary) : null, orgId]
        );
        res.status(HttpStatusCodes.OK).json({ success: true, data: outRes.rows });
        break;
      }

      case 'stock-ledger': {
        // We append time for accurate timestamp comparison just like the original logic
        const pFrom = fromDate ? `${fromDate} 00:00:00` : null;
        const pTo = toDate ? `${toDate} 23:59:59` : null;

        const ledgerRes = await connection.query(
          `SELECT * FROM public.fn_get_stock_ledger_report($1, $2, $3, $4, $5)`,
          [pFrom, pTo, category ? String(category) : null, item ? String(item) : null, orgId]
        );
        res.status(HttpStatusCodes.OK).json({ success: true, data: ledgerRes.rows });
        break;
      }
        
      case 'inventory-valuation': {
        const valRes = await connection.query(
          `SELECT * FROM public.fn_get_inventory_valuation_report($1, $2, $3)`,
          [category ? String(category) : null, item ? String(item) : null, orgId]
        );
        res.status(HttpStatusCodes.OK).json({ success: true, data: valRes.rows });
        break;
      }

      case 'consumable-report': {
        const conRes = await connection.query(
          `SELECT * FROM public.fn_get_consumable_report($1, $2, $3)`,
          [category ? String(category) : null, item_type ? String(item_type) : null, orgId]
        );
        res.status(HttpStatusCodes.OK).json({ success: true, data: conRes.rows });
        break;
      }

      case 'online-transactions': {
        const onlineRes = await connection.query(
          `SELECT * FROM public.fn_get_donations_report($1, $2, false, $3)`,
          [fromDate || null, toDate || null, orgId]
        );
        res.status(HttpStatusCodes.OK).json({ success: true, data: onlineRes.rows });
        break;
      }

      case 'cash-transactions': {
        const cashRes = await connection.query(
          `SELECT * FROM public.fn_get_donations_report($1, $2, true, $3)`,
          [fromDate || null, toDate || null, orgId]
        );
        res.status(HttpStatusCodes.OK).json({ success: true, data: cashRes.rows });
        break;
      }

      default:
        res.status(HttpStatusCodes.BAD_REQUEST).json({ success: false, message: 'Invalid report type' });
        break;
    }

  } catch (error: any) {
    logger.error("Error fetching stock report data:", error);
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

export default {
  getStockDashboardData,
  getStockReportData,
};
