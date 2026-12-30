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
    
    // Always fetch the first/only row (we only use one global configuration)
    const result = await connection.query(`SELECT * FROM smtp_settings ORDER BY id ASC LIMIT 1`);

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

    const checkRes = await connection.query(`SELECT id FROM smtp_settings ORDER BY id ASC LIMIT 1`);
    if (checkRes.rows.length === 0) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "SMTP settings not found to update",
      });
      return;
    }

    const id = checkRes.rows[0].id;

    const query = `
      UPDATE smtp_settings 
      SET 
        host = $1, 
        port = $2, 
        username = $3, 
        password = $4, 
        from_name = $5, 
        from_email = $6, 
        secure = $7, 
        enable_email_delivery = $8,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $9
      RETURNING *
    `;
    
    const values = [
      host, 
      port, 
      username, 
      password, 
      from_name, 
      from_email, 
      secure, 
      enable_email_delivery,
      id
    ];

    const result = await connection.query(query, values);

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
