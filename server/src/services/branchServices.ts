import pino from "pino";
import { randomUUID } from "crypto";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import type { BranchInterface } from "@src/interfaces/branchInterface";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";

const logger = pino();

const getBranchDetails = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const query = "SELECT * FROM public.get_all_branches()";
    const result = await connection.query(query);
    // Only exclude branches with status explicitly set to false
    const branches: BranchInterface[] = result.rows.filter(
      (b: any) => b.status !== false,
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: branches,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        {
          error: error.message,
          stack: error.stack,
        },
        "Error fetching branches",
      );
    } else {
      logger.error({ error }, "Unknown error fetching branches");
    }

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch branches",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const addBranch = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();

    const {
      branches_id: provided_branches_id,
      name,
      city,
      state,
      pincode,
      phone,
      created_by,
      status,
      is_main,
    }: Partial<BranchInterface> = req.body;

    // Require at minimum a name. If branches_id is not provided, auto-generate one.
    if (!name) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "name is required",
      });
      return;
    }

    // If provided, validate it's a UUID; otherwise generate a UUID
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    let branches_id: string;
    if (provided_branches_id) {
      if (!uuidRegex.test(String(provided_branches_id))) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "branches_id must be a valid UUID",
        });
        return;
      }
      branches_id = String(provided_branches_id);
    } else {
      branches_id = randomUUID();
    }

    // If creating as main branch, unset all other branches first via DB function
    if (is_main == true) {
      await connection.query("SELECT public.unset_all_main_branches()");
    }

    const query = "SELECT * FROM public.add_branch($1,$2,$3,$4,$5,$6,$7,$8,$9)";
    const result = await connection.query(query, [
      branches_id,
      name,
      city,
      state,
      pincode,
      phone,
      created_by,
      status,
      is_main,
    ]);
    res.status(HttpStatusCodes.CREATED).json({
      success: true,
      message: "Branch added successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    if (error instanceof Error) {
      logger.error(
        {
          error: error.message,
          stack: error.stack,
        },
        "Error adding branch",
      );
    } else {
      logger.error({ error }, "Unknown error adding branch");
    }

    // Surface DB error details for easier diagnosis (do not enable in production)
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message || "Failed to add branch",
      detail: error.detail,
      code: error.code,
    });
  } finally {
    if (connection) connection.release();
  }
};

const updateBranch = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();

    const {
      id,
      name,
      city,
      state,
      pincode,
      phone,
      updated_by,
      status,
      is_main,
    }: BranchInterface = req.body;

    if (!id) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Branch ID is required",
      });
      return;
    }

    // First remove is_main from all branches, then update the current branch
    if (is_main == true) {
      await connection.query("SELECT public.unset_all_main_branches()");
    }

    const query =
      "SELECT * FROM public.update_branch($1,$2,$3,$4,$5,$6,$7,$8,$9)";

    const result = await connection.query(query, [
      id,
      name,
      city,
      state,
      pincode,
      phone,
      updated_by,
      status,
      is_main,
    ]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Branch updated successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    if (connection) connection.release();
  }
};

const deleteBranch = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const id = Number(req.params.id);
    const { deleted_by } = req.body;

    if (isNaN(id)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid Branch ID",
      });
      return;
    }

    const query = "SELECT public.delete_branch($1,$2)";

    const result = await connection.query(query, [id, deleted_by || 1]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Branch deleted successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    if (connection) connection.release();
  }
};

const getBranchById = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const { id } = req.params;

    const query = "SELECT * FROM public.get_branch_by_id($1)";

    const result = await connection.query(query, [id]);

    if (result.rows.length === 0) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Branch not found",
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
        "Error fetching branch by id",
      );
    } else {
      logger.error({ error }, "Unknown error fetching branch by id");
    }

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch branch",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

export default {
  getBranchDetails,
  getBranchById,
  addBranch,
  updateBranch,
  deleteBranch,
};
