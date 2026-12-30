import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import type { RoleInterface } from "@src/interfaces/roleInterface";

const logger = pino();

const getRoles = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const result = await connection.query(
      "SELECT * FROM public.get_all_roles()",
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows,
    });
  } catch (error: any) {
    logger.error(error);

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

const getRoleById = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const result = await connection.query(
      "SELECT * FROM public.get_role_by_id($1)",
      [Number(req.params.id)],
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error(error);

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

const addRole = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const {
      role_id,
      organization_id,
      branch_id,
      name,
      description,
      permissions,
      parent_role_id,
      branch_type,
      created_by,
    }: RoleInterface = req.body;

    const query =
      "SELECT * FROM public.create_role($1,$2,$3,$4,$5,$6,$7,$8,$9)";

    const result = await connection.query(query, [
      role_id,
      organization_id,
      branch_id,
      name,
      description,
      permissions,
      parent_role_id,
      branch_type,
      created_by,
    ]);

    res.status(HttpStatusCodes.CREATED).json({
      success: true,
      message: "Role added successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error(error);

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

const updateRole = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const {
      id,
      name,
      description,
      permissions,
      parent_role_id,
      branch_type,
      status,
      updated_by,
    }: RoleInterface = req.body;

    const result = await connection.query(
      "SELECT public.update_role($1,$2,$3,$4,$5,$6,$7,$8)",
      [
        id,
        name,
        description,
        JSON.stringify(permissions),
        parent_role_id,
        branch_type,
        status,
        updated_by,
      ],
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Role updated successfully",
    });
  } catch (error: any) {
    logger.error(error);

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

const deleteRole = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const id = Number(req.params.id || req.body.id);
    const deleted_by = Number(
      req.body.deleted_by || (req as any).user?.id || 1,
    );

    // Prevent deleting a role that is still assigned to users
    try {
      const usageRes = await connection.query(
        "SELECT COUNT(1) AS cnt FROM users WHERE role_id::text = $1::text",
        [id],
      );
      const usedCount = Number(usageRes.rows?.[0]?.cnt || 0);
      if (usedCount > 0) {
        res.status(HttpStatusCodes.CONFLICT).json({
          success: false,
          message: `Role is assigned to ${usedCount} user(s) and cannot be deleted`,
        });
        return;
      }
    } catch (e) {
      // If the check fails for any reason, log and continue to attempt delete
      logger.warn(`Failed to check role usage before delete: ${e}`);
    }

    await connection.query("SELECT public.delete_role($1,$2)", [
      id,
      deleted_by,
    ]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Role deleted successfully",
    });
  } catch (error: any) {
    logger.error(error);

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

export default {
  getRoles,
  getRoleById,
  addRole,
  updateRole,
  deleteRole,
};
