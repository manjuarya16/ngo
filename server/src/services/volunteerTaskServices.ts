import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";
import type { IVolunteerTaskManagement } from "@src/interfaces/volunteerTaskInterface";

const logger = pino();

const mapDbToClient = (r: any) => ({
  id: r.id,
  user_id: r.assigned_to_user_id,
  user_name: r.user_name,
  task_title: r.task_title,
  task_description: r.task_description,
  priority: r.priority,
  status: r.status,
  task_start_date: r.task_start_date,
  due_date: r.due_date,
  completion_date: r.completion_date,
  remarks: r.remarks,
  created_by: r.created_by,
  created_at: r.created_at,
  updated_by: r.updated_by,
  updated_at: r.updated_at,
});

const getAllVolunteerTasks = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    const result = await connection.query(
      "SELECT * FROM public.fn_get_volunteer_tasks($1)",
      [orgId],
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows.map(mapDbToClient),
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

const getVolunteerTaskById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const result = await connection.query(
      "SELECT * FROM public.fn_get_volunteer_task_by_id($1)",
      [req.params.id],
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows.length ? mapDbToClient(result.rows[0]) : null,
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

const createVolunteerTask = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    const {
      user_id,
      task_title,
      task_description,
      priority,
      status,
      task_start_date,
      due_date,
      completion_date,
      remarks,
      created_by,
    }: IVolunteerTaskManagement = req.body;

    const result = await connection.query(
      `
      SELECT *
      FROM fn_volunteer_task_management_create(
        $1::varchar,
        $2::text,
        $3::bigint,
        $4::bigint,
        $5::varchar,
        $6::varchar,
        $7::date,
        $8::date,
        $9::text,
        $10::bigint
      )
    `,
      [
        task_title,
        task_description,
        user_id,
        created_by,
        priority,
        status,
        task_start_date,
        due_date,
        remarks,
        created_by,
      ],
    );

    const createdRecord = result.rows[0];
    if (createdRecord?.id && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('volunteer_task_management', $1::bigint, $2::bigint)",
        [createdRecord.id, orgId],
      );
    }

    res.status(HttpStatusCodes.CREATED).json({
      success: true,
      message: "Volunteer Task created successfully",
      data: createdRecord,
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

const updateVolunteerTask = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const {
      id,
      user_id,
      task_title,
      task_description,
      priority,
      status,
      task_start_date,
      due_date,
      updated_by,
    }: IVolunteerTaskManagement = req.body;

    const result = await connection.query(
      "SELECT * FROM public.fn_update_volunteer_task($1, $2, $3, $4, $5, $6::DATE, $7::DATE, $8, $9)",
      [
        id,
        task_title,
        task_description,
        priority,
        status,
        task_start_date || null,
        due_date || null,
        user_id || null,
        updated_by || null,
      ],
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Volunteer Task updated successfully",
      data: result.rows[0],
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

const deleteVolunteerTask = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const id = Number(req.params.id);
    const { updated_by } = req.body;

    await connection.query(
      `
      SELECT fn_volunteer_task_management_delete(
        $1::bigint,
        $2::bigint
      )
    `,
      [id, updated_by],
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Volunteer Task deleted successfully",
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
  getAllVolunteerTasks,
  getVolunteerTaskById,
  createVolunteerTask,
  updateVolunteerTask,
  deleteVolunteerTask,
};
