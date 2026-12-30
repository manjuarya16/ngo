import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getPaginationOffset, LIST_PAGE_SIZE } from "@src/common/pagination";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";


const toLocalYYYYMMDD = (dateVal: any) => {
  if (!dateVal) return null;
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
const logger = pino();

const toNumber = (value: unknown, fallback = 0): number => {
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

const toNullableDate = (value: unknown): string | null => {
  if (!value || String(value).trim() === "") return null;
  return String(value).trim();
};

// ─────────────────────────────────────────────────────────────
// ASSET MASTER (hierarchy — mirrors stock master)
// ─────────────────────────────────────────────────────────────

const getAllAssetMaster = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_all_asset_master_scoped($1)`,
      [orgId],
    );
    const rows = result.rows;
    res.status(HttpStatusCodes.OK).json({ success: true, data: rows });
  } catch (error) {
    logger.error({ error }, "Error fetching asset master");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch asset master" });
  } finally {
    connection?.release();
  }
};

const addAssetMaster = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const { parent_id, type_name, description, status } = req.body;
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT public.fn_add_asset_master($1,$2,$3,$4) AS id`,
      [parent_id || null, type_name, description || null, status || "A"],
    );
    const newId = result.rows[0]?.id;
    const orgId = getActiveOrganizationId(req);
    if (newId && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('asset_master', $1::bigint, $2::bigint)",
        [newId, orgId],
      );
    }
    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: { id: newId },
      message: "Added successfully",
    });
  } catch (error) {
    logger.error({ error }, "Error adding asset master");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to add asset master" });
  } finally {
    connection?.release();
  }
};

const updateAssetMaster = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const { id, parent_id, type_name, description, status } = req.body;
    connection = await pool.connect();
    await connection.query(
      `SELECT public.fn_update_asset_master($1,$2,$3,$4,$5)`,
      [id, parent_id || null, type_name, description || null, status || "A"],
    );

    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Updated successfully" });
  } catch (error) {
    logger.error({ error }, "Error updating asset master");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to update asset master" });
  } finally {
    connection?.release();
  }
};

const deleteAssetMaster = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    await connection.query(`SELECT public.fn_delete_asset_master($1)`, [
      req.params.id,
    ]);
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Deleted successfully" });
  } catch (error) {
    logger.error({ error }, "Error deleting asset master");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to delete asset master" });
  } finally {
    connection?.release();
  }
};

const getAssetMasterValues = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const level = req.params.parentId || "category";
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_asset_master_values_by_level($1, $2)`,
      [level, orgId],
    );
    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
  } catch (error) {
    logger.error({ error }, "Error fetching asset master values");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch values" });
  } finally {
    connection?.release();
  }
};

// ─────────────────────────────────────────────────────────────
// ASSET ITEMS (quantity-tracked — mirrors stock items)
// ─────────────────────────────────────────────────────────────

const getAssetItems = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_asset_items($1::BIGINT)`,
      [orgId],
    );
    const rows = result.rows;
    res.status(HttpStatusCodes.OK).json({ success: true, data: rows });
  } catch (error) {
    logger.error({ error }, "Error fetching asset items");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch asset items" });
  } finally {
    connection?.release();
  }
};

const getAssetItemById = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT * FROM public.fn_get_asset_item_by_id($1)`,
      [Number(req.params.id)],
    );
    if (!result.rows.length) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Asset item not found" });
      return;
    }
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: result.rows[0] });
  } catch (error) {
    logger.error({ error }, "Error fetching asset item");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch asset item" });
  } finally {
    connection?.release();
  }
};

const addAssetItem = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const {
      name,
      category_id,
      unit,
      current_qty,
      location,
      status,
      condition,
      reason,
    } = req.body;
    if (!name?.trim() || !category_id) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Name and category are required" });
      return;
    }
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    // 9-param version: fn_add_asset_item(p_category_id, p_name, p_code, p_current_qty, p_location, p_condition, p_status, p_unit, p_organization_id)
    const result = await connection.query(
      `SELECT * FROM public.fn_add_asset_item($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        toNullableBigInt(category_id), // $1 p_category_id
        name.trim(),                   // $2 p_name
        null,                          // $3 p_code (auto generated)
        toNumber(current_qty),         // $4 p_current_qty
        location || null,              // $5 p_location
        condition || "Good",           // $6 p_condition
        status || "A",                 // $7 p_status
        unit || "Nos",                 // $8 p_unit
        orgId,                         // $9 p_organization_id
      ],
    );
    const newAsset = result.rows[0];
    // organization_id already set in fn_add_asset_item (on both asset_items and mirrored stock_items)

    // Only create asset_in + mirror stock_in if there's an actual opening qty > 0
    const openingQty = toNumber(current_qty);
    if (openingQty > 0) {
      await connection.query(
        `SELECT public.fn_add_asset_in($1, $2, 0, 'Purchase', 'System', NULL, CURRENT_DATE, 'Opening Balance', NULL, NULL, NULL)`,
        [newAsset.id, openingQty]
      );
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: newAsset,
      message: "Asset item created",
    });
  } catch (error) {
    logger.error({ error }, "Error adding asset item");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to add asset item" });
  } finally {
    connection?.release();
  }
};

const updateAssetItem = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const { id, code, name, category_id, unit, location, status, condition, payment_mode, invoice_file, reason } = req.body;
    if (!id || !name?.trim() || !category_id) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "ID, name and category are required",
      });
      return;
    }
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT * FROM public.fn_update_asset_item($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        Number(id),
        code || null,
        name.trim(),
        toNullableBigInt(category_id),
        unit || "Nos",
        location || null,
        status || "A",
        condition || "Good",
        payment_mode !== undefined ? payment_mode : null,
        invoice_file !== undefined ? invoice_file : null,
        reason?.trim() || null,
      ],
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0],
      message: "Asset item updated",
    });
  } catch (error) {
    logger.error({ error }, "Error updating asset item");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to update asset item" });
  } finally {
    connection?.release();
  }
};

const deleteAssetItem = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    await connection.query(`SELECT public.fn_hard_delete_asset_item($1)`, [
      Number(req.params.id),
    ]);
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Asset item deleted" });
  } catch (error) {
    logger.error({ error }, "Error deleting asset item");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to delete asset item" });
  } finally {
    connection?.release();
  }
};

// ─────────────────────────────────────────────────────────────
// ASSET IN / LEDGER
// ─────────────────────────────────────────────────────────────

const getAssetIn = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT f.*, ain.organization_id 
       FROM public.fn_get_asset_in() f
       LEFT JOIN public.asset_in ain ON ain.id = f.id`,
    );
    let rows = result.rows;
    const orgId = getActiveOrganizationId(req);
    if (orgId !== null) {
      rows = rows.filter(
        (r: any) => r.organization_id === null || Number(r.organization_id) === orgId,
      );
    }
    res.status(HttpStatusCodes.OK).json({ success: true, data: rows });
  } catch (error) {
    logger.error({ error }, "Error fetching asset in");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch asset receipts" });
  } finally {
    connection?.release();
  }
};

const addAssetIn = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const {
      item_id,
      qty,
      unit_cost,
      source,
      vendor_donor_name,
      invoice_no,
      received_date,
      remarks,
      donation_item_id,
      payment_mode,
      invoice_file,
    } = req.body;
    if (!item_id || toNumber(qty) <= 0) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Valid item and quantity are required",
      });
      return;
    }
    connection = await pool.connect();

    const srcRaw = String(source || "Self Entry")
      .trim()
      .toLowerCase();
    const sourceFormatted =
      srcRaw === "purchase"
        ? "Purchase"
        : srcRaw === "donation"
          ? "Donation"
          : "Self Entry";

    // Validate NGO funds if this is a Purchase or Self Entry with a cost
    if ((sourceFormatted === "Purchase" || sourceFormatted === "Self Entry") && toNumber(unit_cost) > 0) {
      const totalCost = toNumber(qty) * toNumber(unit_cost);
      const orgId = getActiveOrganizationId(req);
      
      const statsResult = await connection.query(
        `SELECT * FROM public.fn_get_ngo_funds_summary($1::bigint)`,
        [orgId],
      );
      const statsRow = statsResult.rows[0];
      const balance = Number(statsRow?.total_received_all_time || 0) - Number(statsRow?.total_spent_all_time || 0);
      
      if (totalCost > balance) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: `Insufficient NGO funds. Fund Balance is ₹${balance.toLocaleString("en-IN")}, but asset cost is ₹${totalCost.toLocaleString("en-IN")}.`,
        });
        return;
      }
    }

    const result = await connection.query(
      `SELECT * FROM public.fn_add_asset_in($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        Number(item_id),
        toNumber(qty),
        toNumber(unit_cost),
        sourceFormatted,
        vendor_donor_name || null,
        invoice_no || null,
        toNullableDate(received_date),
        remarks || null,
        null, // created_by
        donation_item_id ? Number(donation_item_id) : null,
        null, // resolved automatically in the stored procedure
        payment_mode || null,
        invoice_file || null,
      ],
    );

    const assetInRow = result.rows[0];
    const orgId = getActiveOrganizationId(req);
    if (assetInRow?.id && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('asset_in', $1::bigint, $2::bigint)",
        [assetInRow.id, orgId],
      );
    }

    // Auto-create fund expense transaction if purchased or self-entry with cost
    if ((sourceFormatted === "Purchase" || sourceFormatted === "Self Entry") && toNumber(unit_cost) > 0) {
      let itemName = `ID ${item_id}`;
      try {
        const itemRes = await connection.query('SELECT name FROM public.fn_get_asset_item_by_id($1)', [item_id]);
        if (itemRes.rows.length > 0) {
          itemName = itemRes.rows[0].name;
        }
      } catch (e) {
        // ignore
      }

      const totalAmount = toNumber(unit_cost) * toNumber(qty);
      const fundSource = sourceFormatted === "Purchase" ? "Asset Purchase" : "Asset Self Entry";
      const desc = `${sourceFormatted === "Purchase" ? "Purchased" : "Self Entry"} Asset: ${itemName}${vendor_donor_name ? ` from ${vendor_donor_name}` : ""}${remarks ? ` - ${remarks}` : ""}`;
      
      const fundTxnRes = await connection.query(
        `SELECT * FROM public.fn_add_ngo_fund_transaction($1::date, $2::varchar, $3::varchar, $4::varchar, $5::numeric, $6::varchar, $7::varchar, $8::bigint)`,
        [
          toNullableDate(received_date) || toLocalYYYYMMDD(new Date()),
          desc.substring(0, 500),
          fundSource,
          "Expense",
          totalAmount,
          invoice_no || null,
          payment_mode || null,
          orgId,
        ]
      );
      // org already assigned via $8 above; no need for fn_assign_organization here
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0],
      message: "Asset received successfully",
    });
  } catch (error) {
    logger.error({ error }, "Error adding asset in");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to record asset receipt" });
  } finally {
    connection?.release();
  }
};

const getAssetLedger = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const itemId = req.query.item_id ? Number(req.query.item_id) : null;
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT f.*, al.organization_id 
       FROM public.fn_get_asset_ledger($1) f
       LEFT JOIN public.asset_ledger al ON al.id = f.id`,
      [itemId],
    );
    let rows = result.rows;
    const orgId = getActiveOrganizationId(req);
    if (orgId !== null) {
      rows = rows.filter(
        (r: any) => r.organization_id === null || Number(r.organization_id) === orgId,
      );
    }
    res.status(HttpStatusCodes.OK).json({ success: true, data: rows });
  } catch (error) {
    logger.error({ error }, "Error fetching asset ledger");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch ledger" });
  } finally {
    connection?.release();
  }
};

const getAssetItemSummary = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_asset_item_summary($1::BIGINT)`,
      [orgId],
    );
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: result.rows[0] });
  } catch (error) {
    logger.error({ error }, "Error fetching asset item summary");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch summary" });
  } finally {
    connection?.release();
  }
};

// ─────────────────────────────────────────────────────────────
// ASSET OUT
// ─────────────────────────────────────────────────────────────

const getAssetOut = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const itemId = req.query.item_id ? Number(req.query.item_id) : null;
    const projectId = req.query.project_id
      ? String(req.query.project_id)
      : null;
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT f.*, aout.organization_id 
       FROM public.fn_get_asset_out($1, $2) f
       LEFT JOIN public.asset_out aout ON aout.id = f.id`,
      [itemId, projectId],
    );
    let rows = result.rows;
    const orgId = getActiveOrganizationId(req);
    if (orgId !== null) {
      rows = rows.filter(
        (r: any) => r.organization_id === null || Number(r.organization_id) === orgId,
      );
    }
    res.status(HttpStatusCodes.OK).json({ success: true, data: rows });
  } catch (error) {
    logger.error({ error }, "Error fetching asset out");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch asset out records" });
  } finally {
    connection?.release();
  }
};

const addAssetOut = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const {
      item_id,
      qty,
      issue_date,
      issued_to,
      purpose,
      project_id,
      project_name,
      source,
      approved_by,
      remarks,
      created_by,
    } = req.body;

    if (!item_id || toNumber(qty) <= 0) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Valid item and quantity are required",
      });
      return;
    }

    connection = await pool.connect();
    const result = await connection.query(
      `SELECT * FROM public.fn_asset_out($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        Number(item_id),
        toNumber(qty),
        toNullableDate(issue_date) || toLocalYYYYMMDD(new Date()),
        issued_to || null,
        purpose || null,
        project_id || null,
        project_name || null,
        source || "Manual",
        approved_by || null,
        remarks || null,
        toNullableBigInt(created_by),
      ],
    );

    const row = result.rows[0];
    if (!row?.success) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: row?.message || "Failed to issue asset",
      });
      return;
    }

    const orgId = getActiveOrganizationId(req);
    if (row.asset_out_id && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('asset_out', $1::bigint, $2::bigint)",
        [row.asset_out_id, orgId],
      );
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: { id: row.asset_out_id },
      message: row.message,
    });
  } catch (error) {
    logger.error({ error }, "Error adding asset out");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to issue asset" });
  } finally {
    connection?.release();
  }
};

// ─────────────────────────────────────────────────────────────
// CATEGORIES
// ─────────────────────────────────────────────────────────────

const getCategories = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_asset_categories($1::bigint)`,
      [orgId],
    );
    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
  } catch (error) {
    logger.error({ error }, "Error fetching asset categories");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch asset categories" });
  } finally {
    connection?.release();
  }
};

const saveCategory = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const payload = req.body as any;

    if (!payload.name?.trim()) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Category name is required" });
      return;
    }

    connection = await pool.connect();
    let resultId: number;
    if (payload.id) {
      // fn_update_asset_master(id, parent_id, type_name, description, status)
      // Preserve existing parent_id to avoid breaking hierarchy
      const existingRes = await connection.query(
        `SELECT parent_id FROM public.asset_master WHERE id = $1`,
        [toNullableBigInt(payload.id)],
      );
      const existingParentId = existingRes.rows[0]?.parent_id ?? null;
      await connection.query(
        `SELECT public.fn_update_asset_master($1, $2, $3, $4, $5)`,
        [
          toNullableBigInt(payload.id),
          existingParentId,
          payload.name.trim(),
          null,
          payload.status || "A",
        ],
      );
      resultId = Number(payload.id);
    } else {
      // fn_add_asset_master(parent_id, type_name, description, status)
      // To create a category, we need a root parent. Find or create root node.
      let rootId: number | null = null;
      const rootRes = await connection.query(
        `SELECT id FROM public.asset_master WHERE level = 'root' AND status = 'A' LIMIT 1`,
      );
      if (rootRes.rows.length > 0) {
        rootId = Number(rootRes.rows[0].id);
      } else {
        const newRoot = await connection.query(
          `SELECT public.fn_add_asset_master($1, $2, $3, $4) AS id`,
          [null, "Root", null, "A"],
        );
        rootId = Number(newRoot.rows[0]?.id);
      }
      const resVal = await connection.query(
        `SELECT public.fn_add_asset_master($1, $2, $3, $4) AS id`,
        [rootId, payload.name.trim(), null, payload.status || "A"],
      );
      resultId = Number(resVal.rows[0]?.id);
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: {
        id: resultId,
        name: payload.name.trim(),
        status: payload.status || "A",
      },
      message: payload.id
        ? "Category updated successfully"
        : "Category created successfully",
    });
  } catch (error) {
    logger.error({ error }, "Error saving asset category");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to save asset category" });
  } finally {
    connection?.release();
  }
};

const deleteCategory = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const categoryId = toNullableInt(req.params.id);
    if (!categoryId) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Valid category ID is required" });
      return;
    }

    connection = await pool.connect();
    await connection.query(`SELECT public.fn_delete_asset_master($1)`, [
      categoryId,
    ]);

    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Category marked inactive" });
  } catch (error) {
    logger.error({ error }, "Error deleting asset category");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to delete asset category" });
  } finally {
    connection?.release();
  }
};

const getAssetItemHistory = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const itemId = Number(req.params.id);
    if (!itemId || isNaN(itemId)) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Invalid asset item ID" });
      return;
    }
    connection = await pool.connect();

    // 1. Fetch item details
    const itemResult = await connection.query(
      `SELECT * FROM public.fn_get_asset_item_details($1)`,
      [itemId],
    );

    if (itemResult.rows.length === 0) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Asset item not found" });
      return;
    }

    const item = itemResult.rows[0];

    // 2. Fetch Donor & Donations history
    const donorHistoryResult = await connection.query(
      `SELECT * FROM public.fn_get_asset_item_donor_history($1)`,
      [itemId],
    );

    // 3. Fetch Projects Asset history
    const projectHistoryResult = await connection.query(
      `SELECT * FROM public.fn_get_asset_item_project_history($1)`,
      [itemId],
    );

    // 4. Fetch Ledger history
    const ledgerResult = await connection.query(
      `SELECT * FROM public.fn_get_asset_ledger($1)`,
      [itemId],
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: {
        item,
        donorHistory: donorHistoryResult.rows,
        projectHistory: projectHistoryResult.rows,
        ledger: ledgerResult.rows,
      },
    });
  } catch (error) {
    logger.error({ error }, "Error fetching asset item history");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message:
        "Failed to fetch asset item history: " + (error as Error).message,
    });
  } finally {
    connection?.release();
  }
};

const getAssetItemsPaginated = async (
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
    const orgId = getActiveOrganizationId(req);
    connection = await pool.connect();
    const countResult = await connection.query(
      `SELECT public.fn_get_asset_items_count($1::TEXT, $2::BIGINT, $3::BIGINT) AS total_count`,
      [search, categoryId, orgId],
    );
    const result = await connection.query(
      `SELECT * FROM public.fn_get_asset_items_paginated($1::INT, $2::INT, $3::TEXT, $4::BIGINT, $5::BIGINT)`,
      [limit, offset, search, categoryId, orgId],
    );
    const totalCount = Number(countResult.rows[0]?.total_count) || 0;
    const statsResult = await connection.query(
      `SELECT * FROM public.get_assets_stats($1::TEXT, 'All', 'All', $2::BIGINT)`,
      [search, orgId],
    );
    const statsRow = statsResult.rows[0] || {};
    const rows = result.rows;
    res
      .status(HttpStatusCodes.OK)
      .json({
        success: true,
        data: rows,
        total: totalCount,
        limit,
        stats: {
          totalItems: Number(statsRow.total_items) || 0,
          totalQty: Number(statsRow.total_qty) || 0,
          activeItems: Number(statsRow.active_items) || 0,
          inactiveItems: Number(statsRow.inactive_items) || 0,
        },
      });
  } catch (error) {
    logger.error({ error }, "Error fetching asset items paginated");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch asset items",
      error: (error as any).message,
    });
  } finally {
    connection?.release();
  }
};

const getAssetInPaginated = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const limit = LIST_PAGE_SIZE;
    const offset = getPaginationOffset(req.query);
    const search = (req.query.search as string) || null;
    connection = await pool.connect();
    const countResult = await connection.query(
      `SELECT public.fn_get_asset_in_count($1) AS total_count`,
      [search],
    );
    const result = await connection.query(
      `SELECT f.*, ain.organization_id 
       FROM public.fn_get_asset_in_paginated($1, $2, $3) f
       LEFT JOIN public.asset_in ain ON ain.id = f.id`,
      [limit, offset, search],
    );
    const totalCount = Number(countResult.rows[0]?.total_count) || 0;
    let rows = result.rows;
    const orgId = getActiveOrganizationId(req);
    if (orgId !== null) {
      rows = rows.filter(
        (r: any) => r.organization_id === null || Number(r.organization_id) === orgId,
      );
    }
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: rows, total: totalCount, limit });
  } catch (error) {
    logger.error({ error }, "Error fetching asset-in paginated");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch asset receipts" });
  } finally {
    connection?.release();
  }
};

export default {
  // asset master
  getAllAssetMaster,
  addAssetMaster,
  updateAssetMaster,
  deleteAssetMaster,
  getAssetMasterValues,
  // asset items
  getAssetItems,
  getAssetItemById,
  getAssetItemHistory,
  addAssetItem,
  updateAssetItem,
  deleteAssetItem,
  getAssetItemSummary,
  // asset in / ledger
  getAssetIn,
  addAssetIn,
  getAssetLedger,
  // asset out
  getAssetOut,
  addAssetOut,
  // categories
  getCategories,
  saveCategory,
  deleteCategory,
  // paginated
  getAssetItemsPaginated,
  getAssetInPaginated,
};
