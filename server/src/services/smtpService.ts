import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";
import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";

const logger = pino();

const getSettings = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    
    const result = await connection.query(
      "SELECT * FROM public.fn_get_smtp_settings(NULL::bigint)",
    );

    if (result.rows.length === 0) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "SMTP settings not found",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error: unknown) {
    logger.error(error);
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch SMTP settings",
    });
  } finally {
    if (connection) connection.release();
  }
};

const updateSettings = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const { 
      host, 
      port, 
      username, 
      password, 
      from_name, 
      from_email, 
      secure, 
      enable_email_delivery 
    } = req.body;

    connection = await pool.connect();

    const result = await connection.query(
      "SELECT * FROM public.fn_update_smtp_settings($1, $2, $3, $4, $5, $6, $7, $8, NULL::bigint)",
      [
        host, 
        port, 
        username, 
        password, 
        from_name, 
        from_email, 
        secure, 
        enable_email_delivery
      ]
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "SMTP settings updated successfully",
      data: result.rows[0],
    });
  } catch (error: unknown) {
    logger.error(error);
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to update SMTP settings",
    });
  } finally {
    if (connection) connection.release();
  }
};

export default {
  getSettings,
  updateSettings,
};
