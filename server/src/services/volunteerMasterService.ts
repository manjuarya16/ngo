import { Request, Response } from "express";
import pool from "@src/db/db";
import { PoolClient } from "pg";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import pino from "pino";

const logger = pino();

const getAllVolunteerMaster = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT * FROM public.fn_get_all_volunteer_masters()`,
    );
    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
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
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT public.fn_add_volunteer_master($1,$2,$3) AS id`,
      [master_type, name, is_active !== undefined ? is_active : true],
    );
    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: { id: result.rows[0]?.id },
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
      `SELECT public.fn_update_volunteer_master($1,$2,$3,$4)`,
      [id, master_type, name, is_active !== undefined ? is_active : true],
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
    await connection.query(`SELECT public.fn_delete_volunteer_master($1)`, [
      req.params.id,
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
    const result = await connection.query(
      `SELECT * FROM public.fn_get_volunteer_masters_by_type($1)`,
      [type],
    );
    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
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
