import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getPaginationOffset, LIST_PAGE_SIZE } from "@src/common/pagination";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";
import type {
  StockInPayload,
  StockInBatchPayload,
  StockItemPayload,
  StockOutPayload,
} from "@src/interfaces/stockInterface";

const logger = pino();

const toNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toNullableInt = (value: unknown): number | null => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : null;
};

const toNullableBigInt = (value: unknown): number | null => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const normalizeStatusForApi = (status?: string | null) => {
  if (!status) return "Active";
  const normalized = String(status).trim().toLowerCase();
  if (normalized === "inactive" || normalized === "i") return "Inactive";
  return "Active";
};

const normalizeStatusForDb = (status?: string | null) => {
  const normalized = normalizeStatusForApi(status);
  return normalized === "Inactive" ? "I" : "A";
};

const normalizeStatusFromDb = (status?: string | null) => {
  if (!status) return "Active";
  const value = String(status).trim().toUpperCase();
  return value === "I" ? "Inactive" : "Active";
};

const normalizeStockItem = (item: any) => ({
  ...item,
  status: normalizeStatusFromDb(item.status),
});

const filterRowsByOrganization = async (
  connection: PoolClient,
  rows: any[],
  orgId: number,
) => {
  const hasOrganizationMeta = rows.some(
    (row) => row && Object.prototype.hasOwnProperty.call(row, "organization_id"),
  );

  if (!hasOrganizationMeta) {
    const allowedItemsResult = await connection.query(
      "SELECT * FROM public.fn_get_scoped_stock_item_ids($1::BIGINT)",
      [orgId],
    );

    const allowedItemIds = new Set(
      (allowedItemsResult.rows || [])
        .map((row) => Number(row.id))
        .filter((id) => Number.isFinite(id)),
    );

    return rows.filter((row) => {
      const rowId = Number(row?.id);
      return !Number.isFinite(rowId) || allowedItemIds.has(rowId);
    });
  }

  return rows.filter((row: any) => {
    const value = row?.organization_id;
    return (
      value === null ||
      value === undefined ||
      value === "" ||
      Number(value) === orgId
    );
  });
};

const nextItemCode = async (connection: PoolClient) => {
  const result = await connection.query(
    `SELECT public.fn_next_stock_item_code() AS code`,
  );
  return result.rows[0]?.code;
};

const resolveBeneficiaryId = async (
  connection: PoolClient,
  beneficiaryInput: string | null,
) => {
  if (!beneficiaryInput?.trim()) return null;

  if (/^\d+$/.test(beneficiaryInput.trim())) {
    return Number(beneficiaryInput);
  }

  const result = await connection.query(
    `SELECT public.fn_resolve_beneficiary_id($1::VARCHAR) AS beneficiary_id`,
    [beneficiaryInput.trim()],
  );

  return result.rows[0]?.beneficiary_id
    ? Number(result.rows[0].beneficiary_id)
    : null;
};

const resolveDonationIdFromReferenceNo = async (
  connection: PoolClient,
  referenceNo: string,
): Promise<number | null> => {
  if (!referenceNo?.trim()) return null;

  const result = await connection.query(
    `SELECT public.fn_resolve_donation_id_from_reference_no($1::VARCHAR) AS donation_id`,
    [referenceNo.trim()],
  );

  return result.rows[0]?.donation_id
    ? Number(result.rows[0].donation_id)
    : null;
};

const resolveDonationIdFromFundTransactionId = async (
  connection: PoolClient,
  fundTransactionId: number,
): Promise<number | null> => {
  if (!fundTransactionId || fundTransactionId <= 0) return null;

  const result = await connection.query(
    `SELECT public.fn_resolve_donation_id_from_fund_transaction_id($1::BIGINT) AS donation_id`,
    [fundTransactionId],
  );

  return result.rows[0]?.donation_id
    ? Number(result.rows[0].donation_id)
    : null;
};

const resolveFundTransactionIdByDonationId = async (
  connection: PoolClient,
  donationId: number,
): Promise<number | null> => {
  if (!donationId || donationId <= 0) return null;

  const result = await connection.query(
    `SELECT public.fn_resolve_fund_transaction_id_by_donation_id($1::BIGINT) AS id`,
    [donationId],
  );

  return result.rows[0]?.id ? Number(result.rows[0].id) : null;
};

const resolveDonationReference = async (
  connection: PoolClient,
  linkedDonationInput: string,
): Promise<{ donationId: number | null; fundTransactionId: number | null }> => {
  if (!linkedDonationInput?.trim()) {
    return { donationId: null, fundTransactionId: null };
  }

  const input = linkedDonationInput.trim();

  if (/^\d+$/.test(input)) {
    const numericValue = Number(input);
    if (numericValue > 0) {
      if (await donationExists(connection, numericValue)) {
        return {
          donationId: numericValue,
          fundTransactionId: await resolveFundTransactionIdByDonationId(
            connection,
            numericValue,
          ),
        };
      }

      const mappedDonationId = await resolveDonationIdFromFundTransactionId(
        connection,
        numericValue,
      );
      if (mappedDonationId) {
        return {
          donationId: mappedDonationId,
          fundTransactionId: numericValue,
        };
      }
    }
  }

  const donationId = await resolveDonationIdFromReferenceNo(connection, input);
  if (donationId) {
    return {
      donationId,
      fundTransactionId: await resolveFundTransactionIdByDonationId(
        connection,
        donationId,
      ),
    };
  }

  return { donationId: null, fundTransactionId: null };
};

const donationExists = async (
  connection: PoolClient,
  donationId: number,
): Promise<boolean> => {
  if (!donationId || donationId <= 0) return false;

  const result = await connection.query(
    `SELECT public.fn_donation_exists($1::BIGINT) AS exists`,
    [donationId],
  );

  return result.rows[0]?.exists === true;
};

const createPurchaseExpenseTransaction = async (
  connection: PoolClient,
  txn_date: string,
  vendorName: string | null,
  invoiceNo: string | null,
  amount: number,
  paymentMode: string | null,
  orgId: number | null = null,
): Promise<void> => {
  if (amount <= 0) return;

  const description = invoiceNo
    ? `Stock purchase - Invoice ${invoiceNo}`
    : "Stock purchase";

  await connection.query(
    `SELECT * FROM public.fn_add_ngo_fund_transaction($1, $2, $3, $4, $5, $6, $7, $8::bigint)`,
    [
      txn_date,
      description,
      vendorName || "Stock Purchase",
      "Expense",
      amount,
      invoiceNo || null,
      paymentMode || null,
      orgId,
    ],
  );
};

const getItems = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_stock_items($1::bigint)`,
      [orgId],
    );
    const rows = result.rows;
    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: rows.map(normalizeStockItem),
    });
  } catch (error) {
    logger.error({ error }, "Error fetching stock items");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch stock items" });
  } finally {
    connection?.release();
  }
};

const getItemById = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT * FROM public.fn_get_stock_item_by_id($1)`,
      [Number(req.params.id)],
    );

    if (!result.rows.length) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Stock item not found" });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: normalizeStockItem(result.rows[0]),
    });
  } catch (error) {
    logger.error({ error }, "Error fetching stock item");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch stock item" });
  } finally {
    connection?.release();
  }
};

const getItemDetail = async (req: Request, res: Response): Promise<void> => {
  const itemId = Number(req.params.id);
  if (!itemId) {
    res.status(HttpStatusCodes.BAD_REQUEST).json({ success: false, message: "Valid stock item ID is required" });
    return;
  }

  try {
    const result = await pool.query(
      `SELECT public.fn_get_stock_item_detail($1) AS detail`,
      [itemId],
    );

    const detail = result.rows[0]?.detail;
    if (!detail) {
      res.status(HttpStatusCodes.NOT_FOUND).json({ success: false, message: "Stock item not found" });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: {
        ...detail,
        item: normalizeStockItem(detail.item),
      },
    });
  } catch (error) {
    logger.error({ error }, "Error fetching stock item detail");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: "Failed to fetch stock item detail" });
  }
};

const addItem = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const payload = req.body as StockItemPayload;

    if (!payload.name?.trim() || !payload.category || !payload.unit) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Name, category, and unit are required to create a stock item",
      });
      return;
    }

    const code =
      payload.code && String(payload.code).trim()
        ? String(payload.code).trim()
        : await nextItemCode(connection);

    const status = normalizeStatusForDb(payload.status);

    const result = await connection.query(
      `SELECT * FROM public.fn_add_stock_item($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        code,
        payload.name,
        payload.category,
        payload.unit,
        toNumber(payload.current_stock),
        toNumber(payload.min_stock),
        payload.location || null,
        status,
        toNullableBigInt(payload.benefit_category_id),
        toNullableBigInt(payload.benefit_item_id),
      ],
    );

    const newItem = result.rows[0];
    const orgId = getActiveOrganizationId(req);
    if (newItem?.id && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('stock_items', $1::bigint, $2::bigint)",
        [newItem.id, orgId],
      );
    }

    // Only create a stock_in + ledger entry if there is an actual opening stock > 0
    const openingStock = toNumber(payload.current_stock);
    if (openingStock > 0) {
      await connection.query(
        `SELECT public.fn_add_stock_item_opening_balance($1::BIGINT, $2::NUMERIC)`,
        [newItem.id, openingStock],
      );
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: normalizeStockItem(newItem),
      message: "Stock item created successfully",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    logger.error({ error, payload: req.body }, "Error creating stock item");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: `Failed to create stock item: ${message}`,
    });
  } finally {
    connection?.release();
  }
};

const updateItem = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const payload = req.body as StockItemPayload;
    const id = Number(payload.id || req.params.id);

    if (!id) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Valid stock item ID is required" });
      return;
    }

    if (!payload.name?.trim() || !payload.category || !payload.unit) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Name, category, and unit are required to update a stock item",
      });
      return;
    }

    let code = payload.code && String(payload.code).trim();
    const existingItemResult = await connection.query(
      `SELECT * FROM public.fn_get_stock_item_by_id($1)`,
      [id],
    );

    if (!existingItemResult.rows.length) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Stock item not found" });
      return;
    }

    const existingItem = existingItemResult.rows[0];
    code = code || existingItem.code;
    const status = payload.status
      ? normalizeStatusForDb(payload.status)
      : normalizeStatusForDb(existingItem.status);

    const result = await connection.query(
      `SELECT * FROM public.fn_update_stock_item($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        id,
        code,
        payload.name,
        payload.category,
        payload.unit,
        toNumber(payload.min_stock),
        payload.location || null,
        status,
        toNullableBigInt(payload.benefit_category_id),
        toNullableBigInt(payload.benefit_item_id),
      ],
    );

    if (!result.rows.length) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Stock item not found" });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: normalizeStockItem(result.rows[0]),
      message: "Stock item updated successfully",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    logger.error({ error, payload: req.body }, "Error updating stock item");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: `Failed to update stock item: ${message}`,
    });
  } finally {
    connection?.release();
  }
};

const deleteItem = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT public.fn_delete_stock_item($1) AS id`,
      [Number(req.params.id)],
    );

    if (!result.rows.length || !result.rows[0].id) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Stock item not found" });
      return;
    }

    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Stock item deleted successfully" });
  } catch (error) {
    logger.error({ error }, "Error deleting stock item");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to delete stock item" });
  } finally {
    connection?.release();
  }
};

const getVendorNames = async (_req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT * FROM public.fn_get_vendor_names()`,
    );
    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows.map((r) => r.vendor_donor_name),
    });
  } catch (error) {
    logger.error({ error }, "Error fetching vendor names");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: "Failed to fetch vendor names" });
  } finally {
    connection?.release();
  }
};

const getStockIn = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_stock_in($1)`,
      [orgId],
    );
    let rows = result.rows;
    if (orgId !== null) {
      rows = rows.filter(
        (r: any) => r.organization_id === null || Number(r.organization_id) === orgId,
      );
    }
    res.status(HttpStatusCodes.OK).json({ success: true, data: rows });
  } catch (error) {
    logger.error({ error }, "Error fetching incoming stock");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch incoming stock" });
  } finally {
    connection?.release();
  }
};

const addStockIn = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();

    const payload = req.body as StockInPayload;
    const itemId = Number(payload.item_id);
    const qty = toNumber(payload.qty);
    const unitCost = toNumber(payload.unit_cost);
    const donationItemId =
      payload.source === "Donation" && payload.donation_item_id
        ? Number(payload.donation_item_id)
        : null;
    let linkedDonationId: number | null = null;
    let linkedFundTransactionId: number | null = null;

    if (payload.source === "Donation" && payload.linked_donation_id != null) {
      const resolved = await resolveDonationReference(
        connection,
        String(payload.linked_donation_id),
      );

      linkedDonationId = resolved.donationId;
      linkedFundTransactionId = resolved.fundTransactionId;

      logger.debug(
        {
          payload,
          resolved_linkedDonationId: linkedDonationId,
          resolved_linkedFundTransactionId: linkedFundTransactionId,
        },
        "addStockIn - linked donation resolved",
      );
    }

    if (!itemId || qty <= 0) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Valid item and quantity are required",
      });
      return;
    }

    // Query to check if the item is a Finance item (consumable_type = '3')
    const isFinanceRes = await connection.query(
      `SELECT public.fn_is_finance_item($1) AS is_finance`,
      [itemId]
    );
    const isFinance = isFinanceRes.rows[0]?.is_finance || false;

    const orgId = getActiveOrganizationId(req);

    if (!isFinance && (payload.source === "Purchase" || payload.source === "Self Purchase")) {
      const purchaseAmount = qty * unitCost;
      const summary = await connection.query(
        `SELECT * FROM public.fn_get_ngo_funds_summary($1::bigint)`,
        [orgId],
      );
      const row = summary.rows[0];
      const availableBalance = row ? Number(row.total_received_all_time) - Number(row.total_spent_all_time) : 0;

      if (purchaseAmount > availableBalance) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: `Insufficient NGO funds. Available balance is Rs. ${availableBalance}, but purchase amount is Rs. ${purchaseAmount}.`,
        });
        return;
      }
    }

    if (linkedDonationId) {
      const fundTransactionId =
        linkedFundTransactionId ??
        (await resolveFundTransactionIdByDonationId(
          connection,
          linkedDonationId,
        ));

      if (!fundTransactionId) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Linked donation fund not found or not eligible",
        });
        return;
      }

      const fundCheck = await connection.query(
        `SELECT receipt_no, balance FROM public.fn_get_donation_fund_balance_by_id($1::bigint, $2::bigint)`,
        [fundTransactionId, orgId],
      );
      if (fundCheck.rows.length === 0) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Linked donation fund not found or not eligible",
        });
        return;
      }
      const balance = Number(fundCheck.rows[0].balance);
      const lineCost = qty * unitCost;
      if (lineCost > balance) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: `Exceeds available fund balance for ${fundCheck.rows[0].receipt_no}`,
        });
        return;
      }
    }

    // Explicitly ensure linked donation exists to avoid FK violations at insert
    if (linkedDonationId) {
      const donationExistsInDb = await donationExists(
        connection,
        linkedDonationId,
      );
      if (!donationExistsInDb) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: `Linked donation ${linkedDonationId} not found`,
          linked_donation_id: linkedDonationId,
        });
        return;
      }
    }

    if (!isFinance && (payload.source === "Purchase" || payload.source === "Self Purchase") && unitCost > 0) {
      const totalCost = qty * unitCost;
      const statsResult = await connection.query(
        `SELECT * FROM public.fn_get_ngo_funds_summary($1::bigint)`,
        [orgId],
      );
      const statsRow = statsResult.rows[0];
      const balance = Number(statsRow?.total_received_all_time || 0) - Number(statsRow?.total_spent_all_time || 0);

      if (totalCost > balance) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: `Insufficient NGO funds. Fund Balance is ₹${balance.toLocaleString("en-IN")}, but stock cost is ₹${totalCost.toLocaleString("en-IN")}.`,
        });
        return;
      }
    }

    try {
      await connection.query("BEGIN");

      const result = await connection.query(
        `SELECT * FROM public.fn_add_stock_in(
           $1::BIGINT,
           $2::NUMERIC,
           $3::NUMERIC,
           $4::VARCHAR,
           $5::VARCHAR,
           $6::VARCHAR,
           $7::DATE,
           $8::VARCHAR,
           $9::BIGINT,
           $10::BIGINT,
           $11::BIGINT,
           $12::VARCHAR,
           $13::TEXT
         )`,
        [
          itemId,
          qty,
          unitCost,
          payload.source,
          payload.vendor_donor_name || null,
          payload.invoice_no || null,
          payload.received_date,
          payload.remarks || null,
          payload.created_by ? Number(payload.created_by) : null,
          donationItemId,
          linkedDonationId,
          payload.payment_mode || null,
          payload.invoice_file || null,
        ],
      );

      if (!isFinance && (payload.source === "Purchase" || payload.source === "Self Purchase")) {
        const purchaseAmount = qty * unitCost;
        await createPurchaseExpenseTransaction(
          connection,
          payload.received_date,
          payload.vendor_donor_name || null,
          payload.invoice_no || null,
          purchaseAmount,
          payload.payment_mode || null,
          orgId,
        );
      }

      const newStockInId = result.rows[0]?.id;
      if (newStockInId && orgId !== null) {
        await connection.query(
          "SELECT public.fn_assign_organization('stock_in', $1::bigint, $2::bigint)",
          [newStockInId, orgId],
        );
      }

      await connection.query("COMMIT");

      res.status(HttpStatusCodes.OK).json({
        success: true,
        data: result.rows[0],
        message: "Stock received successfully",
      });
      return;
    } catch (err: any) {
      if (connection) {
        try {
          await connection.query("ROLLBACK");
        } catch (rollbackError) {
          logger.error(
            { error: rollbackError },
            "addStockIn - rollback failed",
          );
        }
      }

      logger.error(
        { error: err, payload, resolved_linkedDonationId: linkedDonationId },
        "addStockIn - error during fn_add_stock_in",
      );
      // Catch common FK violation and return friendly error
      const msg = err?.message || String(err);
      if (msg.includes("violates foreign key constraint")) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message:
            "Linked donation fund invalid — operation prevented to avoid DB foreign key error",
          detail: msg,
        });
        return;
      }
      throw err;
    }
  } catch (error) {
    logger.error({ error }, "Error receiving stock");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to receive stock" });
  } finally {
    connection?.release();
  }
};

const getStockOut = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_stock_out($1)`,
      [orgId],
    );
    let rows = result.rows;
    if (orgId !== null) {
      rows = rows.filter(
        (r: any) => r.organization_id === null || Number(r.organization_id) === orgId,
      );
    }
    res.status(HttpStatusCodes.OK).json({ success: true, data: rows });
  } catch (error) {
    logger.error({ error }, "Error fetching stock issue records");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch stock issue records" });
  } finally {
    connection?.release();
  }
};

const addStockOut = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const payload = req.body as StockOutPayload;

    const itemId = Number(payload.item_id);
    const qty = toNumber(payload.qty);

    const beneficiaryInput = payload.beneficiary_id
      ? String(payload.beneficiary_id)
      : null;

    // UUID validation helper
    const isUuid = (v: string) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

    // ✅ New fields (project logic)
    const projectId =
      payload.project_id && isUuid(String(payload.project_id))
        ? String(payload.project_id)
        : null;

    const budgetId =
      payload.budget_id && isUuid(String(payload.budget_id))
        ? String(payload.budget_id)
        : null;

    const unitCost =
      payload.unit_cost !== undefined ? toNumber(payload.unit_cost) : null;

    // ✅ Validation
    if (!itemId || qty <= 0) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Valid item and quantity are required",
      });
      return;
    }

    // ✅ Detect if this is a Finance item (consumable_type = '3')
    const itemTypeResult = await connection.query(
      `SELECT public.fn_is_finance_item($1) AS is_finance`,
      [itemId],
    );
    const isFinanceItem = itemTypeResult.rows[0]?.is_finance === true;

    // ✅ For Finance items: validate against overall NGO fund balance
    if (isFinanceItem) {
      const orgId = getActiveOrganizationId(req);
      const summary = await connection.query(
        `SELECT * FROM public.fn_get_ngo_funds_summary($1::bigint)`,
        [orgId],
      );
      const row = summary.rows[0];
      const availableBalance = row
        ? Number(row.total_received_all_time) - Number(row.total_spent_all_time)
        : 0;

      if (qty > availableBalance) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: `Insufficient NGO funds. Available balance is ₹${availableBalance.toLocaleString("en-IN")}, but requested amount is ₹${qty.toLocaleString("en-IN")}.`,
        });
        return;
      }
    }

    let benefitCategoryId = toNullableBigInt(payload.benefit_category_id);
    let benefitItemId = toNullableBigInt(payload.benefit_item_id);

    if (!benefitCategoryId || !benefitItemId) {
      const itemLinkResult = await connection.query(
        `SELECT * FROM public.fn_get_stock_item_benefit_link($1::BIGINT)`,
        [itemId],
      );
      const itemLink = itemLinkResult.rows[0] || {};
      benefitCategoryId =
        benefitCategoryId ?? toNullableBigInt(itemLink.benefit_category_id);
      benefitItemId =
        benefitItemId ?? toNullableBigInt(itemLink.benefit_item_id);
    }

    // Derive source: if user explicitly provided a source (e.g. "Scrap", "Return to Donor"),
    // use it. Otherwise default to "Beneficiary" when a beneficiary is linked, or "Issue Stock".
    let source = payload.source || null;
    if (!source) {
      if (beneficiaryInput) {
        source = "Beneficiary";
      } else {
        source = "Issue Stock";
      }
    }

    await connection.query("BEGIN");

    const orgId = getActiveOrganizationId(req);

    // ✅ Updated function call with project fields, source, and organization_id
    const result = await connection.query(
      `SELECT *
       FROM public.fn_issue_stock_out(
         $1::BIGINT,
         $2::NUMERIC,
         $3::VARCHAR,
         $4::VARCHAR,
         $5::DATE,
         $6::VARCHAR,
         $7::VARCHAR,
         $8::BIGINT,
         $9::BIGINT,
         $10::UUID,
         $11::UUID,
         $12::NUMERIC,
         $13::VARCHAR,
         $14::VARCHAR,
         $15::BIGINT
       )`,
      [
        itemId,
        qty,
        beneficiaryInput,
        payload.purpose,
        payload.issue_date,
        payload.issued_by || null,
        payload.remarks || null,
        benefitCategoryId,
        benefitItemId,
        projectId,
        budgetId,
        unitCost,
        payload.payment_mode || null,
        source,
        orgId,
      ],
    );

    const issueResult = result.rows[0];

    if (!issueResult?.success) {
      await connection.query("ROLLBACK");

      const statusCode =
        issueResult?.message === "Active stock item not found"
          ? HttpStatusCodes.NOT_FOUND
          : HttpStatusCodes.BAD_REQUEST;

      res.status(statusCode).json({
        success: false,
        message: issueResult?.message || "Failed to issue stock",
      });
      return;
    }

    if (issueResult.stock_out_id && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('stock_out', $1::bigint, $2::bigint)",
        [issueResult.stock_out_id, orgId],
      );
    }

    await connection.query("COMMIT");

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: {
        id: issueResult.stock_out_id,
        beneficiary_tracking: issueResult.beneficiary_tracking,
      },
      message: issueResult.message,
    });
  } catch (error) {
    await connection?.query("ROLLBACK").catch(() => { });

    logger.error({ error }, "Error issuing stock");

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to issue stock: " + (error as Error).message,
    });
  } finally {
    connection?.release();
  }
};

const getLedger = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const itemId = req.query.item_id ? Number(req.query.item_id) : null;
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_stock_ledger($1, $2)`,
      [itemId, orgId],
    );
    let rows = result.rows;
    if (orgId !== null) {
      rows = rows.filter(
        (r: any) => r.organization_id === null || Number(r.organization_id) === orgId,
      );
    }
    res.status(HttpStatusCodes.OK).json({ success: true, data: rows });
  } catch (error) {
    logger.error({ error }, "Error fetching stock ledger");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch stock ledger" });
  } finally {
    connection?.release();
  }
};

const getSummary = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_stock_summary($1)`,
      [orgId],
    );
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: result.rows[0] });
  } catch (error) {
    logger.error({ error }, "Error fetching stock summary");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch stock summary" });
  } finally {
    connection?.release();
  }
};

const getBenefitCategories = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_stock_master_categories($1)`,
      [orgId],
    );
    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
  } catch (error) {
    logger.error({ error }, "Error fetching benefit categories");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch benefit categories" });
  } finally {
    connection?.release();
  }
};

const getBenefitItems = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const categoryId = req.query.category_id
      ? Number(req.query.category_id)
      : null;
    if (!categoryId) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "category_id query param is required",
      });
      return;
    }
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_stock_master_values($1, $2)`,
      [categoryId, orgId],
    );

    const filteredRows = result.rows
      .filter((row: any) => {
        const status = String(row.status || "A")
          .trim()
          .toUpperCase();
        return status === "A" || status === "ACTIVE";
      })
      .map((row: any) => ({
        id: Number(row.id),
        name: row.type_name,
        type_name: row.type_name,
        description: row.description || "",
      }));

    res.status(HttpStatusCodes.OK).json({ success: true, data: filteredRows });
  } catch (error) {
    logger.error({ error }, "Error fetching benefit items");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch benefit items" });
  } finally {
    connection?.release();
  }
};

const getPendingDonationItems = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT * FROM public.fn_get_pending_donation_items()`,
    );
    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
  } catch (error) {
    logger.error({ error }, "Error fetching pending donation items");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch pending donation items",
    });
  } finally {
    connection?.release();
  }
};

const addStockInBatch = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();

    const payload = req.body as StockInBatchPayload;

    if (
      !payload.lines ||
      !Array.isArray(payload.lines) ||
      payload.lines.length === 0
    ) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "At least one line item is required",
      });
      return;
    }

    if (!payload.received_date || !payload.source) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Source and received date are required",
      });
      return;
    }

    // Sanitise lines: cast IDs and quantities, exclude invalid rows
    const lines = payload.lines
      .filter((l) => toNumber(l.item_id) > 0 && toNumber(l.qty) > 0)
      .map((l) => ({
        item_id: toNumber(l.item_id),
        qty: toNumber(l.qty),
        unit_cost: toNumber(l.unit_cost),
        donation_item_id: toNullableBigInt(l.donation_item_id),
        linked_donation_input:
          payload.source === "Donation" && l.linked_donation_id !== undefined
            ? String(l.linked_donation_id).trim()
            : null,
        linked_donation_id:
          payload.source === "Donation"
            ? toNullableBigInt(l.linked_donation_id)
            : null,
        linked_fund_transaction_id: null as number | null,
        expiry_date: l.expiry_date || null,
      }));

    for (const line of lines) {
      if (
        payload.source === "Donation" &&
        (line.linked_donation_id || line.linked_donation_input)
      ) {
        const lookupValue =
          line.linked_donation_input || String(line.linked_donation_id);
        const resolved = await resolveDonationReference(
          connection,
          lookupValue,
        );
        line.linked_donation_id = resolved.donationId;
        line.linked_fund_transaction_id = resolved.fundTransactionId;
      }
    }

    if (!lines.length) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message:
          "No valid line items found — each line needs item_id and qty > 0",
      });
      return;
    }

    // Group cost by linked_donation_id and check balance
    const fundCosts: Record<number, number> = {};
    for (const line of lines) {
      if (line.linked_donation_id) {
        const cost = line.qty * line.unit_cost;
        fundCosts[Number(line.linked_donation_id)] =
          (fundCosts[Number(line.linked_donation_id)] || 0) + cost;
      }
    }

    for (const [donationId, totalCost] of Object.entries(fundCosts)) {
      const fundTransactionId = await resolveFundTransactionIdByDonationId(
        connection,
        Number(donationId),
      );
      if (!fundTransactionId) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Linked donation fund not found or not eligible",
        });
        return;
      }

      const fundCheck = await connection.query(
        `SELECT receipt_no, balance FROM public.fn_get_donation_fund_balance_by_id($1)`,
        [fundTransactionId],
      );
      if (fundCheck.rows.length === 0) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Linked donation fund not found or not eligible",
        });
        return;
      }
      const balance = Number(fundCheck.rows[0].balance);
      if (totalCost > balance) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: `Exceeds available fund balance for ${fundCheck.rows[0].receipt_no}`,
        });
        return;
      }
    }

    const orgId = getActiveOrganizationId(req);

    if (payload.source === "Purchase" || payload.source === "Self Purchase") {
      let nonFinanceTotalCost = 0;
      for (const line of lines) {
        const isFinanceRes = await connection.query(
          `SELECT public.fn_is_finance_item($1) AS is_finance`,
          [line.item_id]
        );
        const isFinance = isFinanceRes.rows[0]?.is_finance || false;
        if (!isFinance) {
          nonFinanceTotalCost += (Number(line.qty) || 0) * (Number(line.unit_cost) || 0);
        }
      }

      if (nonFinanceTotalCost > 0) {
        const summary = await connection.query(
          `SELECT * FROM public.fn_get_ngo_funds_summary($1::bigint)`,
          [orgId],
        );
        const row = summary.rows[0];
        const availableBalance = row ? Number(row.total_received_all_time) - Number(row.total_spent_all_time) : 0;

        if (nonFinanceTotalCost > availableBalance) {
          res.status(HttpStatusCodes.BAD_REQUEST).json({
            success: false,
            message: `Insufficient NGO funds. Available balance is Rs. ${availableBalance}, but purchase amount is Rs. ${nonFinanceTotalCost}.`,
          });
          return;
        }
      }
    }

    // Ensure each referenced linked_donation_id actually exists in the
    // ngo_fund_transactions table to avoid DB foreign-key violations.
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      if (line.linked_donation_id) {
        const linkedId = line.linked_donation_id;
        const donationExistsInDb = await donationExists(
          connection,
          Number(linkedId),
        );
        if (!donationExistsInDb) {
          const resolved = await resolveDonationReference(
            connection,
            String(linkedId),
          );
          if (resolved.donationId) {
            line.linked_donation_id = resolved.donationId;
            line.linked_fund_transaction_id = resolved.fundTransactionId;
            continue;
          }

          if (line.linked_donation_input) {
            const resolvedId = await resolveDonationReference(
              connection,
              line.linked_donation_input,
            );
            if (resolvedId.donationId) {
              line.linked_donation_id = resolvedId.donationId;
              line.linked_fund_transaction_id = resolvedId.fundTransactionId;
              continue;
            }
          }

          res.status(HttpStatusCodes.BAD_REQUEST).json({
            success: false,
            message: `Linked donation ${linkedId} not found`,
            lineIndex: i,
            linked_donation_id: linkedId,
          });
          return;
        }
      } else if (line.linked_donation_input) {
        const receiptInput = line.linked_donation_input;
        const resolved = await resolveDonationReference(
          connection,
          receiptInput,
        );
        if (resolved.donationId) {
          line.linked_donation_id = resolved.donationId;
          line.linked_fund_transaction_id = resolved.fundTransactionId;
        } else {
          res.status(HttpStatusCodes.BAD_REQUEST).json({
            success: false,
            message: `Linked donation fund ${receiptInput} not found`,
            lineIndex: i,
            linked_donation_input: receiptInput,
          });
          return;
        }
      }
    }

    // Prepare cleaned lines (remove linked_donation_input) to send to DB
    const cleanedLines = lines.map(
      ({ linked_donation_input, ...rest }) => rest,
    );

    // Debug: log incoming payload and cleanedLines to trace FK/value issues
    logger.debug(
      { payload, cleanedLines },
      "addStockInBatch - incoming payload and cleanedLines",
    );

    await connection.query("BEGIN");

    const result = await connection.query(
      `SELECT * FROM public.fn_add_stock_in_batch($1::VARCHAR, $2::VARCHAR, $3::VARCHAR, $4::DATE, $5::VARCHAR, $6::BIGINT, $7::JSON, $8::VARCHAR, $9::TEXT, $10::VARCHAR, $11::VARCHAR, $12::BIGINT)`,
      [
        payload.source,
        payload.vendor_donor_name || null,
        payload.invoice_no || null,
        payload.received_date,
        payload.remarks || null,
        payload.created_by ? Number(payload.created_by) : null,
        JSON.stringify(cleanedLines),
        payload.payment_mode || null,
        payload.invoice_file || null,
        payload.added_by || null,
        payload.entry_reason || null,
        orgId,
      ],
    );

    if (payload.source === "Purchase" || payload.source === "Self Purchase") {
      let nonFinanceTotalCost = 0;
      for (const line of cleanedLines) {
        const isFinanceRes = await connection.query(
          `SELECT public.fn_is_finance_item($1) AS is_finance`,
          [line.item_id]
        );
        const isFinance = isFinanceRes.rows[0]?.is_finance || false;
        if (!isFinance) {
          nonFinanceTotalCost += (Number(line.qty) || 0) * (Number(line.unit_cost) || 0);
        }
      }

      if (nonFinanceTotalCost > 0) {
        await createPurchaseExpenseTransaction(
          connection,
          payload.received_date,
          payload.vendor_donor_name || null,
          payload.invoice_no || null,
          nonFinanceTotalCost,
          payload.payment_mode || null,
          orgId,
        );
      }
    }

    await connection.query("COMMIT");

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows,
      message: `${result.rows.length} stock line(s) received successfully`,
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.query("ROLLBACK");
      } catch (rollbackError) {
        logger.error(
          { error: rollbackError },
          "addStockInBatch - rollback failed",
        );
      }
    }
    const message = error instanceof Error ? error.message : "Unknown error";
    logger.error({ error }, "Error receiving batch stock");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: `Failed to receive stock: ${message}`,
    });
  } finally {
    connection?.release();
  }
};

const getDonorHistory = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const donorName = req.query.donor_name
      ? String(req.query.donor_name)
      : null;

    if (!donorName?.trim()) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "donor_name query param is required",
      });
      return;
    }

    const result = await connection.query(
      `SELECT * FROM public.fn_get_donor_stock_history($1)`,
      [donorName.trim()],
    );
    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
  } catch (error) {
    logger.error({ error }, "Error fetching donor history");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch donor history",
    });
  } finally {
    connection?.release();
  }
};

const getStockDonors = async (_req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT * FROM public.fn_get_stock_donors()`,
    );
    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
  } catch (error) {
    logger.error({ error }, "Error fetching stock donors");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch stock donors",
    });
  } finally {
    connection?.release();
  }
};

const deleteStockOut = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const id = Number(req.params.id);
    if (!id) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Valid stock out ID is required" });
      return;
    }

    connection = await pool.connect();
    const result = await connection.query(
      `SELECT public.fn_delete_stock_out($1) AS deleted`,
      [id],
    );

    if (!result.rows[0]?.deleted) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Stock issue not found" });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Stock issue deleted and stock restored",
    });
  } catch (error) {
    logger.error({ error }, "Error deleting stock out");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to delete stock issue" });
  } finally {
    connection?.release();
  }
};

const updateStockOut = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const payload = req.body as StockOutPayload;
    const id = Number(payload.id || req.params.id);

    if (!id) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Valid stock out ID is required" });
      return;
    }

    const newUnitCost =
      payload.unit_cost !== undefined ? toNumber(payload.unit_cost) : null;

    connection = await pool.connect();
    const result = await connection.query(
      `SELECT public.fn_update_stock_out($1, $2, $3, $4, $5) AS data`,
      [
        id,
        newUnitCost,
        payload.issue_date || null,
        payload.issued_by ?? null,
        payload.remarks ?? null,
      ],
    );

    if (!result.rows[0]?.data) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Stock issue not found" });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0].data,
      message: "Stock issue updated successfully",
    });
  } catch (error) {
    logger.error({ error }, "Error updating stock out");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to update stock issue: " + (error as Error).message,
    });
  } finally {
    connection?.release();
  }
};

const getDonationFunds = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_donation_fund_balance($1::bigint)`,
      [orgId],
    );
    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
  } catch (error) {
    logger.error({ error }, "Error fetching donation funds");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch donation funds" });
  } finally {
    connection?.release();
  }
};

const getFundDebug = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const receiptNo = req.query.receipt_no
      ? String(req.query.receipt_no).trim()
      : null;
    const id = req.query.id ? Number(req.query.id) : null;
    const orgId = getActiveOrganizationId(req);

    if (!receiptNo && !id) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Provide receipt_no or id query param",
      });
      return;
    }

    connection = await pool.connect();

    // Use stored function to look up the fund transaction — handles receipt_no OR id/donation_id lookup
    const txResult = await connection.query(
      `SELECT * FROM public.fn_get_fund_debug_transaction($1::VARCHAR, $2::BIGINT)`,
      [receiptNo ?? null, id ?? null],
    );

    if (!txResult.rows.length) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Donation fund not found",
      });
      return;
    }

    const fund = txResult.rows[0];
    const balanceRes = await connection.query(
      `SELECT receipt_no, balance, utilized, amount FROM public.fn_get_donation_fund_balance_by_id($1::bigint, $2::bigint)`,
      [Number(fund.id), orgId],
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: {
        fund,
        balance: balanceRes.rows[0] || null,
      },
    });
  } catch (error) {
    logger.error({ error }, "Error fetching fund debug info");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch fund debug info" });
  } finally {
    connection?.release();
  }
};

const getNgoFundsData = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    // 1. Fetch transactions with running balance via stored function
    const txResult = await connection.query(
      `SELECT * FROM public.fn_get_ngo_fund_transactions($1::bigint)`,
      [orgId],
    );

    // 2. Fetch stats via stored function
    const statsResult = await connection.query(
      `SELECT * FROM public.fn_get_ngo_funds_summary($1::bigint)`,
      [orgId],
    );
    const statsRow = statsResult.rows[0];

    const totalReceived = Number(statsRow?.total_received_fy || 0);
    const totalReceivedAllTime = Number(statsRow?.total_received_all_time || 0);
    const totalSpent = Number(statsRow?.total_spent_all_time || 0);
    const balance = totalReceivedAllTime - totalSpent;
    const activeSources = Number(statsRow?.active_sources || 0);

    // 3. Fetch Fund Sources list via stored function
    const sourcesResult = await connection.query(
      `SELECT * FROM public.fn_get_ngo_fund_sources($1::bigint)`,
      [orgId],
    );

    // 4. Fetch Fund Utilisation via stored function
    const utilisationResult = await connection.query(
      `SELECT * FROM public.fn_get_ngo_fund_utilisation($1::bigint)`,
      [orgId],
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: {
        summary: {
          totalReceived,
          totalReceivedAllTime,
          totalSpent,
          balance,
          activeSources,
        },
        transactions: txResult.rows,
        sources: sourcesResult.rows,
        utilisation: utilisationResult.rows,
      },
    });
  } catch (error) {
    logger.error({ error }, "Error fetching NGO funds data");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch NGO funds data" });
  } finally {
    connection?.release();
  }
};

const getNgoFundBalance = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const statsResult = await connection.query(
      `SELECT * FROM public.fn_get_ngo_funds_summary($1::bigint)`,
      [orgId],
    );
    const row = statsResult.rows[0];
    const totalReceived = Number(row?.total_received_all_time || 0);
    const totalSpent = Number(row?.total_spent_all_time || 0);
    const balance = totalReceived - totalSpent;
    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: { total_received: totalReceived, total_spent: totalSpent, balance },
    });
  } catch (error) {
    logger.error({ error }, "Error fetching NGO fund balance");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch NGO fund balance" });
  } finally {
    connection?.release();
  }
};

const addNgoFundTransaction = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const {
      txn_date,
      description,
      fund_source,
      txn_type,
      amount,
      reference_no,
      payment_mode,
    } = req.body;

    if (
      !txn_date ||
      !description ||
      !fund_source ||
      !txn_type ||
      amount === undefined ||
      amount === null
    ) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Date, description, fund source, type and amount are required",
      });
      return;
    }

    const amtNum = Number(amount);
    if (isNaN(amtNum) || amtNum <= 0) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Amount must be a positive number",
      });
      return;
    }

    if (!["Grant", "Donation", "Income", "Expense"].includes(txn_type)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid transaction type",
      });
      return;
    }

    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    // Insert new transaction via stored function
    const result = await connection.query(
      `SELECT * FROM public.fn_add_ngo_fund_transaction($1, $2, $3, $4, $5, $6, $7, $8::bigint)`,
      [
        txn_date,
        description,
        fund_source,
        txn_type,
        amtNum,
        reference_no || null,
        payment_mode || null,
        orgId,
      ],
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0],
      message: "Transaction added successfully",
    });
  } catch (error) {
    logger.error({ error }, "Error adding NGO fund transaction");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to add transaction" });
  } finally {
    connection?.release();
  }
};

const getItemsPaginated = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const limit = LIST_PAGE_SIZE;
    const offset = getPaginationOffset(req.query);
    const search = (req.query.search as string) || null;
    const categoryId = req.query.category_id
      ? Number(req.query.category_id)
      : null;
    const itemType = (req.query.item_type as string) || null; // "Consumable" | "Non-Consumable"
    const orgId = getActiveOrganizationId(req);
    connection = await pool.connect();
    const [countResult, result] = await Promise.all([
      connection.query(
        `SELECT 
           COUNT(*)::BIGINT AS total_count,
           COALESCE(SUM(current_stock), 0)::NUMERIC AS total_stock_qty
         FROM public.fn_get_stock_items($1::BIGINT)
         WHERE status IN ('A', 'I')
           AND ($2::VARCHAR IS NULL OR $2::VARCHAR = ''
             OR LOWER(COALESCE(code::TEXT,'')) LIKE '%' || LOWER($2::VARCHAR) || '%'
             OR LOWER(name) LIKE '%' || LOWER($2::VARCHAR) || '%'
             OR LOWER(COALESCE(location,'')) LIKE '%' || LOWER($2::VARCHAR) || '%')
           AND ($3::BIGINT IS NULL 
                OR benefit_category_id = $3::BIGINT
                OR category IN (SELECT name FROM public.asset_master WHERE id = $3::BIGINT)
                OR category IN (SELECT type_name FROM public.stock_master WHERE id = $3::BIGINT))
           AND ($4::VARCHAR IS NULL OR $4::VARCHAR = '' OR $4::VARCHAR = 'All' OR item_type = $4::VARCHAR)`,
        [orgId, search, categoryId, itemType],
      ),
      connection.query(
        `SELECT * FROM public.fn_get_stock_items_paginated($1::VARCHAR, $2::BIGINT, $3::VARCHAR, $4::INT, $5::INT, $6::BIGINT)`,
        [search, categoryId, itemType, limit, offset, orgId],
      ),
    ]);
    const totalCount = Number(countResult.rows[0]?.total_count) || 0;
    const totalStockQty = parseFloat(countResult.rows[0]?.total_stock_qty || 0);
    const rows = result.rows;
    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: rows.map(normalizeStockItem),
      total: totalCount,
      totalStockQty: totalStockQty,
      limit,
    });
  } catch (error) {
    logger.error({ error }, "Error fetching stock items paginated");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch stock items" });
  } finally {
    connection?.release();
  }
};

const getStockInPaginated = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const limit = LIST_PAGE_SIZE;
    const offset = getPaginationOffset(req.query);
    const search = (req.query.search as string) || null;
    const orgId = getActiveOrganizationId(req);
    connection = await pool.connect();
    const countResult = await connection.query(
      `SELECT public.fn_get_stock_in_count($1, $2) AS total_count`,
      [search, orgId],
    );
    const result = await connection.query(
      `SELECT * FROM public.fn_get_stock_in_paginated($1, $2, $3, $4)`,
      [limit, offset, search, orgId],
    );
    const totalCount = Number(countResult.rows[0]?.total_count) || 0;
    let rows = result.rows;
    if (orgId !== null) {
      rows = rows.filter(
        (r: any) => r.organization_id === null || Number(r.organization_id) === orgId,
      );
    }
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: rows, total: totalCount, limit });
  } catch (error) {
    logger.error({ error }, "Error fetching stock-in paginated");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch stock-in records" });
  } finally {
    connection?.release();
  }
};

const getStockOutPaginated = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const limit = LIST_PAGE_SIZE;
    const offset = getPaginationOffset(req.query);
    const search = (req.query.search as string) || null;
    const orgId = getActiveOrganizationId(req);
    connection = await pool.connect();
    const countResult = await connection.query(
      `SELECT public.fn_get_stock_out_count($1, $2) AS total_count`,
      [search, orgId],
    );
    const result = await connection.query(
      `SELECT * FROM public.fn_get_stock_out_paginated($1, $2, $3, $4)`,
      [limit, offset, search, orgId],
    );
    const totalCount = Number(countResult.rows[0]?.total_count) || 0;
    let rows = result.rows;
    if (orgId !== null) {
      rows = rows.filter(
        (r: any) => r.organization_id === null || Number(r.organization_id) === orgId,
      );
    }
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: rows, total: totalCount, limit });
  } catch (error) {
    logger.error({ error }, "Error fetching stock-out paginated");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch stock-out records" });
  } finally {
    connection?.release();
  }
};

export default {
  getItems,
  getItemById,
  getItemDetail,
  addItem,
  updateItem,
  deleteItem,
  getStockIn,
  addStockIn,
  addStockInBatch,
  getStockOut,
  addStockOut,
  updateStockOut,
  getLedger,
  getSummary,
  getBenefitCategories,
  getBenefitItems,
  getPendingDonationItems,
  getDonorHistory,
  getStockDonors,
  deleteStockOut,
  getDonationFunds,
  getFundDebug,
  getNgoFundsData,
  getNgoFundBalance,
  addNgoFundTransaction,
  getItemsPaginated,
  getStockInPaginated,
  getStockOutPaginated,
  getVendorNames,
};
