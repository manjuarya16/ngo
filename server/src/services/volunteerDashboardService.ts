import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";

const logger = pino();

export const getVolunteerDashboardData = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    // Match the same branch filter as the volunteers listing page
    const currentUser = (req as any).user;
    const userBranchId = currentUser?.branch_id ? Number(currentUser.branch_id) : null;
    const branchFilter = userBranchId ? `AND u.branch_id = ${userBranchId}` : "";
    const orgId = getActiveOrganizationId(req);
    const orgFilter = orgId !== null ? `AND v.organization_id = ${orgId}` : "";

    const dbRes = await connection.query(`
      SELECT
        row_to_json(volunteers_stats) AS volunteers,
        row_to_json(attendance_stats) AS attendance,
        row_to_json(leaves_stats) AS leaves,
        row_to_json(payroll_stats) AS salaries,
        row_to_json(tasks_stats) AS tasks_stats
      FROM (
        SELECT
          COUNT(*) AS total_volunteers,
          COUNT(CASE WHEN status_normalized = 'active' THEN 1 END) AS active_volunteers,
          COUNT(CASE WHEN status_normalized = 'on_hold' THEN 1 END) AS on_hold_volunteers,
          COUNT(CASE WHEN status_normalized = 'exited' THEN 1 END) AS exited_volunteers,
          COUNT(CASE WHEN status_normalized = 'inactive' THEN 1 END) AS inactive_volunteers,
          COUNT(CASE WHEN LOWER(volunteer_type) LIKE '%professional%' THEN 1 END) AS professional_volunteers,
          COUNT(CASE WHEN LOWER(volunteer_type) LIKE '%community%' THEN 1 END) AS community_volunteers,
          COUNT(CASE WHEN LOWER(volunteer_type) LIKE '%corporate%' THEN 1 END) AS corporate_volunteers,
          COUNT(CASE WHEN volunteer_type IS NULL OR (LOWER(volunteer_type) NOT LIKE '%professional%' AND LOWER(volunteer_type) NOT LIKE '%community%' AND LOWER(volunteer_type) NOT LIKE '%corporate%') THEN 1 END) AS other_volunteers
        FROM (
          SELECT v.*, regexp_replace(trim(lower(v.status)), '[^a-z0-9]+', '_', 'g') AS status_normalized
          FROM public.volunteers v
          LEFT JOIN public.users u ON v.user_id = u.id
          WHERE v.is_deleted = false AND v.status IS NOT NULL ${branchFilter} ${orgFilter}
        ) v
      ) volunteers_stats
      CROSS JOIN (
        SELECT
          COUNT(*) AS total_entries,
          COUNT(CASE WHEN LOWER(a.attendance_status) LIKE '%absent%' THEN 1 END) AS absent_entries,
          COUNT(CASE WHEN LOWER(a.attendance_status) LIKE '%full_day%' THEN 1 END) AS full_day_entries,
          COUNT(CASE WHEN LOWER(a.attendance_status) LIKE '%half%' THEN 1 END) AS half_day_entries,
          COUNT(CASE WHEN LOWER(a.attendance_status) LIKE '%leave%' THEN 1 END) AS leave_entries
        FROM public.volunteer_attendance a
        JOIN public.volunteers v ON a.user_id = v.user_id
        LEFT JOIN public.users u ON v.user_id = u.id
        WHERE a.is_deleted = false AND v.is_deleted = false AND v.status IS NOT NULL
          AND DATE_TRUNC('month', a.attendance_date) = DATE_TRUNC('month', CURRENT_DATE)
          ${branchFilter} ${orgFilter}
      ) attendance_stats
      CROSS JOIN (
        SELECT
          COUNT(*) AS total_requests,
          COUNT(CASE WHEN LOWER(l.status) = 'approved' THEN 1 END) AS approved_requests
        FROM public.volunteer_leaves l
        JOIN public.volunteers v ON l.user_id = v.user_id
        LEFT JOIN public.users u ON v.user_id = u.id
        WHERE l.is_deleted = false AND v.is_deleted = false AND v.status IS NOT NULL ${branchFilter} ${orgFilter}
      ) leaves_stats
      CROSS JOIN (
        SELECT
          COUNT(*) AS total_records,
          COALESCE(SUM(s.net_pay), 0) AS total_net_pay,
          COALESCE(SUM(s.ctc), 0) AS total_ctc
        FROM public.volunteer_salaries s
        JOIN public.volunteers v ON s.user_id = v.user_id
        LEFT JOIN public.users u ON v.user_id = u.id
        WHERE s.is_deleted = false AND v.is_deleted = false AND v.status IS NOT NULL ${branchFilter} ${orgFilter}
      ) payroll_stats
      CROSS JOIN (
        SELECT
          COUNT(*) AS total_tasks,
          COUNT(CASE WHEN LOWER(t.status) = 'completed' THEN 1 END) AS completed_tasks,
          COUNT(CASE WHEN LOWER(t.status) = 'in_progress' THEN 1 END) AS in_progress_tasks,
          COUNT(CASE WHEN LOWER(t.status) = 'pending' THEN 1 END) AS pending_tasks
        FROM public.volunteer_task_management t
        JOIN public.volunteers v ON t.assigned_to_user_id = v.user_id
        LEFT JOIN public.users u ON v.user_id = u.id
        WHERE t.is_deleted = false AND v.is_deleted = false AND v.status IS NOT NULL ${branchFilter} ${orgFilter}
      ) tasks_stats
      CROSS JOIN (
        SELECT
          json_agg(row_to_json(monthly_added_stats)) AS monthly_added_volunteers
        FROM (
          SELECT
            to_char(month_start, 'Mon YYYY') AS month_name,
            COUNT(v.id) AS count
          FROM (
            SELECT
              date_trunc('month', current_date) - ((5 - n) * interval '1 month') AS month_start,
              (date_trunc('month', current_date) - ((5 - n) * interval '1 month')) + interval '1 month' AS month_end
            FROM generate_series(0, 5) AS n
          ) months
          LEFT JOIN (
            SELECT v.id, v.created_at
            FROM public.volunteers v
            LEFT JOIN public.users u ON v.user_id = u.id
            WHERE v.is_deleted = false AND v.status IS NOT NULL ${branchFilter} ${orgFilter}
          ) v ON v.created_at >= months.month_start AND v.created_at < months.month_end
          GROUP BY month_start
          ORDER BY month_start
        ) monthly_added_stats
      ) monthly_added_stats
    `);
    const stats = dbRes.rows[0];

    // 6. Retention Trend (Mock Data for Scenario)
    const retentionData = [
      { quarter: "Q1", active: 18, exited: 1 },
      { quarter: "Q2", active: 17, exited: 2 },
      { quarter: "Q3", active: 15, exited: 2 },
      { quarter: "Q4", active: 14, exited: 2 },
    ];

    const activeVolunteers = parseInt(stats.volunteers.active_volunteers, 10);
    const onHoldVolunteers = parseInt(stats.volunteers.on_hold_volunteers, 10);
    const exitedVolunteers = parseInt(stats.volunteers.exited_volunteers, 10);
    const totalVolunteers = parseInt(stats.volunteers.total_volunteers, 10);
    const inactiveVolunteers = parseInt(stats.volunteers.inactive_volunteers, 10);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: {
        volunteers: {
          total: totalVolunteers,
          active: activeVolunteers,
          onHold: onHoldVolunteers,
          exited: exitedVolunteers,
          inactive: inactiveVolunteers,
          mix: {
            professional: parseInt(stats.volunteers.professional_volunteers, 10),
            community: parseInt(stats.volunteers.community_volunteers, 10),
            corporate: parseInt(stats.volunteers.corporate_volunteers, 10),
            other: parseInt(stats.volunteers.other_volunteers, 10),
          },
        },
        attendance: {
          total: parseInt(stats.attendance.total_entries, 10),
          absent: parseInt(stats.attendance.absent_entries, 10),
          fullDay: parseInt(stats.attendance.full_day_entries, 10),
          halfDay: parseInt(stats.attendance.half_day_entries, 10),
          leave: parseInt(stats.attendance.leave_entries, 10),
        },
        leaves: {
          total: parseInt(stats.leaves.total_requests, 10),
          approved: parseInt(stats.leaves.approved_requests, 10),
        },
        tasks: {
          total: parseInt(stats.tasks_stats.total_tasks, 10),
          completed: parseInt(stats.tasks_stats.completed_tasks, 10),
          inProgress: parseInt(stats.tasks_stats.in_progress_tasks, 10),
          pending: parseInt(stats.tasks_stats.pending_tasks, 10),
        },
        payroll: {
          totalRecords: parseInt(stats.salaries.total_records, 10),
          netPay: parseFloat(stats.salaries.total_net_pay),
          ctc: parseFloat(stats.salaries.total_ctc),
        },
        monthlyAddedVolunteers: stats.monthly_added_volunteers || [],
        retentionTrend: retentionData,
      },
    });
  } catch (error: any) {
    logger.error(error, "Error fetching volunteer dashboard data");
    console.error("DASHBOARD ERROR:", error);
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message, stack: error.stack });
  } finally {
    connection?.release();
  }
};
