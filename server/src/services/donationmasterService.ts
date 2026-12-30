import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import type {
  DonationTypeDetails,
  AddCategoryTypeBody,
} from "@src/interfaces/donationmasterInterface";

import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";

const logger = pino();

const normalizeRow = (row: Record<string, unknown>) => {
  if (!row) return row;
  return { ...row, type_name: row.donation_name };
};

const getDonationTypeDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_all_donation_master($1)`,
      [orgId],
    );
    const rows = result.rows;
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: rows.map(normalizeRow) });
  } catch (error: unknown) {
    logger.error({ error }, "Error fetching donation types");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch donation types" });
  } finally {
    connection?.release();
  }
};

const addDonationType = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const { parent_id, donation_name, type_name, description, status } =
      req.body;
    const nameToInsert = donation_name || type_name;
    const insertResult = await connection.query(
      "SELECT public.add_donation_master($1, $2, $3, $4) AS id",
      [
        parent_id,
        nameToInsert,
        description,
        (status || "A").toString().toUpperCase(),
      ],
    );
    const orgId = getActiveOrganizationId(req);
    const newId = insertResult.rows[0]?.id || insertResult.rows[0]?.add_donation_master;
    if (newId && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('donation_master', $1::bigint, $2::bigint)",
        [newId, orgId],
      );
    }
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Donation type added successfully" });
  } catch (error: unknown) {
    logger.error({ error }, "Error adding donation type");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to add donation type" });
  } finally {
    connection?.release();
  }
};

const addCategoryType = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    await connection.query("BEGIN");

    const {
      category_id,
      category_name,
      category_description,
      donation_name,
      type_name,
      type_names,
      description,
      status,
    } = req.body as AddCategoryTypeBody;

    const orgId = getActiveOrganizationId(req);
    const normalizedStatus = (status || "A").toString().toUpperCase();
    let parentId = category_id ? Number(category_id) : null;

    const insertDonationMaster = async (
      parentIdValue: number | null,
      donationName: string,
      descriptionValue: string,
      statusValue: string,
    ): Promise<number | null> => {
      const insertResult = await connection!.query(
        "SELECT public.add_donation_master($1, $2, $3, $4) AS id",
        [parentIdValue, donationName, descriptionValue, statusValue],
      );
      const newId = insertResult.rows[0]?.id || insertResult.rows[0]?.add_donation_master;
      if (newId && orgId !== null) {
        await connection!.query(
          "SELECT public.fn_assign_organization('donation_master', $1::bigint, $2::bigint)",
          [newId, orgId],
        );
      }
      return newId as number | null;
    };

    if (!parentId) {
      if (!category_name?.trim())
        throw new Error("Category name is required for new category creation");
      parentId = await insertDonationMaster(
        null,
        category_name.trim(),
        category_description || "",
        normalizedStatus,
      );
    }

    const createdTypes: Record<string, unknown>[] = [];
    const nameList = (type_names || []).filter((name) => name?.trim());
    const singleName = donation_name || type_name;

    const namesToInsert = nameList.length
      ? nameList
      : singleName?.trim()
        ? [singleName.trim()]
        : [];

    for (const name of namesToInsert) {
      const newTypeId = await insertDonationMaster(
        parentId,
        name.trim(),
        description || "",
        normalizedStatus,
      );
      createdTypes.push({
        id: newTypeId,
        parent_id: parentId,
        donation_name: name.trim(),
        type_name: name.trim(),
        description: description || "",
        status: normalizedStatus,
      });
    }

    await connection.query("COMMIT");
    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: createdTypes,
      message: "Donation category and type(s) created successfully",
    });
  } catch (error: unknown) {
    if (connection) await connection.query("ROLLBACK");
    logger.error({ error }, "Error adding donation category and type");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to add donation category and type",
    });
  } finally {
    connection?.release();
  }
};

const updateDonationType = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const { id, parent_id, donation_name, type_name, description, status } =
      req.body;
    if (Number(id) === 18 || Number(id) === 19 || Number(id) === 20) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Core donation categories (Donation Category, Monetory, In-Kind) cannot be modified.",
      });
      return;
    }
    const nameToUpdate = donation_name || type_name;
    await connection.query(
      "SELECT public.update_donation_master($1, $2, $3, $4, $5)",
      [
        id,
        parent_id,
        nameToUpdate,
        description,
        (status || "A").toString().toUpperCase(),
      ],
    );
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Donation type updated successfully" });
  } catch (error: any) {
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    connection?.release();
  }
};

const deleteDonationType = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const { id } = req.params;
    if (Number(id) === 18 || Number(id) === 19 || Number(id) === 20) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Core donation categories (Donation Category, Monetory, In-Kind) cannot be deleted.",
      });
      return;
    }
    await connection.query("SELECT public.delete_donation_master($1)", [id]);
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Donation type deleted successfully" });
  } catch (error: unknown) {
    logger.error({ error }, "Error deleting donation type");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to delete donation type" });
  } finally {
    connection?.release();
  }
};

const getDonationTypeById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const { id } = req.params;
    const result = await connection.query(
      "SELECT * FROM public.get_donation_master_by_id($1)",
      [id],
    );
    if (result.rows.length === 0) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Donation type not found" });
      return;
    }
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: normalizeRow(result.rows[0]) });
  } catch (error: unknown) {
    logger.error({ error }, "Error fetching donation type by id");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch donation type" });
  } finally {
    connection?.release();
  }
};

const getValuesByParentId = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const { parentId } = req.params;
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_donation_master_values_by_parent($1, $2)`,
      [parentId === "null" ? null : parentId, orgId],
    );
    const rows = result.rows;
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: rows.map(normalizeRow) });
  } catch (error: unknown) {
    logger.error({ error }, "Error fetching donation values by parent id");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch donation values" });
  } finally {
    connection?.release();
  }
};

const getCategories = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_donation_master_categories($1)`,
      [orgId],
    );
    const rows = result.rows;
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: rows.map(normalizeRow) });
  } catch (error: unknown) {
    logger.error({ error }, "Error fetching donation categories");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch donation categories" });
  } finally {
    connection?.release();
  }
};

export default {
  getDonationTypeDetails,
  getDonationTypeById,
  addDonationType,
  addCategoryType,
  updateDonationType,
  deleteDonationType,
  getCategories,
  getValuesByParentId,
};
