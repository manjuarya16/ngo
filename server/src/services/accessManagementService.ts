import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import type {
  ModuleAccessInterface,
  SaveRoleAccessInterface,
} from "@src/interfaces/accessManagementInterface";

const logger = pino();

const getRequestUser = (req: Request): any => (req as any).user || {};

const getActorId = (req: Request, fallback?: number) => {
  const actorId = Number(fallback ?? getRequestUser(req).id);
  return Number.isNaN(actorId) ? null : actorId;
};

const isAdminUser = async (connection: PoolClient, req: Request) => {
  const user = getRequestUser(req);

  // 1. Root Super Admin or explicit super admin flag
  if (user.is_super_admin === true || user.is_super_admin === "true") {
    return true;
  }

  // 2. Explicit ID = 0 or Role ID = 1 (System / Super Admin)
  if (Number(user.id) === 0 || Number(user.role_id) === 1) {
    return true;
  }

  // 3. Super Admin panel users without an organization_id
  if (!user.organization_id) {
    if (user.role_name && String(user.role_name).toLowerCase().includes("admin")) {
      return true;
    }
    if (user.role_id) {
      const result = await connection.query(
        "SELECT * FROM public.get_role_by_id($1)",
        [Number(user.role_id)],
      );
      const role = result.rows[0];
      if (String(role?.name || "").toLowerCase().includes("admin")) {
        return true;
      }
    }
    return false;
  }

  // 4. Tenant Admin
  const roleId = Number(user.role_id);
  if (!roleId) return false;

  const result = await connection.query(
    "SELECT * FROM public.get_role_by_id($1)",
    [roleId],
  );
  const role = result.rows[0];

  return String(role?.name || "")
    .toLowerCase()
    .includes("admin");
};

const rejectIfNotAdmin = async (
  connection: PoolClient,
  req: Request,
  res: Response,
): Promise<boolean> => {
  try {
    const isAdmin = await isAdminUser(connection, req);

    if (isAdmin) {
      return false;
    }

    res.status(HttpStatusCodes.FORBIDDEN).json({
      success: false,
      message: "Only admin role can manage access",
    });

    return true;
  } catch (error) {
    logger.error({ error }, "Error validating admin access");

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Internal server error",
    });

    return true;
  }
};

const getRoleAccess = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const roleId = Number(req.params.roleId);
    if (!roleId) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid role id",
      });
      return;
    }

    const result = await connection.query(
      "SELECT * FROM public.get_access_by_role($1)",
      [roleId],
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

const saveRoleAccess = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    if (await rejectIfNotAdmin(connection, req, res)) return;

    const orgId = getActiveOrganizationId(req);
    const { role_id, access, updated_by }: SaveRoleAccessInterface = req.body;
    const roleId = Number(role_id);

    if (!roleId || !Array.isArray(access)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Role id and access list are required",
      });
      return;
    }

    const normalizedAccess = access.map((item: ModuleAccessInterface) => ({
      module_key: item.module_key,
      module_name: item.module_name,
      can_view: !!item.can_view,
      can_add: !!item.can_add,
      can_update: !!item.can_update,
      can_delete: !!item.can_delete,
    }));

    const result = await connection.query(
      "SELECT * FROM public.save_role_access($1, $2::jsonb, $3, $4::bigint)",
      [roleId, JSON.stringify(normalizedAccess), getActorId(req, updated_by), orgId],
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Access updated successfully",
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

const deleteRoleAccess = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    if (await rejectIfNotAdmin(connection, req, res)) return;

    const roleId = Number(req.params.roleId);
    const moduleKey = String(req.params.moduleKey || "");

    if (!roleId || !moduleKey) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Role id and module key are required",
      });
      return;
    }

    await connection.query(
      "SELECT public.delete_role_module_access($1,$2,$3)",
      [roleId, moduleKey, getActorId(req)],
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Access removed successfully",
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
  getRoleAccess,
  saveRoleAccess,
  deleteRoleAccess,
};
