import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import type { DepartmentInterface } from "@src/interfaces/departmentInterface";
import { getActiveOrganizationId } from "../common/util/tenantHelper";

const logger = pino();

const mapDbToClient = (r: any) => ({
  id: r.id,
  name: r.department_name ?? r.name ?? r.department_id,
  status: r.status,
  department_id: r.department_id,
  organization_id: r.organization_id ? Number(r.organization_id) : undefined,
});

const getDepartments = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const orgId = getActiveOrganizationId(req);
    const result: any = await connection.query(
      "SELECT * FROM public.get_all_departments($1::bigint)",
      [orgId],
    );

    const rows = result.rows || [];
    const data = rows.map(mapDbToClient);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data,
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

const getDepartmentById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const result: any = await connection.query(
      "SELECT * FROM public.get_department_by_id($1::bigint)",
      [Number(req.params.id)],
    );

    const row = (result.rows || [])[0];

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: row ? mapDbToClient(row) : null,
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

const addDepartment = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const {
      department_name,
      name,
      created_by,
      status,
    }: DepartmentInterface & any = req.body;

    const deptName = (department_name ?? name ?? "").toString().trim();
    const createdByRaw = created_by ?? req.body.created_by ?? null;
    const createdBy = Number(createdByRaw);
    const createdByParam = Number.isNaN(createdBy) ? null : createdBy;
    const isActive = typeof status === "boolean" ? status : true;

    const orgId = getActiveOrganizationId(req);

    const insertRes = await connection.query(
      "SELECT public.add_department($1::varchar, $2::boolean, $3::bigint, $4::bigint) AS id",
      [deptName, isActive, createdByParam, orgId],
    );

    const newId = insertRes.rows[0]?.id;
    const getRes = await connection.query(
      "SELECT * FROM public.get_department_by_id($1::bigint)",
      [Number(newId)],
    );
    const created = getRes.rows[0];

    res.status(HttpStatusCodes.CREATED).json({
      success: true,
      message: "Department created successfully",
      data: created ? mapDbToClient(created) : null,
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

const updateDepartment = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const {
      id,
      department_name,
      name,
      updated_by,
      status,
    }: DepartmentInterface & any = req.body;

    const deptIdRaw = id ?? req.body.id;
    const deptName = (department_name ?? name ?? "").toString().trim();
    const updatedByRaw = updated_by ?? req.body.updated_by ?? null;
    const updatedBy = Number(updatedByRaw);
    const updatedByParam = Number.isNaN(updatedBy) ? null : updatedBy;
    const isActive = typeof status === "boolean" ? status : true;

    const updateRes = await connection.query(
      "SELECT * FROM public.update_department($1::bigint, $2::varchar, $3::boolean, $4::bigint)",
      [Number(deptIdRaw), deptName, isActive, updatedByParam],
    );

    const updated = updateRes.rows[0];

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Department updated successfully",
      data: updated ? mapDbToClient(updated) : null,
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

const deleteDepartment = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const deletedByRaw = req.body.deleted_by ?? null;
    const deletedBy = Number(deletedByRaw);
    const deletedByParam = Number.isNaN(deletedBy) ? null : deletedBy;
    const idParam = req.params.id ?? req.body.id;

    if (!idParam) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid or missing department id",
      });
      return;
    }

    const usageRes = await connection.query(
      "SELECT public.fn_check_department_usage($1::bigint) AS cnt",
      [Number(idParam)],
    );
    const usedCount = Number(usageRes.rows?.[0]?.cnt || 0);
    if (usedCount > 0) {
      res.status(HttpStatusCodes.CONFLICT).json({
        success: false,
        message: `Department is assigned to ${usedCount} user(s) and cannot be deleted`,
      });
      return;
    }

    await connection.query(
      "SELECT public.delete_department($1::bigint, $2::bigint)",
      [Number(idParam), deletedByParam],
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Department deleted successfully",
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
  getDepartments,
  getDepartmentById,
  addDepartment,
  updateDepartment,
  deleteDepartment,
};
