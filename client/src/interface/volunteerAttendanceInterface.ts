import type React from "react";

export type VolunteerAttendanceStatus =
  | "full_day"
  | "half_day"
  | "first_half"
  | "second_half"
  | "absent"
  | "leave"
  | "wfh";

export type VolunteerAttendance = {
  id: number;
  user_id: number;
  user_name?: string;
  attendance_date: string;
  attendance_status: VolunteerAttendanceStatus;
  in_time?: string;
  out_time?: string;
  total_hours?: number;
  remarks?: string;
  created_by?: number;
  updated_by?: number;
  created_at?: string;
  updated_at?: string;
};

export type VolunteerAttendanceSummary = {
  total_records: number;
  full_day: number;
  half_day: number;
  first_half: number;
  second_half: number;
  absent: number;
};

export type VolunteerAttendanceViewMode = "admin" | "volunteer";

export type VolunteerAttendanceFilters = {
  month: number;
  year: number;
  user_id?: number;
  day?: number;
};

export type VolunteerAttendancePayload = {
  user_id: number;
  attendance_date: string;
  attendance_status: VolunteerAttendanceStatus;
  in_time?: string | null;
  out_time?: string | null;
  remarks?: string | null;
  created_by?: number | null;
  updated_by?: number | null;
};

export type VolunteerAttendanceSettings = {
  id?: number;
  office_start_time: string;
  office_end_time: string;
  grace_period_mins: number;
  late_mark_mins: number;
  min_working_hours: number;
  weekly_off: string;
  auto_absent_time: string;
  capture_method: string;

  casual_leave_per_year: number;
  medical_leave_per_year: number;
  earned_leave_per_year: number;
  emergency_leave_per_year: number;
  maternity_leave_days: number;
  paternity_leave_days: number;

  carry_forward_leaves: boolean;
  allow_leave_encashment: boolean;
  send_email_notifications: boolean;
  allow_wfh_requests: boolean;
};

export type VolunteerSalarySettings = {
  id?: number;
  basic_pct: number;
  hra_pct: number;
  transport_allowance: number;
  medical_allowance: number;
  special_allowance: number;
  overtime_rate: number;
  
  late_deduction_fixed: number;
  late_allowed_days: number;
  
  pf_employee_pct: number;
  pf_employer_pct: number;
  professional_tax: number;
  apply_pf_on_basic: boolean;
  exclude_volunteers_pf_esi: boolean;
  auto_generate_slip: boolean;
  email_slip: boolean;
  
  daily_wage_rate: number;
  daily_wage_ot_rate: number;
  daily_wage_weekly_off: string;
  daily_wage_apply_esi: boolean;
  daily_wage_allow_override: boolean;
  
  vol_stipend_rate: number;
  vol_stipend_deduction_basis: string;
  vol_stipend_deduction_fixed: number;
  vol_stipend_pay_date: number;
  vol_stipend_send_receipt: boolean;
};

export type VolunteerSalary = {
  id?: number;
  user_id: number;
  user_name?: string;
  user_email?: string;
  role_name?: string;
  salary_month: string;
  user_type: "staff" | "daily_wage" | "volunteer";
  
  present_days: number;
  absent_days: number;
  leave_days: number;
  late_days: number;
  wfh_days: number;
  working_days: number;
  
  gross_salary: number;
  basic_pay: number;
  hra: number;
  transport_allowance: number;
  medical_allowance: number;
  special_allowance: number;
  
  overtime_hours: number;
  overtime_pay: number;
  
  absent_deduction: number;
  late_deduction: number;
  pf_employee: number;
  esi_employee: number;
  professional_tax: number;
  
  total_deductions: number;
  net_pay: number;
  
  status: "pending" | "paid" | "hold";
  payment_mode?: string;
  payment_date?: string;
  
  pf_employer: number;
  esi_employer: number;
  ctc: number;
  
  created_at?: string;
  updated_at?: string;
};

export type SalaryProcessPayload = {
  month: string;
  user_ids: number[];
  payment_mode: string;
  payment_date?: string;
};

export type SalaryPayrollFilters = {
  month: string;
  type?: string;
  status?: string;
  search?: string;
};

export type SalaryUserType = "staff" | "daily_wage" | "volunteer";

export type SalaryAssignableUser = {
  user_id: number;
  user_name: string;
  user_email?: string;
  role_name?: string;
  inferred_user_type: SalaryUserType;
  assigned_user_type?: SalaryUserType | null;
  assigned_base_amount?: number | null;
  assigned_transport_allowance?: number | null;
  assigned_medical_allowance?: number | null;
  assigned_special_allowance?: number | null;
  assigned_overtime_rate?: number | null;
  assignment_id?: number | null;
};

export type UserSalaryAssignment = {
  id?: number;
  user_id: number;
  user_name?: string;
  user_email?: string;
  role_name?: string;
  user_type: SalaryUserType;
  base_amount: number;
  transport_allowance: number;
  medical_allowance: number;
  special_allowance: number;
  overtime_rate?: number | null;
  effective_from: string;
  effective_to?: string | null;
  pf_applicable?: boolean | null;
  esi_applicable?: boolean | null;
  payment_mode?: string | null;
  cheque_number?: string | null;
  bank_name?: string | null;
  bank_account_name?: string | null;
  bank_account_number?: string | null;
  ifsc_code?: string | null;
  pan_number?: string | null;
  upi_id?: string | null;
  auto_generate_slip?: boolean | null;
  email_slip?: boolean | null;
  remarks?: string | null;
  created_by?: number | null;
  created_at?: string;
  updated_at?: string;
};

export type SalaryStatusBadgeProps = {
  status: string;
};

export type SalaryKpiCardProps = {
  label: string;
  value: string;
  icon: string;
  color: string;
};

export type PayrollTableProps = {
  rows: VolunteerSalary[];
  onViewSlip: (record: VolunteerSalary) => void;
  selectedIds: Set<number>;
  onToggleId: (id: number) => void;
  onToggleAll: (ids: number[]) => void;
  isAdmin: boolean;
};

export type SalarySlipProps = {
  record: VolunteerSalary;
  onClose: () => void;
  inline?: boolean;
};

export type SalarySettingsSectionProps = {
  settings: VolunteerSalarySettings;
  onSave: (settings: VolunteerSalarySettings) => Promise<void>;
  loading: boolean;
};

export type SalarySubTab = "payroll" | "process" | "slip" | "history" | "settings" | "overtime" | "assignments";

export type SalarySubTabDef = {
  id: SalarySubTab;
  label: string;
  icon: string;
};

export type SalaryKpiSummary = {
  totalPayroll: number;
  totalPaid: number;
  totalPending: number;
  totalDeductions: number;
  netDisbursed: number;
};


export type VolunteerLeave = {
  id?: number;
  user_id: number;
  user_name?: string;
  leave_type: string;
  half_day: string;
  from_date: string;
  to_date: string;
  reason?: string;
  attachment?: string;
  contact_during_leave?: string;
  reporting_to?: number;
  status: "pending" | "approved" | "rejected";
  created_at?: string;
  updated_at?: string;
};

export type OvertimeRecord = {
  id?: number;
  user_id: number;
  user_name?: string;
  ot_date: string;
  in_time: string;
  out_time: string;
  expected_out_time: string;
  ot_hours: number;
  reason?: string;
  status: "pending" | "approved" | "rejected";
  rejection_note?: string;
  comp_off_created?: boolean;
  created_by?: number | null;
  updated_by?: number | null;
  created_at?: string;
  updated_at?: string;
};

export type OvertimeStatus = "pending" | "approved" | "rejected";

export type VolunteerCompOd = {
  id?: number;
  user_id: number;
  user_name?: string;
  request_type: "Compensatory Off" | "On Duty (OD)" | "Outdoor Duty";
  date_worked?: string;
  avail_comp_off_on?: string;
  location_project?: string;
  purpose_remarks?: string;
  status: "pending" | "approved" | "rejected";
  created_at?: string;
  updated_at?: string;
};

export type VolunteerShift = {
  id?: number;
  shift_name: string;
  start_time?: string;
  end_time?: string;
  is_flexible: boolean;
  status?: string;
};

export type VolunteerShiftAssignment = {
  id?: number;
  user_id: number;
  user_name?: string;
  shift_id: number;
  shift_name?: string;
  start_time?: string;
  end_time?: string;
  effective_from: string;
  effective_to?: string;
  created_by?: number;
  updated_by?: number;
};

export type VolunteerHoliday = {
  id?: number;
  holiday_date: string;
  holiday_name: string;
  holiday_type: string;
  applicable_to: string;
};

export type AttendanceReportRow = {
  id: number;
  name: string;
  role: string;
  working_days: number;
  present: number;
  absent: number;
  leave: number;
  wfh: number;
  attendance_rate: string;
  avg_hours: string;
};

export type DashboardMetrics = {
  total_staff: number;
  present_today: number;
  absent_today: number;
  on_leave_today: number;
  wfh_today: number;
  attendance_rate: number;
};

export type UserOption = {
  label: string;
  value: string | number;
};

export type UserDetails = {
  roleName: string;
  userType: string;
};

export type CalendarCell = {
  day: number | null;
  dateStr: string | null;
};

export type DateParts = {
  y: number;
  m: number;
  d: number;
};

export type AttendanceStatusOption = {
  label: string;
  value: string;
};

export type CalendarStats = {
  present: number;
  absent: number;
  leave: number;
  holiday: number;
  wfh: number;
  rate?: number;
  totalDays?: number;
};

export type TapAttendanceForm = {
  user_id: string;
  attendance_date: string;
  attendance_status: VolunteerAttendanceStatus;
  in_time: string;
  out_time: string;
  remarks: string;
};

export type ManualAttendanceForm = TapAttendanceForm;

export type LeaveForm = {
  from_date: string;
  to_date: string;
  reason: string;
  attachment: string;
  contact_during_leave: string;
  reporting_to: string;
};

export type CompOdForm = {
  request_type: VolunteerCompOd["request_type"];
  date_worked: string;
  avail_comp_off_on: string;
  location_project: string;
  purpose_remarks: string;
};

export type ShiftForm = {
  shift_name: string;
  start_time: string;
  end_time: string;
  is_flexible: boolean;
};

export type ShiftAssignmentForm = {
  user_id: string;
  shift_id: string;
  effective_from: string;
  effective_to: string;
};

export type HolidayForm = {
  holiday_date: string;
  holiday_name: string;
  holiday_type: string;
  applicable_to: string;
};

export type AttendanceTabProps = {
  today: Date;
  isAdmin: boolean;
  viewMode: VolunteerAttendanceViewMode | "worker";
  loading: boolean;
  currentUserDisplayName: string;
  userOptions: UserOption[];
  filteredUserOptions: UserOption[];
  getUserDetails: (id: number) => UserDetails;
  getUserInitials: (name: string) => string;

  tapFormData: TapAttendanceForm;
  setTapFormData: React.Dispatch<React.SetStateAction<TapAttendanceForm>>;
  tapInLocked: boolean;
  tapOutLocked: boolean;
  tapSaveDisabled: boolean;
  tapStatusManuallySet: boolean;
  setTapStatusManuallySet: React.Dispatch<React.SetStateAction<boolean>>;
  handleTapIn: () => void;
  handleTapOut: () => void;
  handleMarkAbsent: () => void;

  calendarStats: CalendarStats;

  showManualEntryModal: boolean;
  setShowManualEntryModal: React.Dispatch<React.SetStateAction<boolean>>;
  selectedRecordId: number | null;
  manualForm: ManualAttendanceForm;
  setManualForm: React.Dispatch<React.SetStateAction<ManualAttendanceForm>>;
  saveManualEntry: (e: React.FormEvent) => void;
  openManualEntryModal: (record?: VolunteerAttendance) => void;
  handleDeleteAttendance: (id: number) => void;
  handleBulkMarkPresent: () => void;

  filterType: string;
  setFilterType: React.Dispatch<React.SetStateAction<string>>;
  userSearch: string;
  setUserSearch: React.Dispatch<React.SetStateAction<string>>;
  filterStatus: string;
  setFilterStatus: React.Dispatch<React.SetStateAction<string>>;
  filterUserId: string;
  setFilterUserId: React.Dispatch<React.SetStateAction<string>>;
  filterDay: string;
  setFilterDay: React.Dispatch<React.SetStateAction<string>>;
  dayOptions: number[];
  todayRecordsList: VolunteerAttendance[];

  month: number;
  setMonth: React.Dispatch<React.SetStateAction<number>>;
  year: number;
  setYear: React.Dispatch<React.SetStateAction<number>>;
  calendarCells: CalendarCell[];
  calendarRecords: VolunteerAttendance[];
  holidays: VolunteerHoliday[];
  formatLocalDate: (d: Date) => string;

  leaves: VolunteerLeave[];
  compOdRequests: VolunteerCompOd[];
  handleReviewLeave: (id: number, status: "approved" | "rejected") => void;
  handleReviewCompOd: (id: number, status: "approved" | "rejected") => void;

  leaveForm: LeaveForm;
  setLeaveForm: React.Dispatch<React.SetStateAction<LeaveForm>>;
  compForm: CompOdForm;
  setCompForm: React.Dispatch<React.SetStateAction<CompOdForm>>;
  handleApplyLeave: (e: React.FormEvent) => void;
  handleApplyCompOd: (e: React.FormEvent) => void;

  shifts: VolunteerShift[];
  shiftAssignments: VolunteerShiftAssignment[];
  shiftForm: ShiftForm;
  setShiftForm: React.Dispatch<React.SetStateAction<ShiftForm>>;
  selectedShiftId: number | null;
  selectedShiftAssignmentId: number | null;
  setSelectedShiftAssignmentId: React.Dispatch<
    React.SetStateAction<number | null>
  >;
  showAddShiftForm: boolean;
  setShowAddShiftForm: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedShiftId: React.Dispatch<React.SetStateAction<number | null>>;
  assignForm: ShiftAssignmentForm;
  setAssignForm: React.Dispatch<React.SetStateAction<ShiftAssignmentForm>>;
  handleAddShift: (e: React.FormEvent) => void;
  handleEditShift: (s: VolunteerShift) => void;
  handleDeleteShift: (id: number) => void;
  handleAssignShift: (e: React.FormEvent) => void;
  handleEditShiftAssignment: (s: VolunteerShiftAssignment) => void;
  handleDeleteShiftAssignment: (id: number) => void;

  holidayForm: HolidayForm;
  setHolidayForm: React.Dispatch<React.SetStateAction<HolidayForm>>;
  selectedHolidayId: number | null;
  showAddHolidayForm: boolean;
  setShowAddHolidayForm: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedHolidayId: React.Dispatch<React.SetStateAction<number | null>>;
  handleAddHoliday: (e: React.FormEvent) => void;
  handleEditHoliday: (h: VolunteerHoliday) => void;
  handleDeleteHoliday: (id: number) => void;
  formatLocalDateToday: string;

  reports: AttendanceReportRow[];
  reportFilterType: string;
  setReportFilterType: React.Dispatch<React.SetStateAction<string>>;
  reportFilterPeriod: string;
  setReportFilterPeriod: React.Dispatch<React.SetStateAction<string>>;
  reportFilterDept: string;
  setReportFilterDept: React.Dispatch<React.SetStateAction<string>>;
  reportFilterUserId?: string;
  setReportFilterUserId?: React.Dispatch<React.SetStateAction<string>>;
  hasGeneratedReport?: boolean;
  handleGenerateReport: (e: React.FormEvent) => void;
  handleExportReport: () => void;

  settingsForm: VolunteerAttendanceSettings;
  setSettingsForm: React.Dispatch<
    React.SetStateAction<VolunteerAttendanceSettings>
  >;
  handleSaveSettings: (e: React.FormEvent) => void;

  currentUser: any;
  user: any;
  formErrors: Record<string, string>;
  clearError: (key: string) => void;
};

export type FieldProps = {
  label: string | React.ReactNode;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
};

export type InputProps = {
  id?: string;
  name: string;
  value?: string | number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  min?: string | number;
  max?: string | number;
  step?: string | number;
};

export type SelectFieldProps = {
  id?: string;
  name: string;
  value?: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options: { label: string; value: string }[];
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
};

export type TextareaProps = {
  id?: string;
  name: string;
  value?: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  rows?: number;
  disabled?: boolean;
  required?: boolean;
};

export type SectionCardProps = {
  title: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
};

export type SectionSubTitleProps = {
  label: string;
};

export type StatusBadgeProps = {
  status?: string;
};

export type RequestStatusBadgeProps = {
  status: string;
};

export type TableWrapperProps = {
  children: React.ReactNode;
};

export type ThProps = {
  children: React.ReactNode;
  right?: boolean;
};

export type TdProps = {
  children: React.ReactNode;
  className?: string;
};

export type EmptyRowProps = {
  colSpan: number;
  message: string;
};

export type ActionBtnProps = {
  onClick: () => void;
  variant?: "default" | "danger" | "success" | "blue";
  title?: string;
  children: React.ReactNode;
};

export type StatCardProps = {
  label: string;
  value: string | number;
  icon: string;
  bg: string;
  iconColor: string;
};

export type VolunteerAttendanceStore = {
  attendance: VolunteerAttendance[];
  summary: VolunteerAttendanceSummary;
  loading: boolean;
  error: string | null;
  isAttendanceClosed: boolean;

  settings: VolunteerAttendanceSettings | null;
  leaves: VolunteerLeave[];
  compOdRequests: VolunteerCompOd[];
  overtimeRecords: OvertimeRecord[];
  shifts: VolunteerShift[];
  shiftAssignments: VolunteerShiftAssignment[];
  holidays: VolunteerHoliday[];
  reports: AttendanceReportRow[];
  dashboardMetrics: DashboardMetrics | null;

  fetchAttendance: (
    viewMode: VolunteerAttendanceViewMode,
    filters: VolunteerAttendanceFilters,
  ) => Promise<void>;
  findAttendanceByDate: (
    viewMode: VolunteerAttendanceViewMode,
    userId: number,
    date: string,
  ) => Promise<VolunteerAttendance | null>;
  saveAttendance: (
    viewMode: VolunteerAttendanceViewMode,
    payload: VolunteerAttendancePayload,
  ) => Promise<any>;
  deleteAttendance: (
    viewMode: VolunteerAttendanceViewMode,
    id: number,
    updatedBy?: number,
  ) => Promise<any>;

  fetchSettings: () => Promise<void>;
  saveSettings: (payload: VolunteerAttendanceSettings) => Promise<any>;
  fetchLeaves: (filters?: any) => Promise<void>;
  saveLeave: (payload: VolunteerLeave) => Promise<any>;
  updateLeaveStatus: (
    id: number,
    status: string,
    updatedBy?: number,
  ) => Promise<any>;
  fetchCompOd: (filters?: any) => Promise<void>;
  saveCompOd: (payload: VolunteerCompOd) => Promise<any>;
  updateCompOdStatus: (
    id: number,
    status: string,
    updatedBy?: number,
  ) => Promise<any>;
  fetchOvertime: (filters?: any) => Promise<void>;
  fetchPendingOvertime: () => Promise<void>;
  saveOvertime: (payload: OvertimeRecord) => Promise<any>;
  approveOvertime: (id: number, updatedBy?: number) => Promise<any>;
  rejectOvertime: (
    id: number,
    rejectionNote: string,
    updatedBy?: number,
  ) => Promise<any>;
  fetchShifts: () => Promise<void>;
  saveShift: (payload: VolunteerShift) => Promise<any>;
  deleteShift: (id: number) => Promise<any>;
  fetchShiftAssignments: () => Promise<void>;
  saveShiftAssignment: (payload: VolunteerShiftAssignment) => Promise<any>;
  deleteShiftAssignment: (id: number) => Promise<any>;
  fetchHolidays: () => Promise<void>;
  saveHoliday: (payload: VolunteerHoliday) => Promise<any>;
  deleteHoliday: (id: number) => Promise<any>;
  fetchDashboardMetrics: () => Promise<void>;
  fetchReports: (filters?: any) => Promise<void>;
  bulkMarkPresent: (createdBy?: number) => Promise<any>;

  salarySettings: VolunteerSalarySettings | null;
  monthlyPayroll: VolunteerSalary[];
  salaryHistory: VolunteerSalary[];
  userSalaryComponents: any[];
  salaryAssignments: UserSalaryAssignment[];
  salaryAssignableUsers: SalaryAssignableUser[];
  ngoFundBalance: number | null;

  fetchSalarySettings: () => Promise<void>;
  saveSalarySettings: (payload: VolunteerSalarySettings) => Promise<any>;
  fetchMonthlyPayroll: (filters: SalaryPayrollFilters) => Promise<void>;
  calculateMonthlySalary: (month: string) => Promise<any>;
  processSalaries: (payload: SalaryProcessPayload) => Promise<any>;
  fetchSalaryHistory: (search?: string) => Promise<void>;
  fetchSalaryAssignableUsers: () => Promise<void>;
  fetchAllUserSalaryAssignments: () => Promise<void>;
  saveUserSalaryAssignment: (payload: UserSalaryAssignment) => Promise<any>;
  deleteUserSalaryAssignment: (id: number) => Promise<any>;
  fetchAllUserSalaryComponents: () => Promise<void>;
  saveUserSalaryComponents: (payload: any) => Promise<any>;
  deleteUserSalaryComponents: (id: number) => Promise<any>;
  fetchNgoFundBalance: () => Promise<void>;
};
