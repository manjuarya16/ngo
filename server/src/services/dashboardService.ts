import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";

const logger = pino();

const getDashboardSummary = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const result = await connection.query(
      "SELECT public.get_dashboard_summary() AS summary",
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0]?.summary ?? null,
    });
  } catch (error: any) {
    logger.error({ error: error.message, stack: error.stack }, "Error fetching dashboard summary");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Internal Server Error",
    });
  } finally {
    connection?.release();
  }
};

const getDonationsDashboard = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const result = await connection.query(
      "SELECT public.get_donations_dashboard() AS dashboard",
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0]?.dashboard ?? null,
    });
  } catch (error: any) {
    logger.error(
      { error: error.message, stack: error.stack },
      "Error fetching donations dashboard",
    );
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Internal Server Error",
    });
  } finally {
    connection?.release();
  }
};

const getProjectsDashboard = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const result = await connection.query(
      "SELECT public.get_projects_dashboard() AS dashboard",
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0]?.dashboard ?? null,
    });
  } catch (error: any) {
    logger.error(
      { error: error.message, stack: error.stack },
      "Error fetching projects dashboard",
    );
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Internal Server Error",
    });
  } finally {
    connection?.release();
  }
};

const getSalaryDashboard = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const result = await connection.query(
      "SELECT public.get_salary_dashboard() AS dashboard",
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0]?.dashboard ?? null,
    });
  } catch (error: any) {
    logger.error(
      { error: error.message, stack: error.stack },
      "Error fetching salary dashboard",
    );
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Internal Server Error",
    });
  } finally {
    connection?.release();
  }
};

const getAssetsDashboard = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const result = await connection.query(
      "SELECT public.get_assets_dashboard() AS dashboard",
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0]?.dashboard ?? null,
    });
  } catch (error: any) {
    logger.error(
      { error: error.message, stack: error.stack },
      "Error fetching assets dashboard",
    );
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Internal Server Error",
    });
  } finally {
    connection?.release();
  }
};

const getVulnerabilitiesSnapshot = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const query = `
      SELECT 
        bm.type_name as title, 
        COUNT(b.beneficiary_id)::INT as count
      FROM public.beneficiaries b
      JOIN public.beneficiary_master bm ON bm.id = b.vulnerability_type_id
      WHERE COALESCE(b.status, 'Active') = 'Active'
      GROUP BY bm.type_name
      ORDER BY count DESC
    `;
    const result = await connection.query(query);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows,
    });
  } catch (error: any) {
    logger.error(
      { error: error.message, stack: error.stack },
      "Error fetching vulnerabilities snapshot",
    );
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Internal Server Error",
    });
  } finally {
    connection?.release();
  }
};

export default {
  getDashboardSummary,
  getDonationsDashboard,
  getAssetsDashboard,
  getProjectsDashboard,
  getSalaryDashboard,
  getVulnerabilitiesSnapshot,
};
