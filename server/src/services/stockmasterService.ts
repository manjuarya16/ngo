import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";

import type {
  StockTypeDetails,
  AddStockCategoryTypeBody,
} from "@src/interfaces/stockmasterInterface";

import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";

const logger = pino();

const getStockMasterDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    const result = await connection.query(
      `SELECT * FROM public.fn_get_all_stock_master($1)`,
      [orgId],
    );
    const stockTypes: StockTypeDetails[] = result.rows;

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: stockTypes,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        {
          error: error.message,
          stack: error.stack,
        },
        "Error fetching stock master types",
      );
    } else {
      logger.error({ error }, "Unknown error fetching stock master types");
    }

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch stock master types",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const addStockMasterType = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const { parent_id, type_name, description, status, unit, location, opening_quantity, consumable_type, expiry_date }: any =
      req.body;
    const orgId = getActiveOrganizationId(req);
    const query = "SELECT public.fn_add_stock_master($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) AS id";

    const result = await connection.query(query, [
      parent_id,
      type_name,
      description,
      (status || "A").toString().toUpperCase(),
      unit ?? null,
      location ?? null,
      opening_quantity !== undefined && opening_quantity !== "" ? Number(opening_quantity) : null,
      consumable_type ?? null,
      expiry_date ?? null,
      orgId,
    ]);

    const newId = result.rows[0]?.id ?? null;

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Stock master type added successfully",
      data: { id: newId },
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        {
          error: error.message,
          stack: error.stack,
        },
        "Error adding stock master type",
      );
    } else {
      logger.error({ error }, "Unknown error adding stock master type");
    }

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to add stock master type",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const addCategoryType = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    await connection.query("BEGIN");

    const {
      mode,
      category_id,
      category_name,
      category_description,
      type_name,
      type_names,
      code,
      sort_order,
      description,
      status,
    } = req.body as AddStockCategoryTypeBody;

    const normalizedStatus = (status || "A").toString().toUpperCase();
    let parentId = category_id ? Number(category_id) : null;
    const typeNames = Array.isArray(type_names)
      ? type_names.filter((name) => String(name || "").trim().length > 0)
      : [];

    if (!parentId && !category_name?.trim()) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Category name is required when creating a new category",
      });
      return;
    }

    if (!typeNames.length && !type_name?.trim()) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "At least one Type / Item Name is required",
      });
      return;
    }

    const orgId = getActiveOrganizationId(req);

    const createStockMaster = async (
      parentId: number | null,
      typeName: string,
      descriptionValue: string,
      statusValue: string,
    ) => {
      const insertQuery =
        "SELECT public.fn_add_stock_master($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) AS id";
      const insertResult = await connection!.query(insertQuery, [
        parentId,
        typeName,
        descriptionValue,
        statusValue,
        null,
        null,
        null,
        null,
        null,
        orgId,
      ]);
      const newId = insertResult.rows[0]?.id as number | null;
      return newId;
    };

    if (!parentId) {
      if (!category_name?.trim()) {
        throw new Error("Category name is required for new category creation");
      }

      parentId = await createStockMaster(
        null,
        category_name.trim(),
        category_description || "",
        normalizedStatus,
      );
    }

    const createdTypes: any[] = [];
    const normalizedTypeNames = typeNames.length
      ? typeNames
      : type_name?.trim()
        ? [type_name.trim()]
        : [];

    if (normalizedTypeNames.length) {
      for (const name of normalizedTypeNames) {
        const typeId = await createStockMaster(
          parentId,
          name.trim(),
          description || "",
          normalizedStatus,
        );
        createdTypes.push({
          id: typeId,
          parent_id: parentId,
          type_name: name.trim(),
          description: description || "",
          status: normalizedStatus,
        });
      }
    } else if (type_name?.trim()) {
      const typeId = await createStockMaster(
        parentId,
        type_name.trim(),
        description || "",
        normalizedStatus,
      );
      createdTypes.push({
        id: typeId,
        parent_id: parentId,
        type_name: type_name.trim(),
        description: description || "",
        status: normalizedStatus,
      });
    }

    await connection.query("COMMIT");

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: createdTypes,
      message: "Stock category and type(s) created successfully",
    });
  } catch (error: unknown) {
    if (connection) {
      await connection.query("ROLLBACK");
    }
    if (error instanceof Error) {
      logger.error(
        {
          error: error.message,
          stack: error.stack,
        },
        "Error adding stock category and type",
      );
      res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: error.message || "Failed to add stock category and type",
      });
    } else {
      logger.error({ error }, "Unknown error adding stock category and type");
      res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to add stock category and type",
      });
    }
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const updateStockMasterType = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const { id, parent_id, type_name, description, status, unit, location, opening_quantity, consumable_type, expiry_date }: any =
      req.body;
    const orgId = getActiveOrganizationId(req);

    const query = "SELECT public.fn_update_stock_master($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)";

    await connection.query(query, [
      id,
      parent_id,
      type_name,
      description,
      (status || "A").toString().toUpperCase(),
      unit ?? null,
      location ?? null,
      opening_quantity !== undefined && opening_quantity !== "" ? Number(opening_quantity) : null,
      consumable_type ?? null,
      expiry_date ?? null,
      orgId,
    ]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Stock master type updated successfully",
    });
  } catch (error: any) {
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const deleteStockMasterType = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const { id } = req.params;
    const query = "SELECT public.fn_delete_stock_master($1)";
    await connection.query(query, [id]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Stock master type deleted successfully",
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        {
          error: error.message,
          stack: error.stack,
        },
        "Error deleting stock master type",
      );
    } else {
      logger.error({ error }, "Unknown error deleting stock master type");
    }

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to delete stock master type",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getStockMasterById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const { id } = req.params;

    const query = "SELECT * FROM public.fn_get_stock_master_by_id($1)";

    const result = await connection.query(query, [id]);

    if (result.rows.length === 0) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Stock master type not found",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        {
          error: error.message,
          stack: error.stack,
        },
        "Error fetching stock master type by id",
      );
    } else {
      logger.error({ error }, "Unknown error fetching stock master type by id");
    }

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch stock master type",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getStockMasterValuesByParentId = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const connection = await pool.connect();

  try {
    const { parentId } = req.params;
    const orgId = getActiveOrganizationId(req);

    const result = await connection.query(
      `SELECT * FROM public.fn_get_stock_master_values_by_parent($1, $2)`,
      [parentId === "null" ? null : parentId, orgId],
    );
    const data = result.rows;

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        {
          error: error.message,
          stack: error.stack,
        },
        "Error fetching stock master values by parent id",
      );
    } else {
      logger.error({ error }, "Unknown error fetching stock master values");
    }

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch stock master values",
    });
  } finally {
    connection.release();
  }
};

const getStockMasterCategories = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const connection = await pool.connect();

  try {
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_all_stock_master($1) WHERE parent_id IS NULL OR parent_id = 0`,
      [orgId],
    );
    const data = result.rows;

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        {
          error: error.message,
          stack: error.stack,
        },
        "Error fetching stock master categories",
      );
    } else {
      logger.error({ error }, "Unknown error fetching stock master categories");
    }

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch stock master categories",
    });
  } finally {
    connection.release();
  }
};

export default {
  getStockMasterDetails,
  getStockMasterById,
  addStockMasterType,
  addCategoryType,
  updateStockMasterType,
  deleteStockMasterType,
  getStockMasterCategories,
  getStockMasterValuesByParentId,
};
