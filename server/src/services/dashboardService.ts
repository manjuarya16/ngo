import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";

const logger = pino();

const getDashboardSummary = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    const result = await connection.query(
      "SELECT public.get_dashboard_summary($1) AS summary",
      [orgId]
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
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    const result = await connection.query(
      "SELECT public.get_donations_dashboard($1) AS dashboard",
      [orgId]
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
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    const result = await connection.query(
      "SELECT public.get_projects_dashboard($1) AS dashboard",
      [orgId]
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
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    const result = await connection.query(
      "SELECT public.get_salary_dashboard($1) AS dashboard",
      [orgId]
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
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    const result = await connection.query(
      "SELECT public.get_assets_dashboard($1) AS dashboard",
      [orgId]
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
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    const query = `
      SELECT 
        bm.type_name as title, 
        COUNT(b.beneficiary_id)::INT as count
      FROM public.beneficiaries b
      JOIN public.beneficiary_master bm ON bm.id = b.vulnerability_type_id
      WHERE COALESCE(b.status, 'Active') = 'Active'
        AND ($1::bigint IS NULL OR b.organization_id IS NULL OR b.organization_id = $1::bigint)
      GROUP BY bm.type_name
      ORDER BY count DESC
    `;
    const result = await connection.query(query, [orgId]);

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
