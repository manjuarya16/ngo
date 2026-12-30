import zod, { z } from "zod";

export const attendanceSaveSchema = z.object({
  user_id: z.number().int().positive(),
  attendance_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  attendance_status: z.enum([
    "full_day",
    "half_day",
    "first_half",
    "second_half",
    "absent",
    "leave",
    "wfh",
  ]),
  remarks: z.string().max(300).nullable().optional(),
  in_time: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable()
    .optional(),
  out_time: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable()
    .optional(),
  created_by: z.number().int().nullable().optional(),
  updated_by: z.number().int().nullable().optional(),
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
  message: "Out time must be after In time",
  path: ["out_time"],
})
.refine((d) => {
  if (d.in_time && d.out_time) {
    const inParts = d.in_time.split(':').map(Number);
    const outParts = d.out_time.split(':').map(Number);
    const inH = inParts[0] ?? 0;
    const inM = inParts[1] ?? 0;
    const outH = outParts[0] ?? 0;
    const outM = outParts[1] ?? 0;
    const diff = (outH + outM / 60) - (inH + inM / 60);
    return diff <= 16;
  }
  return true;
}, {
  message: "Maximum working hours exceeded (16h limit)",
  path: ["out_time"],
});

export const leaveSaveSchema = z.object({
  id: z.number().int().optional(),
  user_id: z.number().int().positive(),
  leave_type: z.string().min(1),
  half_day: z.string().default("no"),
  from_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().min(1, "Reason is required").max(1000),
  attachment: z.string().nullable().optional(),
  contact_during_leave: z.string().regex(/^[0-9+\-\s()]{7,15}$/, "Enter a valid contact number").nullable().optional(),
  reporting_to: z.number().int().nullable().optional(),
  status: z.enum(["pending", "approved", "rejected"]).default("pending"),
  created_by: z.number().int().nullable().optional(),
  updated_by: z.number().int().nullable().optional(),
}).refine((d) => new Date(d.to_date) >= new Date(d.from_date), {
  message: "To date must be on or after From date",
  path: ["to_date"],
}).refine((d) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(d.from_date) >= today;
}, {
  message: "From date cannot be in the past",
  path: ["from_date"],
});

export const leaveStatusSchema = z.object({
  id: z.number().int().positive(),
  status: z.enum(["pending", "approved", "rejected"]),
  updated_by: z.number().int().nullable().optional(),
});

export const compOdSaveSchema = z.object({
  id: z.number().int().optional(),
  user_id: z.number().int().positive(),
  request_type: z.enum(["Compensatory Off", "On Duty (OD)", "Outdoor Duty"]),
  date_worked: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date Worked is required"),
  avail_comp_off_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Avail Comp Off On is required"),
  location_project: z.string().nullable().optional(),
  purpose_remarks: z.string().min(1, "Purpose / Remarks is required").max(1000),
  status: z.enum(["pending", "approved", "rejected"]).default("pending"),
  created_by: z.number().int().nullable().optional(),
  updated_by: z.number().int().nullable().optional(),
}).refine((d) => new Date(d.avail_comp_off_on) > new Date(d.date_worked), {
  message: "Avail Comp Off On must be after Date Worked",
  path: ["avail_comp_off_on"],
});

export const compOdStatusSchema = z.object({
  id: z.number().int().positive(),
  status: z.enum(["pending", "approved", "rejected"]),
  updated_by: z.number().int().nullable().optional(),
});

export const shiftSaveSchema = z.object({
  id: z.number().int().positive().optional(),
  shift_name: z.string().min(1),
  start_time: z
    .string()
    .regex(/^\d{2}:\d{2}(:\d{2})?$/)
    .nullable()
    .optional(),
  end_time: z
    .string()
    .regex(/^\d{2}:\d{2}(:\d{2})?$/)
    .nullable()
    .optional(),
  is_flexible: z.boolean().default(false),
}).refine((d) => {
  if (!d.is_flexible && d.start_time && d.end_time) {
    return d.end_time > d.start_time;
  }
  return true;
}, {
  message: "End time must be after start time",
  path: ["end_time"],
});

export const shiftAssignSchema = z.object({
  id: z.number().int().positive().optional(),
  user_id: z.number().int().positive(),
  shift_id: z.number().int().positive(),
  effective_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  effective_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  created_by: z.number().int().nullable().optional(),
  updated_by: z.number().int().nullable().optional(),
}).refine(
  (d) => !d.effective_to || new Date(d.effective_to) > new Date(d.effective_from),
  { message: "Effective To must be after Effective From", path: ["effective_to"] },
);

export const holidaySaveSchema = z.object({
  id: z.number().int().positive().optional(),
  holiday_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  holiday_name: z.string().min(1),
  holiday_type: z.string().min(1),
  applicable_to: z.string().default("All"),
});

export const settingsSaveSchema = z.object({
  office_start_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  office_end_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  grace_period_mins: z.number().int().nonnegative(),
  late_mark_mins: z.number().int().nonnegative().max(720),
  min_working_hours: z.number().nonnegative().max(24),
  weekly_off: z.string(),
  auto_absent_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  capture_method: z.string(),

  casual_leave_per_year: z.number().int().nonnegative(),
  medical_leave_per_year: z.number().int().nonnegative(),
  earned_leave_per_year: z.number().int().nonnegative(),
  emergency_leave_per_year: z.number().int().nonnegative(),
  maternity_leave_days: z.number().int().nonnegative(),
  paternity_leave_days: z.number().int().nonnegative(),

  carry_forward_leaves: z.boolean(),
  allow_leave_encashment: z.boolean(),
  send_email_notifications: z.boolean(),
  allow_wfh_requests: z.boolean(),
}).refine((d) => d.office_end_time > d.office_start_time, {
  message: "Office end time must be after start time",
  path: ["office_end_time"],
});

export const overtimeSaveSchema = z.object({
  id: z.number().int().optional(),
  user_id: z.number().int().positive(),
  ot_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  in_time: z.string().regex(/^\d{2}:\d{2}$/),
  out_time: z.string().regex(/^\d{2}:\d{2}$/),
  expected_out_time: z.string().regex(/^\d{2}:\d{2}$/),
  ot_hours: z.number().min(0.5).max(16),
  reason: z.string().nullable().optional(),
  status: z.enum(["pending", "approved", "rejected"]).default("pending"),
  created_by: z.number().int().nullable().optional(),
  updated_by: z.number().int().nullable().optional(),
});

export const overtimeApprovalSchema = z.object({
  id: z.number().int().positive(),
  status: z.enum(["approved", "rejected"]),
  rejection_note: z
    .string()
    .min(1, "Rejection note is required when rejecting")
    .optional(),
  updated_by: z.number().int().nullable().optional(),
});

export const salarySettingsSchema = z.object({
  // Staff Salary Structure
  basic_pct: z.coerce.number().nonnegative().max(100),
  hra_pct: z.coerce.number().nonnegative().max(100),
  transport_allowance: z.coerce.number().nonnegative(),
  medical_allowance: z.coerce.number().nonnegative(),
  special_allowance: z.coerce.number().nonnegative(),
  overtime_rate: z.coerce.number().nonnegative(),
  per_day_rate_basis: z.string().optional().default("Gross/Days"),
  
  // Deduction Settings
  absent_deduction_basis: z.string().optional().default("Gross/Days"),
  absent_deduction_fixed: z.coerce.number().nonnegative(),
  half_day_deduction: z.string().optional().default("50% of per day"),
  half_day_deduction_fixed: z.coerce.number().nonnegative(),
  late_deduction_fixed: z.coerce.number().nonnegative(),
  late_allowed_days: z.coerce.number().int().nonnegative(),
  
  // PF / ESI / Statutory
  pf_employee_pct: z.coerce.number().nonnegative(),
  pf_employer_pct: z.coerce.number().nonnegative(),
  professional_tax: z.coerce.number().nonnegative(),
  apply_pf_on_basic: z.boolean(),
  exclude_volunteers_pf_esi: z.boolean(),
  auto_generate_slip: z.boolean(),
  email_slip: z.boolean(),
  
  // Daily Wage Settings
  daily_wage_rate: z.coerce.number().nonnegative(),
  daily_wage_ot_rate: z.coerce.number().nonnegative(),
  daily_wage_weekly_off: z.string().optional().default("Sunday"),
  daily_wage_apply_esi: z.boolean(),
  daily_wage_allow_override: z.boolean(),
  
  // Volunteer Stipend Settings
  vol_stipend_rate: z.coerce.number().nonnegative(),
  vol_stipend_deduction_basis: z.string().optional().default("Pro-rata (per day)"),
  vol_stipend_deduction_fixed: z.coerce.number().nonnegative(),
  vol_stipend_pay_date: z.coerce.number().int().positive(),
  vol_stipend_include_pf_esi: z.boolean(),
  vol_stipend_send_receipt: z.boolean(),
}).passthrough();

export const salaryCalculateSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, "Month must be in YYYY-MM format"),
}).refine(
  (d) => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    return d.month <= currentMonth;
  },
  { message: "Cannot calculate salary for future months", path: ["month"] }
);

export const salaryProcessSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, "Month must be in YYYY-MM format"),
  user_ids: z.array(z.number().int().positive()).min(1, "At least one member must be selected"),
  payment_mode: z.string().min(1, "Payment mode is required"),
  payment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Payment date must be in YYYY-MM-DD format").optional(),
}).refine(
  (d) => {
    if (!d.payment_date) return true;
    const todayStr = new Date().toISOString().slice(0, 10);
    return d.payment_date <= todayStr;
  },
  { message: "Payment date cannot be in the future", path: ["payment_date"] }
);

export const salaryAssignmentSchema = z.object({
  id: z.coerce.number().int().positive().nullable().optional(),
  user_id: z.coerce.number().int().positive(),
  user_type: z.enum(["staff", "daily_wage", "volunteer"]),
  base_amount: z.coerce.number().nonnegative(),
  transport_allowance: z.coerce.number().nonnegative().optional().default(0),
  medical_allowance: z.coerce.number().nonnegative().optional().default(0),
  special_allowance: z.coerce.number().nonnegative().optional().default(0),
  overtime_rate: z.coerce.number().nonnegative().nullable().optional(),
  effective_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  effective_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  pf_applicable: z.boolean().nullable().optional(),
  esi_applicable: z.boolean().nullable().optional(),
  payment_mode: z.string().nullable().optional(),
  cheque_number: z.string().nullable().optional(),
  bank_name: z.string().nullable().optional(),
  bank_account_name: z.string().nullable().optional(),
  bank_account_number: z
    .string()
    .trim()
    .regex(/^$|^\d{9,18}$/, "Bank account number must be 9 to 18 digits")
    .nullable()
    .optional(),
  ifsc_code: z
    .string()
    .trim()
    .transform((val) => val.toUpperCase())
    .refine((val) => !val || /^[A-Z]{4}0[A-Z0-9]{6}$/.test(val), {
      message: "IFSC code must be in standard 11-character format (e.g. SBIN0001234)",
    })
    .nullable()
    .optional(),
  pan_number: z
    .string()
    .trim()
    .transform((val) => val.toUpperCase())
    .refine((val) => !val || /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(val), {
      message: "PAN must be a valid 10-character alphanumeric code (e.g. ABCDE1234F)",
    })
    .nullable()
    .optional(),
  upi_id: z
    .string()
    .trim()
    .refine((val) => !val || /^[\w.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(val), {
      message: "UPI ID must be in valid format (e.g. username@bank)",
    })
    .nullable()
    .optional(),
  auto_generate_slip: z.boolean().nullable().optional(),
  email_slip: z.boolean().nullable().optional(),
  remarks: z.string().nullable().optional(),
  created_by: z.coerce.number().int().positive().nullable().optional(),
}).refine(
  (d) => !d.effective_to || new Date(d.effective_to) >= new Date(d.effective_from),
  { message: "Effective To must be on or after Effective From", path: ["effective_to"] },
);

