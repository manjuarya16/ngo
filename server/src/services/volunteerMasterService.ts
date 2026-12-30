import { Request, Response } from "express";
import pool from "@src/db/db";
import { PoolClient } from "pg";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";
import pino from "pino";

const logger = pino();

const getAllVolunteerMaster = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_all_volunteer_master($1)`,
      [orgId],
    );
    const rows = result.rows;
    res.status(HttpStatusCodes.OK).json({ success: true, data: rows });
  } catch (error) {
    logger.error({ error }, "Error fetching volunteer master");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch volunteer master" });
  } finally {
    connection?.release();
  }
};

const addVolunteerMaster = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const { master_type, name, is_active } = req.body;
    const orgId = getActiveOrganizationId(req);
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT public.fn_add_volunteer_master($1::varchar, $2::varchar, $3::boolean, $4::bigint) AS id`,
      [master_type, name, is_active !== undefined ? is_active : true, orgId],
    );
    const newId = result.rows[0]?.id;
    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: { id: newId },
      message: "Added successfully",
    });
  } catch (error) {
    logger.error({ error }, "Error adding volunteer master");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to add volunteer master", error: (error as any).message, stack: (error as any).stack });
  } finally {
    connection?.release();
  }
};

const updateVolunteerMaster = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const { id, master_type, name, is_active } = req.body;
    connection = await pool.connect();
    await connection.query(
      `SELECT public.fn_update_volunteer_master($1::integer, $2::varchar, $3::varchar, $4::boolean)`,
      [Number(id), master_type, name, is_active !== undefined ? is_active : true],
    );
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Updated successfully" });
  } catch (error) {
    logger.error({ error }, "Error updating volunteer master");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to update volunteer master", error: (error as any).message, stack: (error as any).stack });
  } finally {
    connection?.release();
  }
};

const deleteVolunteerMaster = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    await connection.query(`SELECT public.fn_delete_volunteer_master($1::integer)`, [
      Number(req.params.id),
    ]);
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Deleted successfully" });
  } catch (error: any) {
    logger.error({ error }, "Error deleting volunteer master");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to delete volunteer master", error: error.message, stack: error.stack });
  } finally {
    connection?.release();
  }
};

const getVolunteerMasterValues = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const type = req.params.parentId; // Using parentId param mapping for now to not break route
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_volunteer_master_values_scoped($1, $2)`,
      [type, orgId],
    );
    const rows = result.rows;
    res.status(HttpStatusCodes.OK).json({ success: true, data: rows });
  } catch (error) {
    logger.error({ error }, "Error fetching volunteer master values");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch volunteer master values" });
  } finally {
    connection?.release();
  }
};

export default {
  getAllVolunteerMaster,
  addVolunteerMaster,
  updateVolunteerMaster,
  deleteVolunteerMaster,
  getVolunteerMasterValues,
};
