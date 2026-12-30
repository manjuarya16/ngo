import { z } from "zod";

// ── Reusable helpers (same pattern as donorSchema) ──────────────────────────

const dateField = (label: string) =>
  z
    .string({ error: `${label} is required` })
    .min(1, `${label} is required`)
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} must be a valid date (YYYY-MM-DD)`);

const optionalDateField = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : v),
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)")
    .optional(),
);

const timeField = (label: string) =>
  z
    .string({ error: `${label} is required` })
    .regex(/^\d{2}:\d{2}(:\d{2})?$/, `${label} must be a valid time (HH:MM)`);

const optionalTimeField = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : v),
  z
    .string()
    .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Invalid time format (HH:MM)")
    .optional(),
);

const coerceId = (label: string) =>
  z.preprocess(
    (v) => {
      if (v === "" || v === null || v === undefined) return undefined;
      return Number(v);
    },
    z
      .number({ error: `${label} is required` })
      .int()
      .positive({ message: `${label} is required` }),
  );

const optionalCoerceId = z.preprocess(
  (v) => {
    if (v === "" || v === null || v === undefined) return undefined;
    return Number(v);
  },
  z.number().int().positive().optional(),
);

// ── Attendance Schema ───────────────────────────────────────────────────────

export const clientAttendanceSchema = z.object({
  user_id: coerceId("Member"),

  attendance_date: dateField("Attendance date"),

  attendance_status: z.enum(
    ["full_day", "half_day", "first_half", "second_half", "absent", "leave", "wfh"],
    { error: "Please select a valid attendance status" },
  ),

  in_time: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z
      .string()
      .regex(/^\d{2}:\d{2}$/, "Check-in time must be in HH:MM format")
      .optional(),
  ),

  out_time: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z
      .string()
      .regex(/^\d{2}:\d{2}$/, "Check-out time must be in HH:MM format")
      .optional(),
  ),

  remarks: z.string().max(300, "Remarks must not exceed 300 characters").optional().nullable(),

  created_by: optionalCoerceId,
  updated_by: optionalCoerceId,
})
.refine((d) => new Date(d.attendance_date) <= new Date(), {
  message: "Attendance date cannot be in the future",
  path: ["attendance_date"],
})
.refine((d) => {
  if (d.in_time && d.out_time) {
    return d.out_time > d.in_time;
  }
  return true;
}, {
  message: "Check-out time must be after Check-in time",
  path: ["out_time"],
})
.refine((d) => {
  if (d.in_time && d.out_time) {
    const [inH, inM] = d.in_time.split(':').map(Number);
    const [outH, outM] = d.out_time.split(':').map(Number);
    const diff = (outH + outM / 60) - (inH + inM / 60);
    return diff <= 16;
  }
  return true;
}, {
  message: "Working hours cannot exceed 16 hours",
  path: ["out_time"],
});

// ── Leave Schema ────────────────────────────────────────────────────────────

export const clientLeaveSchema = z
  .object({
    id: z.coerce.number().int().optional(),

    user_id: coerceId("Member"),

    leave_type: z.string().default("Leave"),

    half_day: z.string().default("no"),

    from_date: dateField("From date"),

    to_date: dateField("To date"),

    reason: z
      .string({ error: "Reason is required" })
      .min(1, "Reason is required")
      .max(1000, "Reason must not exceed 1000 characters"),

    attachment: z.string().optional().nullable(),

    contact_during_leave: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : v),
      z
        .string()
        .regex(/^[0-9+\-\s()]{7,15}$/, "Enter a valid contact number")
        .optional(),
    ),

    reporting_to: z.preprocess(
      (v) => {
        if (v === "" || v === null || v === undefined) return undefined;
        return Number(v);
      },
      z.number().int().positive().optional(),
    ),

    status: z.enum(["pending", "approved", "rejected"]).default("pending"),

    created_by: optionalCoerceId,
    updated_by: optionalCoerceId,
  })
  .refine((d) => new Date(d.to_date) >= new Date(d.from_date), {
    message: "To date must be on or after From date",
    path: ["to_date"],
  })
  .refine((d) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return new Date(d.from_date) >= today;
  }, {
    message: "From date cannot be in the past",
    path: ["from_date"],
  });

// ── Comp Off / OD Schema ────────────────────────────────────────────────────

export const clientCompOdSchema = z.object({
  id: z.coerce.number().int().optional(),

  user_id: coerceId("Member"),

  request_type: z.enum(["Compensatory Off", "On Duty (OD)", "Outdoor Duty"], {
    error: "Please select a valid request type",
  }),

  date_worked: dateField("Date Worked"),

  avail_comp_off_on: dateField("Avail Comp Off On"),

  location_project: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z.string().max(200, "Location must not exceed 200 characters").optional(),
  ),

  purpose_remarks: z
    .string({ error: "Purpose / Remarks is required" })
    .min(1, "Purpose / Remarks is required")
    .max(1000, "Remarks must not exceed 1000 characters"),

  status: z.enum(["pending", "approved", "rejected"]).default("pending"),

  created_by: optionalCoerceId,
  updated_by: optionalCoerceId,
}).refine((d) => new Date(d.avail_comp_off_on) > new Date(d.date_worked), {
  message: "Avail Comp Off On must be after Date Worked",
  path: ["avail_comp_off_on"],
});

// ── Shift Schema ────────────────────────────────────────────────────────────

export const clientShiftSchema = z.object({
  id: z.coerce.number().int().positive().optional(),

  shift_name: z
    .string({ error: "Shift name is required" })
    .min(1, "Shift name is required")
    .max(100, "Shift name must not exceed 100 characters"),

  start_time: optionalTimeField,

  end_time: optionalTimeField,

  is_flexible: z.boolean().default(false),
}).superRefine((d, ctx) => {
  if (!d.is_flexible) {
    if (!d.start_time) ctx.addIssue({ code: "custom", path: ["start_time"], message: "Start time is required" });
    if (!d.end_time)   ctx.addIssue({ code: "custom", path: ["end_time"],   message: "End time is required" });
  }
});

// ── Shift Assignment Schema ─────────────────────────────────────────────────

export const clientShiftAssignSchema = z.object({
  id: z.coerce.number().int().positive().optional(),

  user_id: coerceId("Member"),

  shift_id: coerceId("Shift"),

  effective_from: dateField("Effective from date"),

  effective_to: optionalDateField,

  created_by: optionalCoerceId,
  updated_by: optionalCoerceId,
}).refine(
  (d) => !d.effective_to || new Date(d.effective_to) > new Date(d.effective_from),
  { message: "Effective To must be after Effective From", path: ["effective_to"] },
);

// ── Holiday Schema ──────────────────────────────────────────────────────────

export const clientHolidaySchema = z.object({
  id: z.coerce.number().int().positive().optional(),

  holiday_date: dateField("Holiday date"),

  holiday_name: z
    .string({ error: "Holiday name is required" })
    .min(1, "Holiday name is required")
    .max(150, "Holiday name must not exceed 150 characters"),

  holiday_type: z
    .string({ error: "Holiday type is required" })
    .min(1, "Holiday type is required"),

  applicable_to: z.string().default("All"),
});

// ── Settings Schema ─────────────────────────────────────────────────────────

export const clientSettingsSchema = z.object({
  office_start_time: timeField("Office start time"),
  office_end_time: timeField("Office end time"),

  grace_period_mins: z.preprocess(
    (v) => Number(v),
    z.number({ error: "Grace period is required" }).int().nonnegative("Must be 0 or more"),
  ),

  late_mark_mins: z.preprocess(
    (v) => Number(v),
    z.number({ error: "Late mark minutes is required" }).int().nonnegative("Must be 0 or more").max(720, "Maximum 720 minutes"),
  ),

  min_working_hours: z.preprocess(
    (v) => Number(v),
    z.number({ error: "Minimum working hours is required" }).nonnegative("Must be 0 or more").max(24, "Maximum 24 hours"),
  ),

  weekly_off: z
    .string({ error: "Weekly off is required" })
    .min(1, "Weekly off is required"),

  auto_absent_time: timeField("Auto absent time"),

  capture_method: z
    .string({ error: "Capture method is required" })
    .min(1, "Capture method is required"),

  casual_leave_per_year: z.preprocess(
    (v) => Number(v),
    z.number().int().nonnegative("Must be 0 or more"),
  ),
  medical_leave_per_year: z.preprocess(
    (v) => Number(v),
    z.number().int().nonnegative("Must be 0 or more"),
  ),
  earned_leave_per_year: z.preprocess(
    (v) => Number(v),
    z.number().int().nonnegative("Must be 0 or more"),
  ),
  emergency_leave_per_year: z.preprocess(
    (v) => Number(v),
    z.number().int().nonnegative("Must be 0 or more"),
  ),
  maternity_leave_days: z.preprocess(
    (v) => Number(v),
    z.number().int().nonnegative("Must be 0 or more"),
  ),
  paternity_leave_days: z.preprocess(
    (v) => Number(v),
    z.number().int().nonnegative("Must be 0 or more"),
  ),

  carry_forward_leaves: z.boolean(),
  allow_leave_encashment: z.boolean(),
  send_email_notifications: z.boolean(),
  allow_wfh_requests: z.boolean(),
}).refine((d) => d.office_end_time > d.office_start_time, {
  message: "Office end time must be after start time",
  path: ["office_end_time"],
});

// ── Exported types (same pattern as userSchema) ─────────────────────────────

export type ClientAttendanceData = z.infer<typeof clientAttendanceSchema>;
export type ClientLeaveData = z.infer<typeof clientLeaveSchema>;
export type ClientCompOdData = z.infer<typeof clientCompOdSchema>;
export type ClientShiftData = z.infer<typeof clientShiftSchema>;
export type ClientShiftAssignData = z.infer<typeof clientShiftAssignSchema>;
export type ClientHolidayData = z.infer<typeof clientHolidaySchema>;
export type ClientSettingsData = z.infer<typeof clientSettingsSchema>;
