import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import type { DepartmentInterface } from "@src/interfaces/departmentInterface";

const logger = pino();

const mapDbToClient = (r: any) => ({
  id: r.id,
  name: r.department_name ?? r.name ?? r.department_id,
  status: r.status,
  department_id: r.department_id,
});

const getDepartments = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const result: any = await connection.query(
      "SELECT * FROM public.get_all_departments()",
    );

    const data = (result.rows || []).map(mapDbToClient);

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

    // Determine id type to cast correctly for DB function resolution
    const idParam = req.params.id;
    let getByIdQuery = "SELECT * FROM public.get_department_by_id($1)";
    const isNumericId = idParam && String(idParam).match(/^\d+$/);
    const isUuid = idParam && String(idParam).match(/^[0-9a-fA-F-]{36}$/);
    if (isNumericId)
      getByIdQuery = "SELECT * FROM public.get_department_by_id($1::bigint)";
    else if (isUuid)
      getByIdQuery = "SELECT * FROM public.get_department_by_id($1::uuid)";

    const result: any = await connection.query(getByIdQuery, [req.params.id]);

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

    // Accept frontend `name` and backend shapes
    const {
      id,
      department_id,
      department_name,
      name,
      created_by,
      status,
    }: DepartmentInterface & any = req.body;

    const deptName = department_name ?? name;
    const createdByRaw = created_by ?? req.body.created_by ?? null;
    const createdBy = Number(createdByRaw);
    const createdByParam = Number.isNaN(createdBy) ? null : createdBy;
    const isActive = typeof status === "boolean" ? status : true;

    // Call DB function matching the signature in your DB: (p_department_name, p_status, p_created_by)
    await connection.query("SELECT public.add_department($1,$2,$3)", [
      deptName,
      isActive,
      createdByParam,
    ]);

    // Try to return the created resource in a shape the frontend expects
    const all = await connection.query(
      "SELECT * FROM public.get_all_departments()",
    );
    const created =
      all.rows.find((r: any) => r.department_name === deptName) ||
      all.rows[all.rows.length - 1];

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
    const deptName = department_name ?? name;
    const updatedByRaw = updated_by ?? req.body.updated_by ?? null;
    const updatedBy = Number(updatedByRaw);
    const updatedByParam = Number.isNaN(updatedBy) ? null : updatedBy;
    const isActive = typeof status === "boolean" ? status : true;

    // Prefer calling the DB function with a UUID `department_id` as first param.
    const idIsUuid = deptIdRaw && String(deptIdRaw).match(/^[0-9a-fA-F-]{36}$/);
    let updated: any = null;

    if (idIsUuid) {
      // Function expects department_id UUID first
      const updateSql =
        "SELECT * FROM public.update_department($1::uuid,$2::varchar,$3::boolean,$4::bigint)";
      const updateRes = await connection.query(updateSql, [
        deptIdRaw,
        deptName,
        isActive,
        updatedByParam,
      ]);
      updated = updateRes.rows[0];
    } else {
      const getRes = await connection.query(
        "SELECT * FROM public.get_department_by_id($1::bigint)",
        [Number(deptIdRaw)],
      );
      const existing = getRes.rows[0];
      if (!existing) {
        res
          .status(HttpStatusCodes.NOT_FOUND)
          .json({ success: false, message: "Department not found" });
        return;
      }
      const departmentIdUuid = existing.department_id;
      const updateSql =
        "SELECT * FROM public.update_department($1::uuid,$2::varchar,$3::boolean,$4::bigint)";
      const updateRes = await connection.query(updateSql, [
        departmentIdUuid,
        deptName,
        isActive,
        updatedByParam,
      ]);
      updated = updateRes.rows[0];
    }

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

    // Support id provided either as a URL param or in the request body.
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

    // Call delete_department with explicit casts
    const idIsNumericDel = idParam && String(idParam).match(/^\d+$/);
    const idIsUuidDel = idParam && String(idParam).match(/^[0-9a-fA-F-]{36}$/);
    let deleteSql = "SELECT public.delete_department($1,$2)";
    if (idIsNumericDel)
      deleteSql = "SELECT public.delete_department($1::bigint,$2::bigint)";
    else if (idIsUuidDel)
      deleteSql = "SELECT public.delete_department($1::uuid,$2::bigint)";
    else deleteSql = "SELECT public.delete_department($1::text,$2::bigint)";

    // Prevent deleting a department that is still referenced by users
    try {
      const usageRes = await connection.query(
        "SELECT COUNT(1) AS cnt FROM users WHERE department_id::text = $1::text",
        [idParam],
      );
      const usedCount = Number(usageRes.rows?.[0]?.cnt || 0);
      if (usedCount > 0) {
        res.status(HttpStatusCodes.CONFLICT).json({
          success: false,
          message: `Department is assigned to ${usedCount} user(s) and cannot be deleted`,
        });
        return;
      }
    } catch (e) {
      logger.warn(`Failed to check department usage before delete: ${e}`);
    }

    await connection.query(deleteSql, [idParam, deletedByParam]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Department deleted successfully",
      data: { id: idParam },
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
