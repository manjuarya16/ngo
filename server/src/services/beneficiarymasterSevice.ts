import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";

import type {
  BeneficiaryTypeDetails,
  AddCategoryTypeBody,
} from "@src/interfaces/beneficiarymasterInterface";

import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";

const logger = pino();

const getBeneficiaryTypeDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    const result = await connection.query(
      `SELECT * FROM public.fn_get_all_beneficiary_master($1)`,
      [orgId],
    );
    const beneficiaryTypes: BeneficiaryTypeDetails[] = result.rows;

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: beneficiaryTypes,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        {
          error: error.message,
          stack: error.stack,
        },
        "Error fetching beneficiary types",
      );
    } else {
      logger.error({ error }, "Unknown error fetching beneficiary types");
    }

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch beneficiary types",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const addBeneficiaryType = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const {
      parent_id,
      type_name,
      description,
      status,
    }: BeneficiaryTypeDetails = req.body;
    const query = "SELECT public.add_beneficiary_master($1,$2,$3,$4) AS id";

    const insertResult = await connection.query(query, [
      parent_id,
      type_name,
      description,
      (status || "A").toString().toUpperCase(),
    ]);

    const orgId = getActiveOrganizationId(req);
    const newId = insertResult.rows[0]?.id || insertResult.rows[0]?.add_beneficiary_master;
    if (newId && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('beneficiary_master', $1::bigint, $2::bigint)",
        [newId, orgId],
      );
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Beneficiary type added successfully",
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        {
          error: error.message,
          stack: error.stack,
        },
        "Error adding beneficiary type",
      );
    } else {
      logger.error({ error }, "Unknown error adding beneficiary type");
    }

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to add beneficiary type",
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
    } = req.body as AddCategoryTypeBody;

    const orgId = getActiveOrganizationId(req);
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

    const createBeneficiaryMaster = async (
      parentId: number | null,
      typeName: string,
      descriptionValue: string,
      statusValue: string,
    ) => {
      const insertQuery =
        "SELECT public.add_beneficiary_master($1,$2,$3,$4) AS id";
      const insertResult = await connection!.query(insertQuery, [
        parentId,
        typeName,
        descriptionValue,
        statusValue,
      ]);
      const newId = insertResult.rows[0]?.id || insertResult.rows[0]?.add_beneficiary_master;
      if (newId && orgId !== null) {
        await connection!.query(
          "SELECT public.fn_assign_organization('beneficiary_master', $1::bigint, $2::bigint)",
          [newId, orgId],
        );
      }
      return newId as number | null;
    };

    if (!parentId) {
      if (!category_name?.trim()) {
        throw new Error("Category name is required for new category creation");
      }

      parentId = await createBeneficiaryMaster(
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
        const typeId = await createBeneficiaryMaster(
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
      const typeId = await createBeneficiaryMaster(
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
      message: "Beneficiary category and type(s) created successfully",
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
        "Error adding beneficiary category and type",
      );
      res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: error.message || "Failed to add beneficiary category and type",
      });
    } else {
      logger.error(
        { error },
        "Unknown error adding beneficiary category and type",
      );
      res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to add beneficiary category and type",
      });
    }
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const updateBeneficiaryType = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const {
      id,
      parent_id,
      type_name,
      description,
      status,
    }: BeneficiaryTypeDetails = req.body;

    const query = "SELECT public.update_beneficiary_master($1,$2,$3,$4,$5)";

    await connection.query(query, [
      id,
      parent_id,
      type_name,
      description,
      (status || "A").toString().toUpperCase(),
    ]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Beneficiary type updated successfully",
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

const deleteBeneficiaryType = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const { id } = req.params;
    const query = "SELECT public.delete_beneficiary_master($1)";
    await connection.query(query, [id]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Beneficiary type deleted successfully",
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        {
          error: error.message,
          stack: error.stack,
        },
        "Error deleting beneficiary type",
      );
    } else {
      logger.error({ error }, "Unknown error deleting beneficiary type");
    }

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to delete beneficiary type",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getBeneficiaryTypeById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const { id } = req.params;

    const query = "SELECT * FROM public.get_beneficiary_master_by_id($1)";

    const result = await connection.query(query, [id]);

    if (result.rows.length === 0) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Beneficiary type not found",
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
        "Error fetching beneficiary type by id",
      );
    } else {
      logger.error({ error }, "Unknown error fetching beneficiary type by id");
    }

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch beneficiary type",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getValuesByParentId = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const connection = await pool.connect();

  try {
    const { parentId } = req.params;
    const orgId = getActiveOrganizationId(req);

    const result = await connection.query(
      `SELECT * FROM public.fn_get_beneficiary_master_values($1, $2)`,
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
        "Error fetching beneficiary values by parent id",
      );
    } else {
      logger.error({ error }, "Unknown error fetching beneficiary values");
    }

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch beneficiary values",
    });
  } finally {
    connection.release();
  }
};

const getCategories = async (req: Request, res: Response): Promise<void> => {
  const connection = await pool.connect();

  try {
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_beneficiary_master_categories($1)`,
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
        "Error fetching beneficiary categories",
      );
    } else {
      logger.error({ error }, "Unknown error fetching beneficiary categories");
    }

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch beneficiary categories",
    });
  } finally {
    connection.release();
  }
};

export default {
  getBeneficiaryTypeDetails,
  getBeneficiaryTypeById,
  addBeneficiaryType,
  addCategoryType,
  updateBeneficiaryType,
  deleteBeneficiaryType,
  getCategories,
  getValuesByParentId,
};
