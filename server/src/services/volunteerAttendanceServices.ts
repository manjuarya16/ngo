import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient, Pool } from "pg";

import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";
import type { IVolunteerAttendance } from "@src/interfaces/volunteerAttendanceInterface";
import {
  attendanceSaveSchema,
  settingsSaveSchema,
  leaveSaveSchema,
  leaveStatusSchema,
  compOdSaveSchema,
  compOdStatusSchema,
  shiftSaveSchema,
  shiftAssignSchema,
  holidaySaveSchema,
  overtimeSaveSchema,
  overtimeApprovalSchema,
} from "@src/schemas/attendencevolunteerSchema";

const logger = pino();

const toLocalYYYYMMDD = (dateVal: any) => {
  if (!dateVal) return null;
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
async function assertMonthNotClosed(connection: PoolClient, date?: string | null, orgId?: number | bigint | null): Promise<void> {
  if (!date) return;
  const targetMonth = String(date).slice(0, 7); // "YYYY-MM"
  const result = await connection.query(
    `SELECT * FROM public.fn_get_latest_paid_salary_month($1::bigint)`,
    [orgId ? Number(orgId) : null]
  );
  const latestPaid = result.rows[0]?.latest_paid;
  if (latestPaid && targetMonth <= latestPaid) {
    throw new Error(`Cannot modify attendance for ${targetMonth} - salary already processed.`);
  }
}

const toBooleanOrNull = (value: unknown): boolean | null => {
  if (value === null || value === undefined) return null;
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value.toLowerCase() === "true";
  return Boolean(value);
};

// ─────────────────────────────────────────────────────────────
// Mappers
// ─────────────────────────────────────────────────────────────

const mapDbToClient = (r: any) => ({
  id: r.id,
  user_id: r.user_id,
  user_name: r.user_name,
  attendance_date: r.attendance_date,
  attendance_status: r.attendance_status,
  in_time: r.in_time,
  out_time: r.out_time,
  total_hours: (() => {
    if (r.in_time && r.out_time) {
      const inParts = r.in_time.split(":").map(Number);
      const outParts = r.out_time.split(":").map(Number);
      if (inParts.length >= 2 && outParts.length >= 2) {
        let diff =
          outParts[0] + outParts[1] / 60 - (inParts[0] + inParts[1] / 60);
        if (diff < 0) diff += 24;
        return Number(diff.toFixed(2));
      }
    }
    return null;
  })(),
  remarks: r.remarks,
  created_by: r.created_by,
  created_at: r.created_at,
  updated_by: r.updated_by,
  updated_at: r.updated_at,
});

const mapSummaryToClient = (r: any) => ({
  total_records: Number(r.total_records || 0),
  full_day: Number(r.full_day || 0),
  half_day: Number(r.half_day || 0),
  first_half: Number(r.first_half || 0),
  second_half: Number(r.second_half || 0),
  absent: Number(r.absent || 0),
});

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

const EOD_CUTOFF_HOUR = 23;

const formatDateOnly = (value: unknown): string | null => {
  if (!value) return null;
  if (typeof value === "string") {
    const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
    return match?.[1] ?? null;
  }

  const date = new Date(value as any);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const autoFillAbsentDays = async (
  userId: number,
  month: number,
  year: number,
): Promise<void> => {
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const isPastEOD = now.getHours() >= EOD_CUTOFF_HOUR;
  const daysInMonth = new Date(year, month, 0).getDate();

  // Fetch attendance and global holidays for this month in parallel
  const monthStr = `${year}-${String(month).padStart(2, "0")}`;
  const [existingResult, holidayResult] = await Promise.all([
    pool.query<{ attendance_date: Date }>(
      `SELECT attendance_date FROM public.fn_get_attendance_dates_for_user($1, $2, $3)`,
      [userId, month, year],
    ),
    pool.query(
      `SELECT holiday_date FROM public.fn_get_holiday_dates_for_month($1)`,
      [monthStr],
    ),
  ]);

  // Holidays are global for all users.
  const holidayDates = new Set<string>();
  for (const h of holidayResult.rows) {
    const date = formatDateOnly(h.holiday_date);
    if (date) holidayDates.add(date);
  }

  const existingDates = new Set(
    existingResult.rows
      .map((r) => formatDateOnly(r.attendance_date))
      .filter((date): date is string => Boolean(date)),
  );

  const absentInserts: Promise<any>[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    if (dateStr > todayStr) continue;
    if (dateStr === todayStr && !isPastEOD) continue;
    if (holidayDates.has(dateStr)) continue; // skip holidays
    if (!existingDates.has(dateStr)) {
      absentInserts.push(
        pool.query(
          `SELECT public.fn_insert_absent_record($1, $2::DATE, $3, $4)`,
          [userId, dateStr, userId, userId],
        ),
      );
    }
  }

  if (absentInserts.length > 0) await Promise.all(absentInserts);
};

const createAttendanceForLeave = async (
  userId: number,
  fromDate: string,
  toDate: string,
  leaveType: string,
): Promise<void> => {
  const curr = new Date(fromDate + "T00:00:00");
  const end = new Date(toDate + "T00:00:00");

  while (curr <= end) {
    const y = curr.getFullYear();
    const m = String(curr.getMonth() + 1).padStart(2, "0");
    const d = String(curr.getDate()).padStart(2, "0");
    const dateStr = `${y}-${m}-${d}`;
    await pool.query(
      `SELECT public.fn_upsert_leave_attendance($1, $2::DATE, $3)`,
      [userId, dateStr, leaveType],
    );
    curr.setDate(curr.getDate() + 1);
  }
};

const markOdAttendance = async (
  userId: number,
  dateVal: any,
  remark: string,
  status: string = "full_day",
): Promise<void> => {
  const dateStr = toLocalYYYYMMDD(dateVal);
  await pool.query(
    `SELECT public.fn_upsert_od_attendance($1, $2::DATE, $3, $4)`,
    [userId, dateStr, remark, status],
  );
};

// ─────────────────────────────────────────────────────────────
// Controllers
// ─────────────────────────────────────────────────────────────

// GET /attendance/monthly
const getApprovedPaidLeaveDates = async (
  connection: PoolClient,
  userId: number,
  month: string,
): Promise<Set<string>> => {
  const result = await connection.query(
    `SELECT leave_date FROM public.fn_get_approved_paid_leave_dates($1, $2)`,
    [userId, month],
  );

  const approvedDates = new Set<string>();
  for (const row of result.rows) {
    const date = formatDateOnly(row.leave_date);
    if (date) approvedDates.add(date);
  }

  return approvedDates;
};

const isUserAdmin = async (connectionOrPool: PoolClient | Pool, req: Request): Promise<boolean> => {
  const user = (req as any).user;
  if (!user) return false;
  if (user.is_super_admin === true || user.is_super_admin === "true") return true;
  if (Number(user.id) === 0 || Number(user.role_id) === 1) return true;
  if (user.role_name && String(user.role_name).toLowerCase().includes("admin")) return true;
  if (user.role_id) {
    try {
      const res = await connectionOrPool.query("SELECT name FROM public.roles WHERE id = $1 LIMIT 1", [Number(user.role_id)]);
      if (res.rows.length > 0 && String(res.rows[0].name || '').toLowerCase().includes("admin")) {
        return true;
      }
    } catch (e) {
      // ignore
    }
  }
  return false;
};

const getMonthlyAttendance = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const month = req.query.month ? Number(req.query.month) : null;
    const year = req.query.year ? Number(req.query.year) : null;
    const day = req.query.day ? Number(req.query.day) : null;
    const orgId = getActiveOrganizationId(req);

    const currentUser = (req as any).user;
    const isAdmin = await isUserAdmin(connection, req);

    // If not admin, enforce that the user can only query their own attendance
    let userId = req.query.user_id ? Number(req.query.user_id) : null;
    if (!isAdmin && currentUser?.id) {
      userId = Number(currentUser.id);
    }

    if (month && year) {
      await connection.query(`SELECT public.fn_autofill_absent_days($1::bigint, $2::integer, $3::integer)`, [orgId, month, year]);
    }

    const [result, summaryResult] = await Promise.all([
      connection.query(
        `SELECT * FROM public.fn_volunteer_attendance_get_monthly($1::bigint, $2::integer, $3::integer, $4::bigint, $5::integer)`,
        [orgId, month, year, userId, day],
      ),
      connection.query(
        `SELECT * FROM public.fn_volunteer_attendance_monthly_summary($1::bigint, $2::integer, $3::integer)`,
        [orgId, month, year],
      ),
    ]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows.map(mapDbToClient),
      summary: mapSummaryToClient(summaryResult.rows[0] || {}),
    });
  } catch (error: any) {
    logger.error({ error }, "Error fetching monthly attendance");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// GET /attendance/admin/monthly
const getMonthlyAdminAttendance = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const month = req.query.month ? Number(req.query.month) : null;
    const year = req.query.year ? Number(req.query.year) : null;
    const userId = req.query.user_id ? Number(req.query.user_id) : null;
    const day = req.query.day ? Number(req.query.day) : null;
    const orgId = getActiveOrganizationId(req);

    if (month && year) {
      await connection.query(`SELECT public.fn_autofill_absent_days($1::bigint, $2::integer, $3::integer)`, [orgId, month, year]);
    }

    const [result, summaryResult, closedCheck] = await Promise.all([
      connection.query(
        `SELECT * FROM public.fn_admin_attendance_get_monthly($1::bigint, $2::integer, $3::integer, $4::bigint, $5::integer)`,
        [orgId, month, year, userId, day],
      ),
      connection.query(
        `SELECT * FROM public.fn_admin_attendance_monthly_summary($1::bigint, $2::integer, $3::integer)`,
        [orgId, month, year],
      ),
      connection.query(
        `SELECT * FROM public.fn_get_latest_paid_salary_month($1::bigint)`,
        [orgId],
      ),
    ]);

    let isClosed = false;
    if (month && year) {
      const formattedMonth = `${year}-${String(month).padStart(2, "0")}`;
      const latestPaid = closedCheck.rows[0]?.latest_paid;
      if (latestPaid && formattedMonth <= latestPaid) {
        isClosed = true;
      }
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows.map(mapDbToClient),
      summary: mapSummaryToClient(summaryResult.rows[0] || {}),
      is_closed: isClosed,
    });
  } catch (error: any) {
    logger.error({ error }, "Error fetching admin monthly attendance");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// GET /attendance/:id
const getAttendanceById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT * FROM public.fn_get_volunteer_attendance_by_id($1)`,
      [Number(req.params.id)],
    );
    if (!result.rows.length) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Attendance not found" });
      return;
    }
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: mapDbToClient(result.rows[0]) });
  } catch (error: any) {
    logger.error({ error }, "Error fetching attendance");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// GET /attendance/admin/:id
const getAdminAttendanceById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT * FROM public.fn_get_admin_attendance_by_id($1)`,
      [Number(req.params.id)],
    );
    if (!result.rows.length) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Attendance not found" });
      return;
    }
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: mapDbToClient(result.rows[0]) });
  } catch (error: any) {
    logger.error({ error }, "Error fetching admin attendance");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// POST /attendance
const saveAttendance = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const parsed = attendanceSaveSchema.safeParse(req.body);
    if (!parsed.success) {
      const msg = parsed.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: `Validation error: ${msg}` });
      return;
    }

    const {
      user_id,
      attendance_date,
      attendance_status,
      remarks,
      in_time,
      out_time,
      created_by,
      updated_by,
    }: IVolunteerAttendance = parsed.data as any;

    const orgId = getActiveOrganizationId(req);
    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    await assertMonthNotClosed(connection, String(attendance_date), orgId);

    const userCheck = await connection.query(
      `SELECT * FROM public.fn_get_active_user_by_id($1)`,
      [user_id],
    );
    if (userCheck.rows.length === 0) throw new Error("User not found or inactive");

    const result = await connection.query(
      `SELECT * FROM public.fn_volunteer_attendance_save($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        user_id,
        attendance_date,
        attendance_status,
        remarks || null,
        in_time || null,
        out_time || null,
        created_by || null,
        updated_by || created_by || null,
      ],
    );

    const savedRow = result.rows[0];
    if (savedRow?.id && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('volunteer_attendance', $1::bigint, $2::bigint)",
        [savedRow.id, orgId],
      );
    }

    await connection.query("COMMIT");

    if (result.rows.length) {
      res.status(HttpStatusCodes.CREATED).json({
        success: true,
        message: "Attendance saved successfully",
        data: mapDbToClient(result.rows[0]),
      });
    } else {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Failed to save attendance" });
    }
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error saving attendance");
    res
      .status(HttpStatusCodes.BAD_REQUEST)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// DELETE /attendance/:id
const deleteAttendance = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const orgId = getActiveOrganizationId(req);
    const record = await connection.query(
      `SELECT * FROM public.fn_get_attendance_record_date($1)`,
      [Number(req.params.id)],
    );
    if (record.rows.length) {
      const date = record.rows[0].attendance_date;
      const formattedDate = date instanceof Date ? date.toISOString().split('T')[0] : String(date);
      await assertMonthNotClosed(connection, formattedDate, orgId);
    }

    await connection.query(
      `SELECT public.fn_volunteer_attendance_delete($1, $2)`,
      [Number(req.params.id), (req as any).user?.id || 1],
    );

    await connection.query("COMMIT");
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Attendance deleted successfully" });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error deleting attendance");
    res
      .status(HttpStatusCodes.BAD_REQUEST)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// DELETE /attendance/admin/:id
const deleteAdminAttendance = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const orgId = getActiveOrganizationId(req);
    const record = await connection.query(
      `SELECT * FROM public.fn_get_attendance_record_date($1)`,
      [Number(req.params.id)],
    );
    if (record.rows.length) {
      const date = record.rows[0].attendance_date;
      const formattedDate = date instanceof Date ? date.toISOString().split('T')[0] : String(date);
      await assertMonthNotClosed(connection, formattedDate, orgId);
    }

    await connection.query(
      `SELECT public.fn_volunteer_attendance_delete($1, $2)`,
      [Number(req.params.id), (req as any).user?.id || 1],
    );

    await connection.query("COMMIT");
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Attendance deleted successfully" });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error deleting admin attendance");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// ─── Settings ────────────────────────────────────────────────

// GET /attendance/settings
const getSettings = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_attendance_settings($1)`,
      [orgId],
    );
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: result.rows[0] || null });
  } catch (error: any) {
    logger.error({ error }, "Error fetching attendance settings");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// POST /attendance/settings
const saveSettings = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const parsed = settingsSaveSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: parsed.error.message });
      return;
    }
    const d = parsed.data;

    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_save_attendance_settings($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
      [
        orgId,
        d.office_start_time,
        d.office_end_time,
        d.grace_period_mins,
        d.late_mark_mins,
        d.min_working_hours,
        d.weekly_off,
        d.auto_absent_time,
        d.capture_method,
        d.casual_leave_per_year,
        d.medical_leave_per_year,
        d.earned_leave_per_year,
        d.emergency_leave_per_year,
        d.maternity_leave_days,
        d.paternity_leave_days,
        d.carry_forward_leaves,
        d.allow_leave_encashment,
        d.send_email_notifications,
        d.allow_wfh_requests,
      ],
    );

    await connection.query("COMMIT");
    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Settings saved successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error saving attendance settings");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// ─── Leaves ──────────────────────────────────────────────────

// GET /attendance/leaves
const getLeaves = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const rawStatus = req.query.status ? String(req.query.status) : null;
    const leaveType = req.query.leave_type
      ? String(req.query.leave_type)
      : null;
    const month = req.query.month ? Number(req.query.month) : null;
    const year = req.query.year ? Number(req.query.year) : null;
    const userId = req.query.user_id ? Number(req.query.user_id) : null;

    const status =
      rawStatus && rawStatus !== "All Status"
        ? rawStatus.toLowerCase() === "pending"
          ? "pending"
          : rawStatus.toLowerCase() === "approved"
            ? "approved"
            : "rejected"
        : null;
    const normalLeaveType =
      leaveType && leaveType !== "All Types" ? leaveType : null;

    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_leaves($1, $2, $3, $4, $5, $6)`,
      [orgId, status, normalLeaveType, userId, month, year],
    );

    const mapped = result.rows.map((row: any) => ({
      ...row,
      from_date: formatDateOnly(row.from_date),
      to_date: formatDateOnly(row.to_date),
    }));

    res.status(HttpStatusCodes.OK).json({ success: true, data: mapped });
  } catch (error: any) {
    logger.error({ error }, "Error fetching leaves");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// POST /attendance/leaves
const saveLeave = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const parsed = leaveSaveSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: parsed.error.message });
      return;
    }
    const data = parsed.data;
    const orgId = getActiveOrganizationId(req);
    connection = await pool.connect();
    
    await assertMonthNotClosed(connection, String(data.from_date), orgId);
    await assertMonthNotClosed(connection, String(data.to_date), orgId);

    const userCheck = await connection.query(
      `SELECT * FROM public.fn_get_active_user_by_id($1)`,
      [data.user_id],
    );
    if (userCheck.rows.length === 0) throw new Error("User not found or inactive");

    if (!data.id) {
      const overlap = await connection.query(
        `SELECT id, from_date, to_date FROM public.fn_check_leave_overlap($1::BIGINT, $2::DATE, $3::DATE)`,
        [data.user_id, data.from_date, data.to_date],
      );
      if (overlap.rows.length > 0) {
        const ex = overlap.rows[0];
        const f = formatDateOnly(ex.from_date);
        const t = formatDateOnly(ex.to_date);
        connection.release();
        connection = undefined;
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: `A leave is already applied for this period (${f} to ${t}). Please choose different dates.`,
        });
        return;
      }
    }

    await connection.query("BEGIN");
    transactionStarted = true;

    let result;
    if (data.id) {
      result = await connection.query(
        `SELECT * FROM public.fn_update_leave($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          data.id,
          data.user_id,
          data.leave_type,
          data.half_day,
          data.from_date,
          data.to_date,
          data.reason,
          data.attachment,
          data.contact_during_leave,
          data.reporting_to,
          data.status,
          data.updated_by,
        ],
      );
    } else {
      result = await connection.query(
        `SELECT * FROM public.fn_insert_leave($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          data.user_id,
          data.leave_type,
          data.half_day,
          data.from_date,
          data.to_date,
          data.reason,
          data.attachment,
          data.contact_during_leave,
          data.reporting_to,
          data.status,
          data.created_by,
          data.updated_by,
        ],
      );
    }

    const leave = result.rows[0];
    if (leave?.id && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('volunteer_leaves', $1::bigint, $2::bigint)",
        [leave.id, orgId],
      );
    }

    if (leave.status === "approved") {
      await createAttendanceForLeave(
        Number(leave.user_id),
        formatDateOnly(leave.from_date)!,
        formatDateOnly(leave.to_date)!,
        leave.leave_type,
      );
    }

    await connection.query("COMMIT");
    res.status(HttpStatusCodes.CREATED).json({
      success: true,
      message: "Leave saved successfully",
      data: leave,
    });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error saving leave");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// PATCH /attendance/leaves/status
const updateLeaveStatus = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const parsed = leaveStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: parsed.error.message });
      return;
    }
    const { id, status, updated_by } = parsed.data;

    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const orgId = getActiveOrganizationId(req);
    const record = await connection.query(
      `SELECT * FROM public.fn_get_leave_record_dates($1)`,
      [id],
    );
    if (record.rows.length) {
      await assertMonthNotClosed(connection, String(record.rows[0].from_date), orgId);
      await assertMonthNotClosed(connection, String(record.rows[0].to_date), orgId);
    }

    const result = await connection.query(
      `SELECT * FROM public.fn_update_leave_status($1, $2, $3)`,
      [id, status, updated_by],
    );

    if (result.rows.length === 0) {
      await connection.query("ROLLBACK");
      transactionStarted = false;
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Leave record not found" });
      return;
    }

    const leave = result.rows[0];
    if (status === "approved") {
      await createAttendanceForLeave(
        Number(leave.user_id),
        formatDateOnly(leave.from_date)!,
        formatDateOnly(leave.to_date)!,
        leave.leave_type,
      );
    } else {
      await pool.query(
        `SELECT public.fn_delete_leave_attendance($1, $2::DATE, $3::DATE)`,
        [
          Number(leave.user_id),
          formatDateOnly(leave.from_date),
          formatDateOnly(leave.to_date),
        ],
      );
    }

    await connection.query("COMMIT");
    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: `Leave status updated to ${status}`,
      data: leave,
    });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error updating leave status");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// ─── Comp Off / OD ───────────────────────────────────────────

// GET /attendance/comp-od
const getCompOd = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const rawStatus = req.query.status ? String(req.query.status) : null;
    const userId = req.query.user_id ? Number(req.query.user_id) : null;
    const status =
      rawStatus && rawStatus !== "All Status" ? rawStatus.toLowerCase() : null;

    const result = await connection.query(
      `SELECT * FROM public.fn_get_comp_od($1, $2)`,
      [status, userId],
    );

    let rows = result.rows;
    const orgId = getActiveOrganizationId(req);
    if (orgId !== null) {
      rows = rows.filter(
        (r: any) => r.organization_id === undefined || r.organization_id === null || Number(r.organization_id) === orgId,
      );
    }

    const mapped = rows.map((row: any) => ({
      ...row,
      date_worked: row.date_worked
        ? toLocalYYYYMMDD(row.date_worked)
        : null,
      avail_comp_off_on: row.avail_comp_off_on
        ? toLocalYYYYMMDD(row.avail_comp_off_on)
        : null,
    }));

    res.status(HttpStatusCodes.OK).json({ success: true, data: mapped });
  } catch (error: any) {
    logger.error({ error }, "Error fetching comp-od");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// POST /attendance/comp-od
const saveCompOd = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const parsed = compOdSaveSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: parsed.error.message });
      return;
    }
    const data = parsed.data;
    const orgId = getActiveOrganizationId(req);

    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    await assertMonthNotClosed(connection, String(data.avail_comp_off_on), orgId);

    const userCheck = await connection.query(
      `SELECT * FROM public.fn_get_active_user_by_id($1)`,
      [data.user_id],
    );
    if (userCheck.rows.length === 0) throw new Error("User not found or inactive");

    let result;
    if (data.id) {
      result = await connection.query(
        `SELECT * FROM public.fn_update_comp_od($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          data.id,
          data.user_id,
          data.request_type,
          data.date_worked,
          data.avail_comp_off_on,
          data.location_project,
          data.purpose_remarks,
          data.status,
          data.updated_by,
        ],
      );
    } else {
      result = await connection.query(
        `SELECT * FROM public.fn_insert_comp_od($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          data.user_id,
          data.request_type,
          data.date_worked,
          data.avail_comp_off_on,
          data.location_project,
          data.purpose_remarks,
          data.status,
          data.created_by,
          data.updated_by,
        ],
      );
    }

    const reqVal = result.rows[0];
    if (reqVal?.id && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('volunteer_comp_od_requests', $1::bigint, $2::bigint)",
        [reqVal.id, orgId],
      );
    }

    if (reqVal && reqVal.status === "approved") {
      if (reqVal.request_type === "On Duty (OD)" && reqVal.date_worked) {
        await markOdAttendance(
          reqVal.user_id,
          reqVal.date_worked,
          "On Duty (OD)",
        );
      } else if (
        reqVal.request_type === "Compensatory Off" &&
        reqVal.avail_comp_off_on
      ) {
        await markOdAttendance(
          reqVal.user_id,
          reqVal.avail_comp_off_on,
          "Comp Off",
          "leave",
        );
      }
    }

    await connection.query("COMMIT");
    res.status(HttpStatusCodes.CREATED).json({
      success: true,
      message: "Comp Off/OD request saved",
      data: reqVal,
    });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error saving comp-od");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// PATCH /attendance/comp-od/:id/status
const updateCompOdStatus = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const id = Number(req.params.id);
    const parsed = compOdStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: parsed.error.message });
      return;
    }
    const { status, updated_by } = parsed.data;

    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const orgId = getActiveOrganizationId(req);
    const record = await connection.query(
      `SELECT * FROM public.fn_get_comp_od_record_date($1)`,
      [id],
    );
    if (record.rows.length) {
      await assertMonthNotClosed(connection, String(record.rows[0].avail_comp_off_on), orgId);
    }

    const result = await connection.query(
      `SELECT * FROM public.fn_update_comp_od_status($1, $2, $3)`,
      [id, status, updated_by],
    );

    if (result.rows.length === 0) {
      await connection.query("ROLLBACK");
      transactionStarted = false;
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Request not found" });
      return;
    }

    const reqVal = result.rows[0];
    if (status === "approved") {
      if (reqVal.request_type === "On Duty (OD)" && reqVal.date_worked) {
        await markOdAttendance(
          Number(reqVal.user_id),
          reqVal.date_worked,
          "On Duty (OD)",
        );
      } else if (
        reqVal.request_type === "Compensatory Off" &&
        reqVal.avail_comp_off_on
      ) {
        await markOdAttendance(
          Number(reqVal.user_id),
          reqVal.avail_comp_off_on,
          "Comp Off",
          "leave",
        );
      }
    } else {
      if (reqVal.request_type === "On Duty (OD)" && reqVal.date_worked) {
        await pool.query(
          `SELECT public.fn_delete_od_attendance($1, $2::DATE)`,
          [
            Number(reqVal.user_id),
            toLocalYYYYMMDD(reqVal.date_worked),
          ],
        );
      } else if (
        reqVal.request_type === "Compensatory Off" &&
        reqVal.avail_comp_off_on
      ) {
        await pool.query(
          `SELECT public.fn_delete_od_attendance($1, $2::DATE)`,
          [
            Number(reqVal.user_id),
            toLocalYYYYMMDD(reqVal.avail_comp_off_on),
          ],
        );
      }
    }

    await connection.query("COMMIT");
    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: `Status updated to ${status}`,
      data: reqVal,
    });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error updating comp-od status");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// ─── Shifts ──────────────────────────────────────────────────

// GET /attendance/shifts
const getShifts = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_shifts($1)`,
      [orgId]
    );
    const rows = result.rows;

    res.status(HttpStatusCodes.OK).json({ success: true, data: rows });
  } catch (error: any) {
    logger.error({ error }, "Error fetching shifts");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// POST /attendance/shifts
const saveShift = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const parsed = shiftSaveSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: parsed.error.message });
      return;
    }
    const { id, shift_name, start_time, end_time, is_flexible } = parsed.data;

    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    let result;
    if (id) {
      result = await connection.query(
        `SELECT * FROM public.fn_update_shift($1, $2, $3, $4, $5)`,
        [id, shift_name, start_time, end_time, is_flexible],
      );
      if (!result.rows.length) {
        await connection.query("ROLLBACK");
        transactionStarted = false;
        res
          .status(HttpStatusCodes.NOT_FOUND)
          .json({ success: false, message: "Shift not found" });
        return;
      }
    } else {
      result = await connection.query(
        `SELECT * FROM public.fn_insert_shift($1, $2, $3, $4)`,
        [shift_name, start_time, end_time, is_flexible],
      );
    }

    const savedShift = result.rows[0];
    const orgId = getActiveOrganizationId(req);
    if (savedShift?.id && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('volunteer_shifts', $1::bigint, $2::bigint)",
        [savedShift.id, orgId],
      );
    }

    await connection.query("COMMIT");
    res
      .status(HttpStatusCodes.CREATED)
      .json({ success: true, data: savedShift });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error saving shift");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// DELETE /attendance/shifts/:id
const deleteShift = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const result = await connection.query(
      `SELECT * FROM public.fn_delete_shift($1)`,
      [Number(req.params.id)],
    );
    if (!result.rows.length) {
      await connection.query("ROLLBACK");
      transactionStarted = false;
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Shift not found" });
      return;
    }

    await connection.query("COMMIT");
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error deleting shift");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// ─── Shift Assignments ───────────────────────────────────────

// GET /attendance/shift-assignments
const getShiftAssignments = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_shift_assignments($1)`,
      [orgId]
    );

    const rows = result.rows;

    const mapped = rows.map((row: any) => ({
      ...row,
      effective_from: row.effective_from
        ? toLocalYYYYMMDD(row.effective_from)
        : null,
      effective_to: row.effective_to
        ? toLocalYYYYMMDD(row.effective_to)
        : null,
    }));

    res.status(HttpStatusCodes.OK).json({ success: true, data: mapped });
  } catch (error: any) {
    logger.error({ error }, "Error fetching shift assignments");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// POST /attendance/shift-assignments
const saveShiftAssignment = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const parsed = shiftAssignSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: JSON.stringify(parsed.error.issues) });
      return;
    }
    const {
      id,
      user_id,
      shift_id,
      effective_from,
      effective_to,
      created_by,
      updated_by,
    } = parsed.data;

    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    let result;
    if (id) {
      result = await connection.query(
        `SELECT * FROM public.fn_update_shift_assignment($1,$2,$3,$4,$5,$6)`,
        [
          id,
          user_id,
          shift_id,
          effective_from,
          effective_to,
          updated_by || created_by,
        ],
      );
      if (!result.rows.length) {
        await connection.query("ROLLBACK");
        transactionStarted = false;
        res
          .status(HttpStatusCodes.NOT_FOUND)
          .json({ success: false, message: "Shift assignment not found" });
        return;
      }
    } else {
      await connection.query(
        `SELECT public.fn_clear_user_shift_assignments($1)`,
        [user_id],
      );
      result = await connection.query(
        `SELECT * FROM public.fn_insert_shift_assignment($1,$2,$3,$4,$5,$6)`,
        [
          user_id,
          shift_id,
          effective_from,
          effective_to,
          created_by,
          created_by,
        ],
      );
    }

    const savedAssignment = result.rows[0];
    const orgId = getActiveOrganizationId(req);
    if (savedAssignment?.id && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('volunteer_shift_assignments', $1::bigint, $2::bigint)",
        [savedAssignment.id, orgId],
      );
    }

    await connection.query("COMMIT");
    res
      .status(HttpStatusCodes.CREATED)
      .json({ success: true, data: savedAssignment });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error saving shift assignment");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// DELETE /attendance/shift-assignments/:id
const deleteShiftAssignment = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const id = Number(req.params.id);
    if (!id) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Invalid shift assignment id" });
      return;
    }

    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const result = await connection.query(
      `SELECT * FROM public.fn_delete_shift_assignment($1)`,
      [id],
    );
    if (!result.rows.length) {
      await connection.query("ROLLBACK");
      transactionStarted = false;
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Shift assignment not found" });
      return;
    }

    await connection.query("COMMIT");
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error deleting shift assignment");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// ─── Holidays ────────────────────────────────────────────────

// GET /attendance/holidays
const getHolidays = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_holidays($1)`,
      [orgId],
    );
    const mapped = result.rows.map((row: any) => ({
      ...row,
      holiday_date: formatDateOnly(row.holiday_date),
      applicable_to: "All",
    }));
    res.status(HttpStatusCodes.OK).json({ success: true, data: mapped });
  } catch (error: any) {
    logger.error({ error }, "Error fetching holidays");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// POST /attendance/holidays
const saveHoliday = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const parsed = holidaySaveSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: parsed.error.message });
      return;
    }
    const { id, holiday_date, holiday_name, holiday_type } = parsed.data;
    const applicableTo = "All";

    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const orgId = getActiveOrganizationId(req);
    let result;
    if (id) {
      result = await connection.query(
        `SELECT * FROM public.fn_update_holiday($1,$2,$3,$4,$5,$6)`,
        [id, orgId, holiday_date, holiday_name, holiday_type, applicableTo],
      );
    } else {
      result = await connection.query(
        `SELECT * FROM public.fn_insert_holiday($1,$2,$3,$4,$5)`,
        [orgId, holiday_date, holiday_name, holiday_type, applicableTo],
      );
    }

    const savedHoliday = result.rows[0];

    await connection.query("COMMIT");
    res
      .status(HttpStatusCodes.CREATED)
      .json({ success: true, data: savedHoliday });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error saving holiday");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// DELETE /attendance/holidays/:id
const deleteHoliday = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const result = await connection.query(
      `SELECT * FROM public.fn_delete_holiday($1)`,
      [Number(req.params.id)],
    );
    if (!result.rows.length) {
      await connection.query("ROLLBACK");
      transactionStarted = false;
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Holiday not found" });
      return;
    }

    await connection.query("COMMIT");
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error deleting holiday");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// ─── Dashboard ───────────────────────────────────────────────

// GET /attendance/dashboard
const getDashboardMetrics = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const todayStr = toLocalYYYYMMDD(new Date());

    const orgId = getActiveOrganizationId(req);
    const [staffCountResult, attendanceResult, monthlyTrendResult] = await Promise.all([
      connection.query<{ count: string }>(
        `SELECT public.fn_get_active_staff_count($1) AS count`,
        [orgId]
      ),
      connection.query(
        `SELECT attendance_status, cnt FROM public.fn_get_today_attendance_counts($1::DATE, $2)`,
        [todayStr, orgId],
      ),
      connection.query(
        `SELECT * FROM public.fn_get_monthly_attendance_trend($1)`,
        [orgId]
      ),
    ]);

    const totalStaff = Number(staffCountResult.rows[0]?.count ?? 0);
    let presentToday = 0,
      absentToday = 0,
      onLeaveToday = 0,
      wfhToday = 0;

    for (const row of attendanceResult.rows) {
      const cnt = Number(row.cnt);
      switch (row.attendance_status) {
        case "full_day":
        case "half_day":
        case "first_half":
        case "second_half":
          presentToday += cnt;
          break;
        case "absent":
          absentToday += cnt;
          break;
        case "leave":
          onLeaveToday += cnt;
          break;
        case "wfh":
          wfhToday += cnt;
          break;
      }
    }

    // "Absent Today" = only those actually recorded as absent in DB.
    // "Not yet accounted" = totalStaff - (present + absent + leave + wfh)
    const notYetAccounted = Math.max(0, totalStaff - (presentToday + absentToday + onLeaveToday + wfhToday));

    // Today's attendance rate: present + WFH out of total active staff
    const attendanceRate =
      totalStaff > 0 ? Math.round(((presentToday + wfhToday) / totalStaff) * 100) : 0;

    const monthlyTrend = monthlyTrendResult.rows.map((row) => {
      const total = Number(row.total_cnt);
      const present = Number(row.present_cnt);
      return {
        month: String(row.month_label || ""),
        year: String(row.month_key || ""),
        rate: total > 0 ? Math.round((present / total) * 100) : 0,
      };
    });

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: {
        total_staff: totalStaff,
        present_today: presentToday,
        absent_today: absentToday,
        on_leave_today: onLeaveToday,
        wfh_today: wfhToday,
        not_yet_accounted: notYetAccounted,
        attendance_rate: attendanceRate,
        monthly_trend: monthlyTrend,
      },
    });
  } catch (error: any) {
    logger.error({ error }, "Error fetching dashboard metrics");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// POST /attendance/bulk-present
const bulkMarkPresent = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const todayStr = toLocalYYYYMMDD(new Date());
    const orgId = getActiveOrganizationId(req);
    await assertMonthNotClosed(connection, todayStr, orgId);
    
    const createdBy = Number((req as any).user?.id || 1) || 1;
    await connection.query(`SELECT public.fn_bulk_mark_present($1, $2::DATE, $3)`, [
      orgId,
      todayStr,
      createdBy,
    ]);

    await connection.query("COMMIT");
    res.status(HttpStatusCodes.OK).json({
      success: true,
      message:
        "Successfully marked bulk attendance present for all active members",
    });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error bulk marking present");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// ─── Reports ─────────────────────────────────────────────────

// GET /attendance/reports
const getReports = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const month = req.query.month ? Number(req.query.month) : null;
    const year = req.query.year ? Number(req.query.year) : null;
    const dept = req.query.department ? String(req.query.department) : null;

    const orgId = getActiveOrganizationId(req);
    if (month && year) {
      await connection.query(`SELECT public.fn_autofill_absent_days($1, $2, $3)`, [orgId, month, year]);
    }
    const usersResult = await connection.query(
      `SELECT * FROM public.fn_get_active_users($1, $2)`,
      [dept, orgId],
    );

    const roleFilter = req.query.role ? String(req.query.role).toLowerCase() : null;
    const filteredUsers = roleFilter
      ? usersResult.rows.filter((u: any) => {
        const effectiveRole = String(
          u.role_name || u.role || u.designation || u.user_role || u.role_label || '',
        ).toLowerCase();
        return effectiveRole.includes(roleFilter);
      })
      : usersResult.rows;

    const reportRows = await Promise.all(
      filteredUsers.map(async (u: any) => {
        const attRes = await pool.query(
          `SELECT * FROM public.fn_get_user_attendance_stats($1, $2, $3)`,
          [u.id, month, year],
        );

        let present = 0,
          absent = 0,
          leave = 0,
          wfh = 0,
          totalHrs = 0;
        for (const r of attRes.rows) {
          switch (r.attendance_status) {
            case "full_day":
            case "half_day":
            case "first_half":
            case "second_half":
              present++;
              if (r.in_time && r.out_time) {
                const inParts = r.in_time.split(":").map(Number);
                const outParts = r.out_time.split(":").map(Number);
                if (inParts.length >= 2 && outParts.length >= 2) {
                  let diff =
                    outParts[0] +
                    outParts[1] / 60 -
                    (inParts[0] + inParts[1] / 60);
                  if (diff < 0) diff += 24;
                  totalHrs += diff;
                }
              }
              break;
            case "absent":
              absent++;
              break;
            case "leave":
              leave++;
              break;
            case "wfh":
              wfh++;
              break;
          }
        }

        const workingDays = present + absent + leave + wfh;
        const attRate =
          present + absent > 0
            ? Math.round((present / (present + absent)) * 100)
            : 0;
        const avgHours =
          present > 0 ? Number((totalHrs / present).toFixed(1)) : 0;

        return {
          id: u.id,
          name: u.name,
          role:
            u.role_name ||
            u.role ||
            u.designation ||
            u.user_role ||
            u.role_label ||
            "Volunteer",
          working_days: workingDays || 22,
          present,
          absent,
          leave,
          wfh,
          attendance_rate: `${attRate || 100}%`,
          avg_hours: `${avgHours || 8.0}h`,
        };
      }),
    );

    res.status(HttpStatusCodes.OK).json({ success: true, data: reportRows });
  } catch (error: any) {
    logger.error({ error }, "Error fetching reports");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// ─── Overtime ────────────────────────────────────────────────

// GET /overtime/my
const getMyOvertime = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const currentUser = (req as any).user;
    const isAdmin = await isUserAdmin(connection, req);
    const userId = !isAdmin ? (currentUser?.id ? Number(currentUser.id) : null) : (req.query.user_id ? Number(req.query.user_id) : null);
    const status = req.query.status ? String(req.query.status) : null;
    const orgId = getActiveOrganizationId(req);

    const result = await connection.query(
      `SELECT * FROM public.fn_get_overtime($1, $2, $3)`,
      [userId, status, orgId],
    );

    let rows = result.rows;
    if (orgId !== null) {
      rows = rows.filter(
        (r: any) => r.organization_id === undefined || r.organization_id === null || Number(r.organization_id) === orgId,
      );
    }

    const mapped = rows.map((row: any) => ({
      ...row,
      ot_date: row.ot_date
        ? toLocalYYYYMMDD(row.ot_date)
        : null,
      in_time: row.in_time ? row.in_time.slice(0, 5) : row.in_time,
      out_time: row.out_time ? row.out_time.slice(0, 5) : row.out_time,
      expected_out_time: row.expected_out_time
        ? row.expected_out_time.slice(0, 5)
        : row.expected_out_time,
    }));

    res.status(HttpStatusCodes.OK).json({ success: true, data: mapped });
  } catch (error: any) {
    logger.error({ error }, "Error fetching my overtime");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// GET /overtime/pending
const getPendingOvertime = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const result = await connection.query(
      `SELECT * FROM public.fn_get_pending_overtime()`,
    );

    let rows = result.rows;
    const orgId = getActiveOrganizationId(req);
    if (orgId !== null) {
      rows = rows.filter(
        (r: any) => r.organization_id === undefined || r.organization_id === null || Number(r.organization_id) === orgId,
      );
    }

    const mapped = rows.map((row: any) => ({
      ...row,
      ot_date: row.ot_date
        ? toLocalYYYYMMDD(row.ot_date)
        : null,
      in_time: row.in_time ? row.in_time.slice(0, 5) : row.in_time,
      out_time: row.out_time ? row.out_time.slice(0, 5) : row.out_time,
      expected_out_time: row.expected_out_time
        ? row.expected_out_time.slice(0, 5)
        : row.expected_out_time,
    }));

    res.status(HttpStatusCodes.OK).json({ success: true, data: mapped });
  } catch (error: any) {
    logger.error({ error }, "Error fetching pending overtime");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// POST /overtime
const saveOvertime = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const parsed = overtimeSaveSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: parsed.error.message });
      return;
    }
    const data = parsed.data;
    const orgId = getActiveOrganizationId(req);

    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    await assertMonthNotClosed(connection, String(data.ot_date), orgId);

    let result;
    if (data.id) {
      result = await connection.query(
        `SELECT * FROM public.fn_update_overtime($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          data.id,
          data.user_id,
          data.ot_date,
          data.in_time,
          data.out_time,
          data.expected_out_time,
          data.ot_hours,
          data.reason,
          data.status,
          data.updated_by,
        ],
      );
    } else {
      result = await connection.query(
        `SELECT * FROM public.fn_insert_overtime($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          data.user_id,
          data.ot_date,
          data.in_time,
          data.out_time,
          data.expected_out_time,
          data.ot_hours,
          data.reason,
          data.status,
          data.created_by,
          data.updated_by,
        ],
      );
    }

    const savedOt = result.rows[0];
    if (savedOt?.id && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('volunteer_overtime', $1::bigint, $2::bigint)",
        [savedOt.id, orgId],
      );
    }

    await connection.query("COMMIT");

    if (result.rows.length) {
      res.status(HttpStatusCodes.CREATED).json({
        success: true,
        message: "Overtime record submitted",
        data: result.rows[0],
      });
    } else {
      res
        .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
        .json({ success: false, message: "Failed to save overtime record" });
    }
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error saving overtime");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// POST /overtime/approve
const approveOvertime = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const { id, updated_by } = req.body;
    if (!id) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "OT record ID is required" });
      return;
    }

    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const orgId = getActiveOrganizationId(req);
    const otCheck = await connection.query(
      `SELECT * FROM public.fn_get_overtime_record_date($1)`,
      [id],
    );
    if (otCheck.rows.length) {
      await assertMonthNotClosed(connection, String(otCheck.rows[0].ot_date), orgId);
    }

    const result = await connection.query(
      `SELECT * FROM public.fn_update_overtime_status($1, $2, $3)`,
      [id, "approved", updated_by],
    );

    if (result.rows.length === 0) {
      await connection.query("ROLLBACK");
      transactionStarted = false;
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "OT record not found" });
      return;
    }

    const otRecord = result.rows[0];
    if (otRecord.ot_hours) {
      await connection.query(
        `SELECT * FROM public.fn_create_compoff_from_ot($1, $2, $3, $4)`,
        [otRecord.user_id, otRecord.ot_date, otRecord.ot_hours, updated_by],
      );
    }

    await connection.query("COMMIT");
    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Overtime approved and comp-off credit created",
      data: otRecord,
    });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error approving overtime");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// POST /overtime/reject
const rejectOvertime = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const parsed = overtimeApprovalSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: parsed.error.message });
      return;
    }
    const { id, status, rejection_note, updated_by } = parsed.data;

    if (status === "rejected" && !rejection_note) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Rejection note is required" });
      return;
    }

    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const result = await connection.query(
      `SELECT * FROM public.fn_update_overtime_status_with_note($1, $2, $3, $4)`,
      [id, status, rejection_note || null, updated_by],
    );

    if (result.rows.length === 0) {
      await connection.query("ROLLBACK");
      transactionStarted = false;
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "OT record not found" });
      return;
    }

    await connection.query("COMMIT");
    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: `Overtime ${status}`,
      data: result.rows[0],
    });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error rejecting overtime");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// ─── Salary Management ────────────────────────────────────────

// GET /salary/settings
const getSalarySettings = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const settingsResult = await connection.query(
      "SELECT * FROM public.fn_get_salary_settings($1)",
      [orgId],
    );
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: settingsResult.rows[0] || null });
  } catch (error: any) {
    logger.error({ error }, "Error fetching salary settings");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// Internal helper to compute and save monthly payroll
const internalCalculateMonthlyPayroll = async (
  month: string,
  orgId: number | null,
  userIdExecuting: number = 1,
): Promise<{ processed: any[]; skipped: number }> => {
  let connection: PoolClient | undefined;
  try {
    const [salarySettingsResult, attendanceSettingsResult, shiftAssignmentsResult, existingSalariesResult] = await Promise.all([
      pool.query("SELECT * FROM public.fn_get_salary_settings($1)", [orgId]),
      pool.query("SELECT * FROM public.fn_get_attendance_settings($1)", [orgId]),
      pool.query("SELECT * FROM public.fn_get_shift_assignments($1)", [orgId]),
      pool.query("SELECT * FROM public.fn_get_salaries_by_month($1, $2)", [month, orgId])
    ]);

    let usersResult;
    try {
      usersResult = await pool.query(
        "SELECT * FROM public.fn_get_users_for_salary_calculation_with_assignments($1, $2)",
        [orgId, month],
      );
    } catch (error: any) {
      if (error?.code !== "42883") throw error;
      usersResult = await pool.query(
        "SELECT * FROM public.fn_get_users_for_salary_calculation($1)",
        [orgId],
      );
    }

    const salarySettings = salarySettingsResult.rows[0] || {};
    const attendanceSettings = attendanceSettingsResult.rows[0] || {};
    const shiftAssignments = shiftAssignmentsResult.rows;
    const existingSalaries = existingSalariesResult.rows;
    const activeUsers = usersResult.rows;

    let skippedPaidCount = 0;
    const usersToProcess = activeUsers.filter((u: any) => {
      const uId = Number(u.id || u.user_id);
      if (!uId || isNaN(uId)) return false;
      const existing = existingSalaries.find((es: any) => Number(es.user_id) === uId);
      if (existing && existing.status === 'paid') {
        skippedPaidCount++;
        return false;
      }
      return true;
    });

    const parseTimeToMinutes = (timeString: string) => {
      if (!timeString) return 0;
      const [hours, minutes] = timeString.split(":").map(Number);
      return (hours ?? 0) * 60 + (minutes ?? 0);
    };

    const processedSalaries: any[] = [];

    for (const user of usersToProcess) {
      connection = await pool.connect();
      try {
        const userId = Number(user.id || user.user_id);
        if (!userId || isNaN(userId)) continue;

        const userShift = shiftAssignments.find(s => Number(s.user_id) === userId);
        const effectiveStartTime = userShift?.start_time || attendanceSettings.office_start_time || "09:30";
        const scheduledStartMinutes = parseTimeToMinutes(effectiveStartTime);
        const graceMinutes = attendanceSettings.grace_period_mins != null ? Number(attendanceSettings.grace_period_mins) : 15;
        const lateLimitMinutes = scheduledStartMinutes + graceMinutes;

        const existingSalaryRecord = existingSalaries.find(s => Number(s.user_id) === userId);
        const tdsAmountRaw = existingSalaryRecord ? existingSalaryRecord.tds_amount : null;
        const tdsAmount = Number(tdsAmountRaw || 0);

        let userType = String(user.salary_user_type || "").toLowerCase();
        if (!["staff", "daily_wage", "volunteer"].includes(userType)) {
          userType = "staff";
          const roleName = (user.role_name || "Member").toLowerCase();
          if (roleName.includes("volunteer")) userType = "volunteer";
          else if (
            roleName.includes("worker") ||
            roleName.includes("field") ||
            roleName.includes("daily") ||
            roleName.includes("wage")
          )
            userType = "daily_wage";
        }

        const attendanceRecordsResult = await connection.query(
          `SELECT attendance_status, in_time, attendance_date
           FROM public.fn_get_attendance_for_salary_month($1, $2)`,
          [userId, month],
        );
        const overtimeResult = await connection.query(
          `SELECT public.fn_get_approved_overtime_hours($1, $2) as ot_hours`,
          [userId, month],
        );
        const holidayResult = await connection.query(
          `SELECT holiday_date FROM public.fn_get_holiday_dates_for_month($1)`,
          [month],
        );
        const approvedPaidLeaveDates = await getApprovedPaidLeaveDates(
          connection,
          userId,
          month,
        );

        const applicableHolidayDates = new Set<string>();
        for (const h of holidayResult.rows) {
          const date = formatDateOnly(h.holiday_date);
          if (date) applicableHolidayDates.add(date);
        }

        const weeklyOffSetting = attendanceSettings.weekly_off || "Saturday & Sunday";
        const offDays = weeklyOffSetting.toLowerCase();
        const checkSaturday = offDays.includes("saturday");
        const checkSunday = offDays.includes("sunday");

        const attendanceRecords = attendanceRecordsResult.rows;
        let presentDays = 0,
          absentDays = 0,
          leaveDays = 0,
          wfhDays = 0,
          lateDaysCount = 0;
        let paidHolidayDays = 0;
        let approvedPaidLeaveDays = 0;
        const holidayDatesWithAttendance = new Set<string>();
        const approvedPaidLeaveDatesWithAttendance = new Set<string>();

        attendanceRecords.forEach((attendanceRecord) => {
          const attendanceStatus = attendanceRecord.attendance_status;
          const recordDateStr = formatDateOnly(
            attendanceRecord.attendance_date,
          );
          const isHoliday = recordDateStr
            ? applicableHolidayDates.has(recordDateStr)
            : false;
          const isApprovedPaidLeave = recordDateStr
            ? approvedPaidLeaveDates.has(recordDateStr)
            : false;

          let isWeekend = false;
          if (recordDateStr) {
            const recDate = new Date(recordDateStr);
            const dayOfWeek = recDate.getDay();
            isWeekend = (dayOfWeek === 0 && checkSunday) || (dayOfWeek === 6 && checkSaturday);
          }

          if (isHoliday && recordDateStr)
            holidayDatesWithAttendance.add(recordDateStr);

          if (attendanceStatus === "full_day" || attendanceStatus === "wfh") {
            presentDays += 1.0;
            if (attendanceStatus === "wfh") wfhDays += 1.0;
          } else if (
            ["half_day", "first_half", "second_half"].includes(attendanceStatus)
          ) {
            presentDays += 0.5;
            if (isHoliday) paidHolidayDays += 0.5;
            else if (!isWeekend) absentDays += 0.5;
          } else if (attendanceStatus === "absent") {
            if (isHoliday) paidHolidayDays += 1.0;
            else if (!isWeekend) absentDays += 1.0;
          } else if (attendanceStatus === "leave") {
            if (isHoliday) paidHolidayDays += 1.0;
            else if (isApprovedPaidLeave) {
              leaveDays += 1.0;
              approvedPaidLeaveDays += 1.0;
              if (recordDateStr)
                approvedPaidLeaveDatesWithAttendance.add(recordDateStr);
            } else if (!isWeekend) absentDays += 1.0;
          }
          if (!isHoliday && !isWeekend && attendanceRecord.in_time) {
            const clockInMinutes = parseTimeToMinutes(
              attendanceRecord.in_time.slice(0, 5),
            );
            if (clockInMinutes > lateLimitMinutes) lateDaysCount += 1;
          }
        });

        const todayStr = formatDateOnly(new Date());
        applicableHolidayDates.forEach((dateStr) => {
          if (
            todayStr &&
            dateStr <= todayStr &&
            !holidayDatesWithAttendance.has(dateStr)
          ) {
            paidHolidayDays += 1.0;
          }
        });
        approvedPaidLeaveDates.forEach((dateStr) => {
          if (
            todayStr &&
            dateStr <= todayStr &&
            !applicableHolidayDates.has(dateStr) &&
            !approvedPaidLeaveDatesWithAttendance.has(dateStr)
          ) {
            leaveDays += 1.0;
            approvedPaidLeaveDays += 1.0;
          }
        });

        const overtimeHours = Number(overtimeResult.rows[0]?.ot_hours || 0);

        let grossSalary = Number(user.base_gross);
        let basicPay = 0,
          hraAllowance = 0,
          transportAllowance = 0,
          medicalAllowance = 0,
          specialAllowance = 0;
        let overtimePay = 0,
          absentDeduction = 0,
          lateDeduction = 0;
        let pfEmployee = 0,
          professionalTax = 0;
        const esiEmployee = 0;
        let pfEmployer = 0,
          totalDeductions = 0,
          netPay = 0,
          costToCompany = 0;
        const esiEmployer = 0;
        const [yearStr, monthStr] = month.split("-");
        const year = Number(yearStr);
        const monthNum = Number(monthStr);
        const calendarDays = new Date(year, monthNum, 0).getDate();

        let weekendsCount = 0;
        for (let d = 1; d <= calendarDays; d++) {
          const date = new Date(year, monthNum - 1, d);
          const dayOfWeek = date.getDay();
          if ((dayOfWeek === 0 && checkSunday) || (dayOfWeek === 6 && checkSaturday)) {
            weekendsCount++;
          }
        }

        let holidayCount = 0;
        applicableHolidayDates.forEach((dateStr) => {
          const date = new Date(dateStr);
          const dayOfWeek = date.getDay();
          const isWeekend = (dayOfWeek === 0 && checkSunday) || (dayOfWeek === 6 && checkSaturday);
          if (!isWeekend) {
            holidayCount++;
          }
        });

        const workingDaysLimit = Math.max(calendarDays - weekendsCount - holidayCount, 1);

        if (userType === "staff") {
          const assignedBaseSalary = Math.max(0, grossSalary);
          basicPay = Number(
            (
              (assignedBaseSalary * Number(salarySettings.basic_pct || 40)) /
              100
            ).toFixed(2),
          );
          hraAllowance = Number(
            (
              (assignedBaseSalary * Number(salarySettings.hra_pct || 20)) /
              100
            ).toFixed(2),
          );

          if (user.assignment_id) {
            transportAllowance = Number(user.transport_allowance || 0);
            medicalAllowance = Number(user.medical_allowance || 0);
            specialAllowance = Number(user.special_allowance || 0);
          } else {
            transportAllowance = Number(salarySettings.transport_allowance || 0);
            medicalAllowance = Number(salarySettings.medical_allowance || 0);
            specialAllowance = Number(salarySettings.special_allowance || 0);
          }

          grossSalary = Number(
            (
              assignedBaseSalary +
              transportAllowance +
              medicalAllowance +
              specialAllowance
            ).toFixed(2),
          );

          const staffOvertimeRate =
            Number(user.overtime_rate) > 0
              ? Number(user.overtime_rate)
              : Number(salarySettings.overtime_rate || 0);
          overtimePay = Number((overtimeHours * staffOvertimeRate).toFixed(2));

          const perDayRate = grossSalary / workingDaysLimit;
          absentDeduction = Number((absentDays * perDayRate).toFixed(2));

          if (lateDaysCount > Number(salarySettings.late_allowed_days || 2)) {
            const deductibleLates =
              lateDaysCount - Number(salarySettings.late_allowed_days || 2);
            lateDeduction = Number(
              (
                deductibleLates * Number(salarySettings.late_deduction_fixed || 100)
              ).toFixed(2),
            );
          }

          const pfBasisAmount = salarySettings.apply_pf_on_basic
            ? basicPay
            : grossSalary;
          const staffPfApplicable = user.pf_applicable !== false;
          if (staffPfApplicable) {
            pfEmployee = Number(
              (
                (pfBasisAmount * Number(salarySettings.pf_employee_pct || 12)) /
                100
              ).toFixed(2),
            );
            pfEmployer = Number(
              (
                (pfBasisAmount * Number(salarySettings.pf_employer_pct || 12)) /
                100
              ).toFixed(2),
            );
          }

          professionalTax =
            grossSalary > 10000 ? Number(salarySettings.professional_tax || 200) : 0;
          totalDeductions = Number(
            (
              absentDeduction +
              lateDeduction +
              pfEmployee +
              esiEmployee +
              professionalTax +
              tdsAmount
            ).toFixed(2)
          );
          netPay = Math.max(0, Number((grossSalary + overtimePay - totalDeductions).toFixed(2)));
          costToCompany = Number((grossSalary + overtimePay + pfEmployer + esiEmployer).toFixed(2));
        } else if (userType === "daily_wage") {
          const dailyRate =
            Number(user.base_gross) > 0
              ? Number(user.base_gross)
              : Number(salarySettings.daily_wage_rate || 500);
          const payableDays =
            presentDays + paidHolidayDays + approvedPaidLeaveDays;
          basicPay = Number((payableDays * dailyRate).toFixed(2));
          transportAllowance = Number(user.transport_allowance || 0);
          medicalAllowance = Number(user.medical_allowance || 0);
          specialAllowance = Number(user.special_allowance || 0);
          grossSalary = Number(
            (
              basicPay +
              transportAllowance +
              medicalAllowance +
              specialAllowance
            ).toFixed(2),
          );
          const dailyWageOvertimeRate =
            Number(user.overtime_rate) > 0
              ? Number(user.overtime_rate)
              : Number(salarySettings.daily_wage_ot_rate || 75);
          overtimePay = Number(
            (overtimeHours * dailyWageOvertimeRate).toFixed(2),
          );
          totalDeductions = Number((esiEmployee + tdsAmount).toFixed(2));
          netPay = Math.max(0, Number((grossSalary + overtimePay - totalDeductions).toFixed(2)));
          costToCompany = Number((grossSalary + overtimePay + esiEmployer).toFixed(2));
        } else if (userType === "volunteer") {
          const stipendRate =
            Number(user.base_gross) > 0
              ? Number(user.base_gross)
              : Number(salarySettings.vol_stipend_rate || 8000);
          transportAllowance = Number(user.transport_allowance || 0);
          medicalAllowance = Number(user.medical_allowance || 0);
          specialAllowance = Number(user.special_allowance || 0);
          grossSalary = Number(
            (
              stipendRate +
              transportAllowance +
              medicalAllowance +
              specialAllowance
            ).toFixed(2),
          );
          basicPay = stipendRate;
          const volunteerOvertimeRate =
            Number(user.overtime_rate) > 0
              ? Number(user.overtime_rate)
              : Number(salarySettings.overtime_rate || 0);
          overtimePay = Number(
            (overtimeHours * volunteerOvertimeRate).toFixed(2),
          );
          absentDeduction = Number(
            (absentDays * (stipendRate / workingDaysLimit)).toFixed(2),
          );
          const volunteerPfApplicable =
            user.pf_applicable === null || user.pf_applicable === undefined
              ? !salarySettings.exclude_volunteers_pf_esi
              : Boolean(user.pf_applicable);
          if (volunteerPfApplicable) {
            pfEmployee = Number(
              (
                (stipendRate * Number(salarySettings.pf_employee_pct || 12)) /
                100
              ).toFixed(2),
            );
            pfEmployer = Number(
              (
                (stipendRate * Number(salarySettings.pf_employer_pct || 12)) /
                100
              ).toFixed(2),
            );
          }
          totalDeductions = Number((absentDeduction + pfEmployee + tdsAmount).toFixed(2));
          netPay = Math.max(0, Number((grossSalary + overtimePay - totalDeductions).toFixed(2)));
          costToCompany = Number((grossSalary + overtimePay + pfEmployer).toFixed(2));
        }

        const salaryUpsertResult = await connection.query(
          `SELECT * FROM public.fn_upsert_salary_record($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29)`,
          [
            userId,
            month,
            userType,
            presentDays,
            absentDays,
            leaveDays,
            lateDaysCount,
            wfhDays,
            workingDaysLimit,
            grossSalary,
            basicPay,
            hraAllowance,
            transportAllowance,
            medicalAllowance,
            specialAllowance,
            overtimeHours,
            overtimePay,
            absentDeduction,
            lateDeduction,
            pfEmployee,
            esiEmployee,
            professionalTax,
            tdsAmountRaw,
            totalDeductions,
            netPay,
            pfEmployer,
            esiEmployer,
            costToCompany,
            userIdExecuting,
          ],
        );

        processedSalaries.push({
          ...salaryUpsertResult.rows[0],
          overtime_hours: Number(
            salaryUpsertResult.rows[0]?.overtime_hours ?? 0,
          ),
          gross_salary: Number(salaryUpsertResult.rows[0]?.gross_salary ?? 0),
          total_deductions: Number(
            salaryUpsertResult.rows[0]?.total_deductions ?? 0,
          ),
          net_pay: Number(salaryUpsertResult.rows[0]?.net_pay ?? 0),
        });
      } finally {
        connection.release();
        connection = undefined;
      }
    }

    return { processed: processedSalaries, skipped: skippedPaidCount };
  } finally {
    connection?.release();
  }
};

// POST /salary/settings
const saveSalarySettings = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const isAdmin = await isUserAdmin(pool, req);
    if (!isAdmin) {
      res.status(HttpStatusCodes.FORBIDDEN).json({ success: false, message: "Access denied. Only administrators can modify salary settings." });
      return;
    }

    const salarySettingsData = req.body;

    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const orgId = getActiveOrganizationId(req);
    const updateResult = await connection.query(
      `SELECT * FROM public.fn_save_salary_settings($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28)`,
      [
        orgId,
        salarySettingsData.basic_pct,
        salarySettingsData.hra_pct,
        salarySettingsData.transport_allowance,
        salarySettingsData.medical_allowance,
        salarySettingsData.special_allowance,
        salarySettingsData.overtime_rate,
        salarySettingsData.absent_deduction_basis,
        salarySettingsData.half_day_deduction,
        salarySettingsData.late_deduction_fixed,
        salarySettingsData.late_allowed_days,
        salarySettingsData.pf_employee_pct,
        salarySettingsData.pf_employer_pct,
        salarySettingsData.professional_tax,
        toBooleanOrNull(salarySettingsData.apply_pf_on_basic),
        toBooleanOrNull(salarySettingsData.exclude_volunteers_pf_esi),
        toBooleanOrNull(salarySettingsData.auto_generate_slip),
        toBooleanOrNull(salarySettingsData.email_slip),
        salarySettingsData.daily_wage_rate,
        salarySettingsData.daily_wage_ot_rate,
        salarySettingsData.daily_wage_weekly_off,
        toBooleanOrNull(salarySettingsData.daily_wage_apply_esi),
        toBooleanOrNull(salarySettingsData.daily_wage_allow_override),
        salarySettingsData.vol_stipend_rate,
        salarySettingsData.vol_stipend_deduction_basis,
        salarySettingsData.vol_stipend_deduction_fixed,
        salarySettingsData.vol_stipend_pay_date,
        toBooleanOrNull(salarySettingsData.vol_stipend_send_receipt),
      ],
    );

    const savedSettings = updateResult.rows[0];
    if (savedSettings?.id && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('volunteer_salary_settings', $1::bigint, $2::bigint)",
        [savedSettings.id, orgId],
      );
    }

    await connection.query("COMMIT");
    res.status(HttpStatusCodes.CREATED).json({
      success: true,
      message: "Salary settings saved successfully",
      data: savedSettings,
    });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error saving salary settings");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// POST /salary/calculate
const calculateMonthlySalary = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const currentUser = (req as any).user;
    const isAdmin = await isUserAdmin(pool, req);
    if (!isAdmin) {
      res.status(HttpStatusCodes.FORBIDDEN).json({ success: false, message: "Access denied. Only administrators can calculate monthly salaries." });
      return;
    }

    const { month } = req.body;
    const orgId = getActiveOrganizationId(req);
    const result = await internalCalculateMonthlyPayroll(month, orgId, currentUser?.id || 1);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: `Monthly payroll calculated successfully${result.skipped > 0 ? `. ${result.skipped} record(s) already paid and skipped.` : ''}`,
      count: result.processed.length,
      skipped: result.skipped,
      data: result.processed,
    });
  } catch (error: any) {
    logger.error({ error }, "Error calculating monthly salary");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  }
};

// GET /salary/payroll
const getMonthlyPayroll = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const { month, type, status, search } = req.query;

    let normalizedType = null;
    if (type && type !== "All Types" && type !== "All") {
      const tempType = type.toString().toLowerCase();
      if (tempType.includes("fixed") || tempType.includes("staff"))
        normalizedType = "staff";
      else if (
        tempType.includes("daily") ||
        tempType.includes("wage") ||
        tempType.includes("worker")
      )
        normalizedType = "daily_wage";
      else if (tempType.includes("volunteer") || tempType.includes("stipend"))
        normalizedType = "volunteer";
    }

    let normalizedStatus = null;
    if (status && status !== "All Status" && status !== "All") {
      normalizedStatus = status.toString().toLowerCase();
    }

    const orgId = getActiveOrganizationId(req);
    const targetMonth = month ? String(month) : new Date().toISOString().slice(0, 7);

    let payrollResult = await connection.query(
      "SELECT * FROM public.fn_get_monthly_payroll($1, $2, $3, $4, $5)",
      [targetMonth, normalizedType, normalizedStatus, search || null, orgId],
    );

    // If no payroll records exist for this month yet, auto-calculate so users are immediately available across all tabs!
    if (payrollResult.rows.length === 0 && !normalizedType && !normalizedStatus && (!search || String(search).trim() === "")) {
      if (connection) {
        connection.release();
        connection = undefined;
      }
      const currentUser = (req as any).user;
      await internalCalculateMonthlyPayroll(targetMonth, orgId, currentUser?.id || 1);

      connection = await pool.connect();
      payrollResult = await connection.query(
        "SELECT * FROM public.fn_get_monthly_payroll($1, $2, $3, $4, $5)",
        [targetMonth, normalizedType, normalizedStatus, search || null, orgId],
      );
    }

    const currentUser = (req as any).user;
    const isAdmin = await isUserAdmin(connection, req);

    let rows = payrollResult.rows;
    if (!isAdmin && currentUser?.id) {
      rows = rows.filter((r: any) => Number(r.user_id) === Number(currentUser.id));
    }

    const mappedPayrollRecords = rows.map(
      (salaryRecord: any) => ({
        ...salaryRecord,
        overtime_hours: Number(salaryRecord.overtime_hours ?? 0),
        overtime_pay: Number(salaryRecord.overtime_pay ?? 0),
        gross_salary: Number(salaryRecord.gross_salary ?? 0),
        basic_pay: Number(salaryRecord.basic_pay ?? 0),
        hra: Number(salaryRecord.hra ?? 0),
        transport_allowance: Number(salaryRecord.transport_allowance ?? 0),
        medical_allowance: Number(salaryRecord.medical_allowance ?? 0),
        special_allowance: Number(salaryRecord.special_allowance ?? 0),
        absent_deduction: Number(salaryRecord.absent_deduction ?? 0),
        late_deduction: Number(salaryRecord.late_deduction ?? 0),
        pf_employee: Number(salaryRecord.pf_employee ?? 0),
        esi_employee: Number(salaryRecord.esi_employee ?? 0),
        professional_tax: Number(salaryRecord.professional_tax ?? 0),
        total_deductions: Number(salaryRecord.total_deductions ?? 0),
        net_pay: Number(salaryRecord.net_pay ?? 0),
        pf_employer: Number(salaryRecord.pf_employer ?? 0),
        esi_employer: Number(salaryRecord.esi_employer ?? 0),
        ctc: Number(salaryRecord.ctc ?? 0),
        present_days: Number(salaryRecord.present_days ?? 0),
        absent_days: Number(salaryRecord.absent_days ?? 0),
        leave_days: Number(salaryRecord.leave_days ?? 0),
        late_days: Number(salaryRecord.late_days ?? 0),
        wfh_days: Number(salaryRecord.wfh_days ?? 0),
        working_days: Number(salaryRecord.working_days ?? 0),
      }),
    );

    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: mappedPayrollRecords });
  } catch (error: any) {
    logger.error({ error }, "Error fetching monthly payroll");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// POST /salary/process
const processSalaries = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const currentUser = (req as any).user;
    const isAdmin = await isUserAdmin(pool, req);
    if (!isAdmin) {
      res.status(HttpStatusCodes.FORBIDDEN).json({ success: false, message: "Access denied. Only administrators can process salary disbursements." });
      return;
    }

    const { month, user_ids, payment_mode, payment_date } = req.body;
    const currentMonth = new Date().toISOString().slice(0, 7);
    if (month > currentMonth) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Cannot disburse salary for future months.",
      });
      return;
    }

    const processedPaymentDate =
      payment_date || toLocalYYYYMMDD(new Date());

    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    // Verify selected records exist, check for zero pay, already paid, and bank/UPI details
    const recordsCheckResult = await connection.query(
      `SELECT vs.user_id, vs.net_pay, vs.status, u.name as user_name,
              usa.bank_account_number, usa.ifsc_code, usa.upi_id
       FROM public.volunteer_salaries vs
       LEFT JOIN public.users u ON u.id = vs.user_id
       LEFT JOIN public.user_salary_assignments usa ON usa.user_id = vs.user_id
       WHERE vs.salary_month = $1 AND vs.user_id = ANY($2::BIGINT[])`,
      [month, user_ids]
    );

    const checkRows = recordsCheckResult.rows;
    if (checkRows.length === 0) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "No salary records found for the selected members in this month.",
      });
      return;
    }

    // Check for zero or negative net pay
    const zeroPayUsers = checkRows.filter((r: any) => Number(r.net_pay || 0) <= 0);
    if (zeroPayUsers.length > 0) {
      const names = zeroPayUsers.map((u: any) => u.user_name || `ID ${u.user_id}`).join(", ");
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: `Cannot disburse ₹0 net salary for: ${names}. Please deselect members with 0 payable salary.`,
      });
      return;
    }

    // Check for already paid users
    const alreadyPaid = checkRows.filter((r: any) => r.status === "paid");
    if (alreadyPaid.length > 0) {
      const names = alreadyPaid.map((u: any) => u.user_name || `ID ${u.user_id}`).join(", ");
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: `Salary is already marked as Paid for: ${names}.`,
      });
      return;
    }

    // Validate electronic payment methods
    const isBankMode = ["Bank Transfer", "NEFT", "RTGS"].includes(payment_mode);
    if (isBankMode) {
      const missingBank = checkRows.filter((r: any) => !r.bank_account_number || !r.ifsc_code);
      if (missingBank.length > 0) {
        const names = missingBank.map((u: any) => u.user_name || `ID ${u.user_id}`).join(", ");
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: `Missing Bank Account or IFSC details for: ${names}. Please configure their details in Salary Assignments or select Cash/Cheque.`,
        });
        return;
      }
    } else if (payment_mode === "UPI") {
      const missingUpi = checkRows.filter((r: any) => !r.upi_id);
      if (missingUpi.length > 0) {
        const names = missingUpi.map((u: any) => u.user_name || `ID ${u.user_id}`).join(", ");
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: `Missing UPI ID for: ${names}. Please configure their UPI ID in Salary Assignments or select another payment mode.`,
        });
        return;
      }
    }
    
    // Check NGO funds balance before processing
    const statsResult = await connection.query(
      `SELECT * FROM public.fn_get_ngo_funds_summary($1::bigint)`,
      [orgId],
    );
    const statsRow = statsResult.rows[0];
    const balance = Number(statsRow?.total_received_all_time || 0) - Number(statsRow?.total_spent_all_time || 0);
    
    // Calculate total net pay for selected users
    const netPayResult = await connection.query(
      `SELECT public.fn_get_pending_salary_total($1::VARCHAR, $2::BIGINT[]) AS total_net_pay`,
      [month, user_ids],
    );
    const totalNetPay = Number(netPayResult.rows[0]?.total_net_pay || 0);
    
    if (balance < totalNetPay) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: `Insufficient funds. Available balance: ₹${balance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}, Required: ₹${totalNetPay.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
      });
      return;
    }

    await connection.query("BEGIN");
    transactionStarted = true;

    const processResult = await connection.query(
      "SELECT * FROM public.fn_process_salaries($1, $2, $3, $4::DATE, $5, $6::BIGINT)",
      [
        month,
        user_ids,
        payment_mode,
        processedPaymentDate,
        (req as any).user?.id || 1,
        orgId,
      ],
    );

    if (orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_salary_distribution_org($1, $2, $3)",
        [orgId, month, user_ids],
      );
    }

    await connection.query("COMMIT");
    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: `${processResult.rows.length} salary records processed successfully`,
      data: processResult.rows,
    });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error processing salaries");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// GET /salary/ngo-fund-balance
const getNgoFundBalance = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const statsResult = await connection.query(
      `SELECT * FROM public.fn_get_ngo_funds_summary($1::bigint)`,
      [orgId],
    );
    const statsRow = statsResult.rows[0];
    const totalReceivedAllTime = Number(statsRow?.total_received_all_time || 0);
    const totalSpent = Number(statsRow?.total_spent_all_time || 0);
    const balance = totalReceivedAllTime - totalSpent;
    
    res.status(HttpStatusCodes.OK).json({ success: true, data: { balance } });
  } catch (error: any) {
    logger.error({ error }, "Error fetching NGO fund balance");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// GET /salary/history
const getSalaryHistory = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const { search, limit = 50 } = req.query;

    const currentUser = (req as any).user;
    const isAdmin = await isUserAdmin(connection, req);

    const orgId = getActiveOrganizationId(req);
    const historyResult = await connection.query(
      "SELECT * FROM public.fn_get_salary_history($1, $2, $3)",
      [orgId, search || null, Number(limit)],
    );

    let rows = historyResult.rows;
    if (!isAdmin && currentUser?.id) {
      rows = rows.filter((r: any) => Number(r.user_id) === Number(currentUser.id));
    }

    const mappedHistoryRecords = rows.map(
      (salaryRecord: any) => ({
        ...salaryRecord,
        overtime_hours: Number(salaryRecord.overtime_hours ?? 0),
        gross_salary: Number(salaryRecord.gross_salary ?? 0),
        total_deductions: Number(salaryRecord.total_deductions ?? 0),
        net_pay: Number(salaryRecord.net_pay ?? 0),
      }),
    );

    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: mappedHistoryRecords });
  } catch (error: any) {
    logger.error({ error }, "Error fetching salary history");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// ─── User Salary Components ──────────────────────────────────

// GET /salary/assignable-users
const getSalaryAssignableUsers = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();

    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      `SELECT * FROM public.fn_get_salary_assignable_users($1)`,
      [orgId],
    );

    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
  } catch (error: any) {
    logger.error({ error }, "Error fetching salary assignable users");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};
// GET /salary/assignments/all
const getAllUserSalaryAssignments = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const currentUser = (req as any).user;
    const isAdmin = await isUserAdmin(connection, req);

    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      "SELECT * FROM public.fn_get_all_user_salary_assignments($1)",
      [orgId],
    );

    let rows = result.rows;
    if (!isAdmin && currentUser?.id) {
      rows = rows.filter((r: any) => Number(r.user_id) === Number(currentUser.id));
    }

    res.status(HttpStatusCodes.OK).json({ success: true, data: rows });
  } catch (error: any) {
    logger.error({ error }, "Error fetching user salary assignments");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// POST /salary/assignments
const upsertUserSalaryAssignment = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const isAdmin = await isUserAdmin(pool, req);
    if (!isAdmin) {
      res.status(HttpStatusCodes.FORBIDDEN).json({ success: false, message: "Access denied. Only administrators can manage salary assignments." });
      return;
    }

    const {
      id,
      user_id,
      user_type,
      base_amount,
      transport_allowance,
      medical_allowance,
      special_allowance,
      overtime_rate,
      effective_from,
      effective_to,
      pf_applicable,
      esi_applicable,
      payment_mode,
      cheque_number,
      bank_name,
      bank_account_name,
      bank_account_number,
      ifsc_code,
      pan_number,
      upi_id,
      auto_generate_slip,
      email_slip,
      remarks,
      created_by,
    } = req.body;

    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const result = await connection.query(
      `SELECT * FROM public.fn_upsert_user_salary_assignment(
        $1,$2,$3,$4,$5,$6,$7,$8,$9::DATE,$10::DATE,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24
      )`,
      [
        id || null,
        user_id,
        user_type,
        base_amount || 0,
        transport_allowance || 0,
        medical_allowance || 0,
        special_allowance || 0,
        overtime_rate || null,
        effective_from || toLocalYYYYMMDD(new Date()),
        effective_to || null,
        toBooleanOrNull(pf_applicable),
        toBooleanOrNull(esi_applicable),
        payment_mode || null,
        cheque_number || null,
        bank_name || null,
        bank_account_name || null,
        bank_account_number || null,
        ifsc_code || null,
        pan_number || null,
        upi_id || null,
        toBooleanOrNull(auto_generate_slip),
        toBooleanOrNull(email_slip),
        remarks || null,
        created_by || (req as any).user?.id || 1,
      ],
    );

    const savedAssignment = result.rows[0];
    const orgId = getActiveOrganizationId(req);
    if (savedAssignment?.id && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('user_salary_assignments', $1::bigint, $2::bigint)",
        [savedAssignment.id, orgId],
      );
    }

    await connection.query("COMMIT");
    res.status(HttpStatusCodes.CREATED).json({
      success: true,
      message: "User salary assignment saved successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error upserting user salary assignment");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// DELETE /salary/assignments/:id
const deleteUserSalaryAssignment = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const isAdmin = await isUserAdmin(pool, req);
    if (!isAdmin) {
      res.status(HttpStatusCodes.FORBIDDEN).json({ success: false, message: "Access denied. Only administrators can delete salary assignments." });
      return;
    }

    const id = Number(req.params.id);
    const updatedBy = (req as any).user?.id || 1;

    if (!id) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Invalid assignment id" });
      return;
    }

    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const result = await connection.query(
      "SELECT * FROM public.fn_delete_user_salary_assignment($1, $2)",
      [id, updatedBy],
    );

    if (result.rows.length === 0) {
      await connection.query("ROLLBACK");
      transactionStarted = false;
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Assignment not found" });
      return;
    }

    await connection.query("COMMIT");
    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "User salary assignment deleted successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error deleting user salary assignment");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// GET /salary/user-components?user_id=X
const getUserSalaryComponents = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const userId = req.query.user_id ? Number(req.query.user_id) : null;
    const date = req.query.date
      ? String(req.query.date)
      : toLocalYYYYMMDD(new Date());

    if (!userId) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "user_id is required" });
      return;
    }

    connection = await pool.connect();
    const result = await connection.query(
      "SELECT * FROM public.fn_get_user_salary_components($1, $2::DATE)",
      [userId, date],
    );

    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: result.rows[0] || null });
  } catch (error: any) {
    logger.error({ error }, "Error fetching user salary components");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// GET /salary/user-components/all
const getAllUserSalaryComponents = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const result = await connection.query(
      "SELECT * FROM public.fn_get_all_user_salary_components($1)",
      [orgId],
    );
    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
  } catch (error: any) {
    logger.error({ error }, "Error fetching all user salary components");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// POST /salary/user-components
const upsertUserSalaryComponents = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const {
      id,
      user_id,
      transport_allowance,
      medical_allowance,
      special_allowance,
      effective_from,
      effective_to,
      remarks,
      created_by,
    } = req.body;

    if (!user_id) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "user_id is required" });
      return;
    }

    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const result = await connection.query(
      "SELECT * FROM public.fn_upsert_user_salary_components($1, $2, $3, $4, $5, $6::DATE, $7::DATE, $8, $9)",
      [
        id || null,
        user_id,
        transport_allowance || 0,
        medical_allowance || 0,
        special_allowance || 0,
        effective_from || toLocalYYYYMMDD(new Date()),
        effective_to || null,
        remarks || null,
        created_by || 1,
      ],
    );

    const savedComp = result.rows[0];
    const orgId = getActiveOrganizationId(req);
    if (savedComp?.id && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('user_salary_components', $1::bigint, $2::bigint)",
        [savedComp.id, orgId],
      );
    }

    await connection.query("COMMIT");
    res.status(HttpStatusCodes.CREATED).json({
      success: true,
      message: "User salary components saved successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error upserting user salary components");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// DELETE /salary/user-components/:id
const deleteUserSalaryComponents = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const id = Number(req.params.id);
    const updatedBy = (req as any).user?.id || 1;

    if (!id) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Invalid component id" });
      return;
    }

    connection = await pool.connect();
    await connection.query("BEGIN");
    transactionStarted = true;

    const result = await connection.query(
      "SELECT * FROM public.fn_delete_user_salary_components($1, $2)",
      [id, updatedBy],
    );

    if (result.rows.length === 0) {
      await connection.query("ROLLBACK");
      transactionStarted = false;
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Component not found" });
      return;
    }

    await connection.query("COMMIT");
    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "User salary component deleted successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    if (connection && transactionStarted) await connection.query("ROLLBACK");
    logger.error({ error }, "Error deleting user salary components");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

export default {
  getMonthlyAttendance,
  getMonthlyAdminAttendance,
  getAttendanceById,
  getAdminAttendanceById,
  saveAttendance,
  deleteAttendance,
  deleteAdminAttendance,
  getSettings,
  saveSettings,
  getLeaves,
  saveLeave,
  updateLeaveStatus,
  getCompOd,
  saveCompOd,
  updateCompOdStatus,
  getShifts,
  saveShift,
  deleteShift,
  getShiftAssignments,
  saveShiftAssignment,
  deleteShiftAssignment,
  getHolidays,
  saveHoliday,
  deleteHoliday,
  getDashboardMetrics,
  bulkMarkPresent,
  getReports,
  getMyOvertime,
  getPendingOvertime,
  saveOvertime,
  approveOvertime,
  rejectOvertime,
  getSalarySettings,
  saveSalarySettings,
  calculateMonthlySalary,
  getMonthlyPayroll,
  getNgoFundBalance,
  processSalaries,
  getSalaryHistory,
  getSalaryAssignableUsers,
  getAllUserSalaryAssignments,
  upsertUserSalaryAssignment,
  deleteUserSalaryAssignment,
  getUserSalaryComponents,
  getAllUserSalaryComponents,
  upsertUserSalaryComponents,
  deleteUserSalaryComponents,
};
