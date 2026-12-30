import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import { getActiveOrganizationId } from "../common/util/tenantHelper";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import type { RoleInterface } from "@src/interfaces/roleInterface";

const logger = pino();

const getRoles = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    let orgId = getActiveOrganizationId(req);

    // If listing roles for the Super Admin dashboard, we must fetch global roles
    if (req.query.superadmin === 'true') {
      orgId = null;
    }

    const result = await connection.query(
      "SELECT * FROM public.get_all_roles($1::bigint)",
      [orgId],
    );

    let rows = result.rows || [];

    if (req.query.superadmin === 'true') {
      rows = rows.filter((r: any) => (r.organization_id === null || r.organization_id === undefined) && r.branch_type === 'superadmin');
    } else {
      if (orgId !== null && orgId !== undefined) {
        rows = rows.filter((r: any) => Number(r.organization_id) === Number(orgId) && r.branch_type !== 'superadmin');
      } else {
        rows = rows.filter((r: any) => r.organization_id !== null && r.organization_id !== undefined && r.branch_type !== 'superadmin');
      }
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: rows,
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

    let orgId = getActiveOrganizationId(req);
    if (orgId === null && (req as any).user?.id) {
      const orgLookup = await connection.query(
        "SELECT public.fn_get_user_organization_id($1::bigint) AS organization_id",
        [(req as any).user.id],
      );
      if (orgLookup.rows[0]?.organization_id !== null && orgLookup.rows[0]?.organization_id !== undefined) {
        orgId = Number(orgLookup.rows[0].organization_id);
      }
    }

    // Force organization_id to null for superadmin roles so they show up globally
    if (branch_type === 'superadmin') {
      orgId = null;
    }

    const query =
      "SELECT public.create_role($1,$2,$3,$4,$5,$6,$7,$8,$9) AS id";

    const result = await connection.query(query, [
      role_id || null,
      orgId,
      branch_id || null,
      name,
      description || null,
      permissions || null,
      parent_role_id || null,
      branch_type || null,
      created_by || (req as any).user?.id || 1,
    ]);

    const newId = result.rows[0]?.id;
    const roleRecord = await connection.query(
      "SELECT * FROM public.get_role_by_id($1::bigint)",
      [newId],
    );

    res.status(HttpStatusCodes.CREATED).json({
      success: true,
      message: "Role added successfully",
      data: roleRecord.rows[0] || { id: newId },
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

    // Fetch existing role first to merge fields
    const roleRecord = await connection.query(
      "SELECT * FROM public.get_role_by_id($1)",
      [id],
    );

    if (roleRecord.rowCount === 0) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Role not found",
      });
      return;
    }

    const existingRole = roleRecord.rows[0];

    const result = await connection.query(
      "SELECT public.update_role($1,$2,$3,$4,$5,$6,$7,$8)",
      [
        id,
        name !== undefined ? name : existingRole.name,
        description !== undefined ? description : existingRole.description,
        permissions !== undefined ? JSON.stringify(permissions) : JSON.stringify(existingRole.permissions),
        parent_role_id !== undefined ? parent_role_id : existingRole.parent_role_id,
        branch_type !== undefined ? branch_type : existingRole.branch_type,
        status !== undefined ? status : existingRole.status,
        updated_by !== undefined ? updated_by : existingRole.updated_by,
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
        "SELECT public.fn_check_role_usage($1::bigint) AS cnt",
        [Number(id)],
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
