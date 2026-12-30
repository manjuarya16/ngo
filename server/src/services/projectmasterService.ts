import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import type { ProjectMasterPayload } from "@src/interfaces/projectmasterInterface";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";

const logger = pino();

const statusToBoolean = (status?: string) =>
  (status || "A").toString().toUpperCase() === "A";

const getProjectMasterDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_all_project_master($1)`,
      [orgId],
    );
    const rows = result.rows;
    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: rows,
    });
  } catch (error: unknown) {
    logger.error({ error }, "Error fetching project master data");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch project master data",
    });
  } finally {
    connection?.release();
  }
};

const addProjectMaster = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;

  try {
    connection = await pool.connect();
    const payloads = Array.isArray(req.body)
      ? (req.body as ProjectMasterPayload[])
      : ([req.body as ProjectMasterPayload] as ProjectMasterPayload[]);

    if (payloads.length === 0) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "At least one project master entry is required",
      });
      return;
    }

    const orgId = getActiveOrganizationId(req);

    await connection.query("BEGIN");
    transactionStarted = true;

    for (const payload of payloads) {
      const insertRes = await connection.query(
        "SELECT public.fn_add_project_master($1, $2, $3, $4, $5) AS id",
        [
          payload.master_type,
          payload.name,
          payload.description || null,
          payload.color || null,
          statusToBoolean(payload.status),
        ],
      );
      const newId = insertRes.rows[0]?.id || insertRes.rows[0]?.fn_add_project_master;
      if (newId && orgId !== null) {
        await connection.query(
          "SELECT public.fn_assign_organization('project_master', $1::bigint, $2::bigint)",
          [newId, orgId],
        );
      }
    }

    await connection.query("COMMIT");

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message:
        payloads.length > 1
          ? "Project master entries added successfully"
          : "Project master entry added successfully",
    });
  } catch (error: unknown) {
    if (connection && transactionStarted) {
      await connection.query("ROLLBACK");
    }
    logger.error({ error }, "Error adding project master entry");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to add project master entry",
    });
  } finally {
    connection?.release();
  }
};

const updateProjectMaster = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const { id, master_type, name, description, color, status } =
      req.body as ProjectMasterPayload;

    if (!id) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Project master ID is required",
      });
      return;
    }

    const result = await connection.query(
      "SELECT public.fn_update_project_master($1, $2, $3, $4, $5, $6) AS updated",
      [
        id,
        master_type,
        name,
        description || null,
        color || null,
        statusToBoolean(status),
      ],
    );

    if (!result.rows[0]?.updated) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Project master entry not found",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Project master entry updated successfully",
    });
  } catch (error: unknown) {
    logger.error({ error }, "Error updating project master entry");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to update project master entry",
    });
  } finally {
    connection?.release();
  }
};

const deleteProjectMaster = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const { id } = req.params;

    const result = await connection.query(
      "SELECT public.fn_delete_project_master($1) AS deleted",
      [id],
    );

    if (!result.rows[0]?.deleted) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Project master entry not found",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Project master entry deleted successfully",
    });
  } catch (error: any) {
    logger.error({ error }, "Error deleting project master entry");

    let message = "Failed to delete project master entry";
    if (error.code === '23503') {
      message = "Cannot delete this entry because it is currently in use by a project.";
    }

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message,
    });
  } finally {
    connection?.release();
  }
};

const getProjectMasterById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const { id } = req.params;
    const result = await connection.query(
      "SELECT * FROM public.fn_get_project_master_by_id($1)",
      [id],
    );

    if (result.rows.length === 0) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Project master entry not found",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error: unknown) {
    logger.error({ error }, "Error fetching project master entry by id");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch project master entry",
    });
  } finally {
    connection?.release();
  }
};

const getProjectMastersByType = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const { masterType } = req.params;
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_project_master_by_type_scoped($1, $2)`,
      [masterType, orgId],
    );
    const rows = result.rows;

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: rows,
    });
  } catch (error: unknown) {
    logger.error({ error }, "Error fetching project master entries by type");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch project master entries",
    });
  } finally {
    connection?.release();
  }
};

export default {
  getProjectMasterDetails,
  addProjectMaster,
  updateProjectMaster,
  deleteProjectMaster,
  getProjectMasterById,
  getProjectMastersByType,
};
