import { create } from "zustand";
import API from "@/config";
import type {
  VolunteerAttendance,
  VolunteerAttendanceFilters,
  VolunteerAttendancePayload,
  VolunteerAttendanceStore,
  VolunteerAttendanceSummary,
  VolunteerAttendanceViewMode,
  VolunteerAttendanceSettings,
  VolunteerLeave,
  VolunteerCompOd,
  VolunteerShift,
  VolunteerShiftAssignment,
  VolunteerHoliday,
  AttendanceReportRow,
  DashboardMetrics,
  OvertimeRecord,
} from "@/interface/volunteerAttendanceInterface";

const emptySummary: VolunteerAttendanceSummary = {
  total_records: 0,
  full_day: 0,
  half_day: 0,
  first_half: 0,
  second_half: 0,
  absent: 0,
};

const getAttendanceBase = (viewMode: VolunteerAttendanceViewMode) =>
  viewMode === "admin"
    ? "/volunteer-attendance/admin"
    : "/volunteer-attendance";

const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

// Convert DB date value to local YYYY-MM-DD (handles both "2026-06-18" and "2026-06-17T18:30:00.000Z")
const toLocalDateString = (value: string): string => {
  if (!value) return value;
  // Already plain date — no conversion needed
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  // ISO timestamp — convert to local date
  const d = new Date(value);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

// Strip timezone from all date/time fields coming from DB
const normalizeRecord = (r: any): VolunteerAttendance => ({
  ...r,
  attendance_date: r.attendance_date
    ? toLocalDateString(r.attendance_date)
    : r.attendance_date,
  in_time: r.in_time ? r.in_time.slice(0, 5) : r.in_time,
  out_time: r.out_time ? r.out_time.slice(0, 5) : r.out_time,
});

export const useVolunteerAttendanceStore = create<VolunteerAttendanceStore>(
  (set) => ({
    attendance: [],
    summary: emptySummary,
    loading: false,
    error: null,
    isAttendanceClosed: false,

    settings: null,
    leaves: [],
    compOdRequests: [],
    overtimeRecords: [],
    shifts: [],
    shiftAssignments: [],
    holidays: [],
    reports: [],
    dashboardMetrics: null,

    salarySettings: null,
    monthlyPayroll: [],
    salaryHistory: [],
    userSalaryComponents: [],
    salaryAssignments: [],
    salaryAssignableUsers: [],
    ngoFundBalance: null,

    fetchAttendance: async (viewMode, filters) => {
      set({ loading: true, error: null });

      try {
        const response = await API.get(`${getAttendanceBase(viewMode)}`, {
          params: filters,
        });

        set({
          attendance: (response?.data?.data || []).map(normalizeRecord),
          summary: response?.data?.summary || emptySummary,
          isAttendanceClosed: response?.data?.is_closed ?? false,
          loading: false,
        });
      } catch (error) {
        set({
          attendance: [],
          summary: emptySummary,
          loading: false,
          error: getErrorMessage(error, "Failed to fetch attendance"),
        });
        throw error;
      }
    },

    findAttendanceByDate: async (viewMode, userId, date) => {
      try {
        const year = Number(date.slice(0, 4));
        const month = Number(date.slice(5, 7));
        const day = Number(date.slice(8, 10));
        const response = await API.get(`${getAttendanceBase(viewMode)}/`, {
          params: { month, year, user_id: userId, day },
        });
        const list: VolunteerAttendance[] = (response?.data?.data || []).map(
          normalizeRecord,
        );

        return (
          list.find(
            (record) =>
              record.attendance_date &&
              record.attendance_date.slice(0, 10) === date &&
              Number(record.user_id) === Number(userId),
          ) || null
        );
      } catch (error) {
        set({
          error: getErrorMessage(error, "Failed to fetch attendance record"),
        });
        throw error;
      }
    },

    saveAttendance: async (viewMode, payload: VolunteerAttendancePayload) => {
      try {
        const response = await API.post("/volunteer-attendance/save", payload);
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to save attendance") });
        throw error;
      }
    },

    deleteAttendance: async (viewMode, id, updatedBy = 1) => {
      try {
        const response = await API.delete(
          `${getAttendanceBase(viewMode)}/delete/${id}`,
          { data: { updated_by: updatedBy } },
        );
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to delete attendance") });
        throw error;
      }
    },

    fetchSettings: async () => {
      try {
        const response = await API.get("/volunteer-attendance/settings");
        const data = response?.data?.data || null;
        if (data && data.min_working_hours !== undefined) {
          data.min_working_hours = Number(data.min_working_hours);
        }
        set({ settings: data });
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to fetch settings") });
      }
    },
    saveSettings: async (payload) => {
      try {
        const formattedPayload = {
          ...payload,
          grace_period_mins: Number(payload.grace_period_mins),
          late_mark_mins: Number(payload.late_mark_mins),
          min_working_hours: Number(payload.min_working_hours),
          casual_leave_per_year: Number(payload.casual_leave_per_year),
          medical_leave_per_year: Number(payload.medical_leave_per_year),
          earned_leave_per_year: Number(payload.earned_leave_per_year),
          emergency_leave_per_year: Number(payload.emergency_leave_per_year),
          maternity_leave_days: Number(payload.maternity_leave_days),
          paternity_leave_days: Number(payload.paternity_leave_days),
          carry_forward_leaves: Boolean(payload.carry_forward_leaves),
          allow_leave_encashment: Boolean(payload.allow_leave_encashment),
          send_email_notifications: Boolean(payload.send_email_notifications),
          allow_wfh_requests: Boolean(payload.allow_wfh_requests),
        };
        const response = await API.post(
          "/volunteer-attendance/settings",
          formattedPayload,
        );
        const data = response?.data?.data || null;
        if (data && data.min_working_hours !== undefined) {
          data.min_working_hours = Number(data.min_working_hours);
        }
        set({ settings: data });
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to save settings") });
        throw error;
      }
    },
    fetchLeaves: async (filters) => {
      try {
        const response = await API.get("/volunteer-attendance/leaves", {
          params: filters,
        });
        set({ leaves: response?.data?.data || [] });
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to fetch leaves") });
      }
    },
    saveLeave: async (payload) => {
      try {
        const formattedPayload = {
          ...payload,
          reason: payload.reason || null,
          attachment: payload.attachment || null,
          contact_during_leave: payload.contact_during_leave || null,
        };
        const response = await API.post(
          "/volunteer-attendance/leaves",
          formattedPayload,
        );
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to save leave") });
        throw error;
      }
    },
    updateLeaveStatus: async (id, status, updatedBy = 1) => {
      try {
        const response = await API.post("/volunteer-attendance/leaves/status", {
          id: Number(id),
          status,
          updated_by: Number(updatedBy),
        });
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to update leave status") });
        throw error;
      }
    },
    fetchCompOd: async (filters) => {
      try {
        const response = await API.get("/volunteer-attendance/comp-od", {
          params: filters,
        });
        set({ compOdRequests: response?.data?.data || [] });
      } catch (error) {
        set({
          error: getErrorMessage(error, "Failed to fetch comp/OD requests"),
        });
      }
    },
    saveCompOd: async (payload) => {
      try {
        const formattedPayload = {
          ...payload,
          date_worked: payload.date_worked || null,
          avail_comp_off_on: payload.avail_comp_off_on || null,
        };
        const response = await API.post(
          "/volunteer-attendance/comp-od",
          formattedPayload,
        );
        return response;
      } catch (error) {
        set({
          error: getErrorMessage(error, "Failed to save comp/OD request"),
        });
        throw error;
      }
    },
    updateCompOdStatus: async (id, status, updatedBy = 1) => {
      try {
        const response = await API.post(
          "/volunteer-attendance/comp-od/status",
          {
            id: Number(id),
            status,
            updated_by: Number(updatedBy),
          },
        );
        return response;
      } catch (error) {
        set({
          error: getErrorMessage(error, "Failed to update comp/OD status"),
        });
        throw error;
      }
    },
    fetchShifts: async () => {
      try {
        const response = await API.get("/volunteer-attendance/shifts");
        set({ shifts: response?.data?.data || [] });
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to fetch shifts") });
      }
    },
    saveShift: async (payload) => {
      try {
        const formattedPayload = {
          ...payload,
          start_time: payload.start_time || null,
          end_time: payload.end_time || null,
        };
        const response = await API.post(
          "/volunteer-attendance/shifts",
          formattedPayload,
        );
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to save shift") });
        throw error;
      }
    },
    deleteShift: async (id) => {
      try {
        const response = await API.delete(`/volunteer-attendance/shifts/${id}`);
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to delete shift") });
        throw error;
      }
    },
    fetchShiftAssignments: async () => {
      try {
        const response = await API.get(
          "/volunteer-attendance/shift-assignments",
        );
        set({ shiftAssignments: response?.data?.data || [] });
      } catch (error) {
        set({
          error: getErrorMessage(error, "Failed to fetch shift assignments"),
        });
      }
    },
    saveShiftAssignment: async (payload) => {
      try {
        const formattedPayload = {
          ...payload,
          id: payload.id ? Number(payload.id) : undefined,
          user_id: Number(payload.user_id),
          shift_id: Number(payload.shift_id),
          effective_to: payload.effective_to || null,
          created_by: payload.created_by ? Number(payload.created_by) : 1,
          updated_by: payload.updated_by ? Number(payload.updated_by) : 1,
        };
        const response = await API.post(
          "/volunteer-attendance/shift-assignments",
          formattedPayload,
        );
        return response;
      } catch (error) {
        set({
          error: getErrorMessage(error, "Failed to save shift assignment"),
        });
        throw error;
      }
    },
    deleteShiftAssignment: async (id) => {
      try {
        const response = await API.delete(
          `/volunteer-attendance/shift-assignments/${id}`,
        );
        return response;
      } catch (error) {
        set({
          error: getErrorMessage(error, "Failed to delete shift assignment"),
        });
        throw error;
      }
    },
    fetchHolidays: async () => {
      try {
        const response = await API.get("/volunteer-attendance/holidays");
        set({ holidays: response?.data?.data || [] });
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to fetch holidays") });
      }
    },
    saveHoliday: async (payload) => {
      try {
        const response = await API.post(
          "/volunteer-attendance/holidays",
          payload,
        );
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to save holiday") });
        throw error;
      }
    },
    deleteHoliday: async (id) => {
      try {
        const response = await API.delete(
          `/volunteer-attendance/holidays/${id}`,
        );
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to delete holiday") });
        throw error;
      }
    },
    fetchDashboardMetrics: async () => {
      try {
        const response = await API.get(
          "/volunteer-attendance/dashboard-metrics",
        );
        set({ dashboardMetrics: response?.data?.data || null });
      } catch (error) {
        set({
          error: getErrorMessage(error, "Failed to fetch dashboard metrics"),
        });
      }
    },
    bulkMarkPresent: async (createdBy = 1) => {
      try {
        const response = await API.post("/volunteer-attendance/bulk-present", {
          created_by: createdBy,
        });
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed bulk mark present") });
        throw error;
      }
    },
    fetchReports: async (filters) => {
      try {
        const response = await API.get("/volunteer-attendance/reports", {
          params: filters,
        });
        set({ reports: response?.data?.data || [] });
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to fetch reports") });
      }
    },
    fetchOvertime: async (filters) => {
      try {
        const response = await API.get("/volunteer-attendance/overtime/my", {
          params: filters,
        });
        set({ overtimeRecords: response?.data?.data || [] });
      } catch (error) {
        set({
          error: getErrorMessage(error, "Failed to fetch overtime records"),
        });
      }
    },
    fetchPendingOvertime: async () => {
      try {
        const response = await API.get(
          "/volunteer-attendance/overtime/pending",
        );
        set({ overtimeRecords: response?.data?.data || [] });
      } catch (error) {
        set({
          error: getErrorMessage(error, "Failed to fetch pending overtime"),
        });
      }
    },
    saveOvertime: async (payload) => {
      try {
        const formattedPayload = {
          ...payload,
          ot_date: payload.ot_date || null,
          reason: payload.reason || null,
        };
        const response = await API.post(
          "/volunteer-attendance/overtime",
          formattedPayload,
        );
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to save overtime") });
        throw error;
      }
    },
    approveOvertime: async (id, updatedBy = 1) => {
      try {
        const response = await API.post(
          "/volunteer-attendance/overtime/approve",
          {
            id: Number(id),
            updated_by: Number(updatedBy),
          },
        );
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to approve overtime") });
        throw error;
      }
    },
    rejectOvertime: async (id, rejectionNote, updatedBy = 1) => {
      try {
        const response = await API.post(
          "/volunteer-attendance/overtime/reject",
          {
            id: Number(id),
            status: "rejected",
            rejection_note: rejectionNote,
            updated_by: Number(updatedBy),
          },
        );
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to reject overtime") });
        throw error;
      }
    },

    fetchSalarySettings: async () => {
      set({ loading: true, error: null });
      try {
        const response = await API.get("/volunteer-attendance/salary/settings");
        set({ salarySettings: response?.data?.data || null, loading: false });
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to fetch salary settings"), loading: false });
      }
    },
    saveSalarySettings: async (payload) => {
      set({ loading: true, error: null });
      try {
        const response = await API.post("/volunteer-attendance/salary/settings", payload);
        set({ salarySettings: response?.data?.data || null, loading: false });
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to save salary settings"), loading: false });
        throw error;
      }
    },
    fetchMonthlyPayroll: async (filters) => {
      set({ loading: true, error: null });
      try {
        const response = await API.get("/volunteer-attendance/salary/payroll", { params: filters });
        set({ monthlyPayroll: response?.data?.data || [], loading: false });
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to fetch monthly payroll"), loading: false });
      }
    },
    calculateMonthlySalary: async (month) => {
      set({ loading: true, error: null });
      try {
        const response = await API.post("/volunteer-attendance/salary/calculate", { month });
        // Refetch to include skipped (paid) records
        const res = await API.get("/volunteer-attendance/salary/payroll", { params: { month } });
        set({ monthlyPayroll: res?.data?.data || [], loading: false });
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to calculate salary"), loading: false });
        throw error;
      }
    },
    processSalaries: async (payload) => {
      set({ loading: true, error: null });
      try {
        const sanitized = {
          ...payload,
          user_ids: payload.user_ids.map(Number),
        };
        const response = await API.post("/volunteer-attendance/salary/process", sanitized);
        // Refresh payroll list after processing
        const res = await API.get("/volunteer-attendance/salary/payroll", { params: { month: payload.month } });
        set({ monthlyPayroll: res?.data?.data || [], loading: false });
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to process salaries"), loading: false });
        throw error;
      }
    },
    fetchSalaryHistory: async (search) => {
      set({ loading: true, error: null });
      try {
        const response = await API.get("/volunteer-attendance/salary/history", { params: { search } });
        set({ salaryHistory: response?.data?.data || [], loading: false });
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to fetch salary history"), loading: false });
      }
    },
    fetchSalaryAssignableUsers: async () => {
      set({ loading: true, error: null });
      try {
        const response = await API.get("/volunteer-attendance/salary/assignable-users");
        set({ salaryAssignableUsers: response?.data?.data || [], loading: false });
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to fetch salary assignable users"), loading: false });
      }
    },
    fetchAllUserSalaryAssignments: async () => {
      set({ loading: true, error: null });
      try {
        const response = await API.get("/volunteer-attendance/salary/assignments/all");
        set({ salaryAssignments: response?.data?.data || [], loading: false });
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to fetch salary assignments"), loading: false });
      }
    },
    saveUserSalaryAssignment: async (payload) => {
      set({ loading: true, error: null });
      try {
        const response = await API.post("/volunteer-attendance/salary/assignments", payload);
        set({ loading: false });
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to save salary assignment"), loading: false });
        throw error;
      }
    },
    deleteUserSalaryAssignment: async (id) => {
      set({ loading: true, error: null });
      try {
        const response = await API.delete(`/volunteer-attendance/salary/assignments/${id}`);
        set({ loading: false });
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to delete salary assignment"), loading: false });
        throw error;
      }
    },
    fetchAllUserSalaryComponents: async () => {
      set({ loading: true, error: null });
      try {
        const response = await API.get("/volunteer-attendance/salary/user-components/all");
        set({ userSalaryComponents: response?.data?.data || [], loading: false });
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to fetch user salary components"), loading: false });
      }
    },
    saveUserSalaryComponents: async (payload) => {
      set({ loading: true, error: null });
      try {
        const response = await API.post("/volunteer-attendance/salary/user-components", payload);
        set({ loading: false });
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to save user salary components"), loading: false });
        throw error;
      }
    },
    deleteUserSalaryComponents: async (id) => {
      set({ loading: true, error: null });
      try {
        const response = await API.delete(`/volunteer-attendance/salary/user-components/${id}`);
        set({ loading: false });
        return response;
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to delete user salary components"), loading: false });
        throw error;
      }
    },
    fetchNgoFundBalance: async () => {
      set({ loading: true, error: null });
      try {
        const response = await API.get("/volunteer-attendance/salary/ngo-fund-balance");
        set({ ngoFundBalance: response?.data?.data?.balance ?? null, loading: false });
      } catch (error) {
        set({ error: getErrorMessage(error, "Failed to fetch NGO fund balance"), loading: false });
      }
    },
  }),
);

export default useVolunteerAttendanceStore;
