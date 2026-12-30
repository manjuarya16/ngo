import React, { useEffect, useMemo, useState } from "react";
import { PageBreadcrumb } from "@/components";
import {
  useUserStore,
  useVolunteerAttendanceStore,
  useAuthStore,
} from "@/store";
import { useVolunteerStore } from "@/store/volunteerStore";
import useModuleAccess from "@/hooks/useModuleAccess";
import useRoleStore from "@/store/roleStore";
import { useAuthorization } from "@/hooks/useAuthorization";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import Swal from "sweetalert2";
import type {
  VolunteerAttendance,
  VolunteerAttendanceStatus,
  VolunteerAttendanceSettings,
  VolunteerHoliday,
  VolunteerShift,
  VolunteerShiftAssignment,
  VolunteerLeave,
} from "@/interface/volunteerAttendanceInterface";
import {
  clientAttendanceSchema,
  clientLeaveSchema,
  clientCompOdSchema,
  clientShiftSchema,
  clientShiftAssignSchema,
  clientHolidaySchema,
  clientSettingsSchema,
} from "@/schemas/volunteerattendenceSchema";

// Tabs & helpers
import {
  formatLocalDate,
  formatDate,
  formatTime,
  getDateInputValue,
} from "./components/constants";
import {
  computeStatusFromTimes,
  normalizeStatus,
  getUserInitials,
  getUserDetails,
  getCalendarCells,
  computeCalendarStats,
  filterTodayRecords,
  generateReportData,
  exportReportToCSV,
} from "./attendanceUILogic";

// Separate Tab Components
import DailyTab from "./components/tabs/DailyTab";
import CalendarTab from "./components/tabs/CalendarTab";
import LeavesTab from "./components/tabs/LeavesTab";
import ApplyLeaveTab from "./components/tabs/ApplyLeaveTab";
import OvertimeTab from "./components/tabs/OvertimeTab";
import ShiftsTab from "./components/tabs/ShiftsTab";
import HolidaysTab from "./components/tabs/HolidaysTab";
import ReportsTab from "./components/tabs/ReportsTab";
import SettingsTab from "./components/tabs/SettingsTab";

import "./attendance.css";

/* ─────────── Two-level navigation structure ─────────── */
const GROUPS = {
  log:      { label: "Attendance Log",   icon: "mgc_calendar_day_line",  tabs: ["daily", "calendar"] },
  requests: { label: "Requests",         icon: "mgc_file_list_line",     tabs: ["leaves", "apply", "overtime"] },
  reports:  { label: "Reports",          icon: "mgc_clipboard_line",     tabs: ["reports"], adminOnly: true },
  setup:    { label: "Setup & Settings", icon: "mgc_settings_4_line",    tabs: ["shifts", "holidays", "settings"], adminOnly: true },
} as const;

type GroupKey = keyof typeof GROUPS;

const TAB_LABEL: Record<string, string> = {
  daily: "Daily", calendar: "Calendar",
  leaves: "Leave Requests", apply: "Apply Leave", overtime: "Overtime",
  shifts: "Shifts", holidays: "Holidays", settings: "Policy Settings",
  reports: "Reports",
};

const TAB_GROUP: Record<string, GroupKey> = {};
(Object.keys(GROUPS) as GroupKey[]).forEach((g) =>
  GROUPS[g].tabs.forEach((t) => { TAB_GROUP[t] = g; })
);

const AVATAR_COLORS = ["#6366f1","#0891b2","#d97706","#059669","#db2777","#7c3aed","#e11d48","#16a34a"];
const avatarColor = (id: number) => AVATAR_COLORS[Math.abs(id) % AVATAR_COLORS.length];

/* ─────────── Component ─────────── */
const VolunteerAttendanceApp: React.FC = () => {
  const today = new Date();
  const { fetchUsers, users } = useUserStore();
  const { fetchVolunteers, volunteers } = useVolunteerStore();
  const { user } = useAuthStore();
  const { roles, fetchRoles } = useRoleStore();
  const {
    attendance,
    loading,
    settings,
    leaves,
    compOdRequests,
    overtimeRecords,
    shifts,
    shiftAssignments,
    holidays,
    dashboardMetrics,
    isAttendanceClosed,
    fetchAttendance: getAttendance,
    findAttendanceByDate,
    saveAttendance,
    deleteAttendance,
    fetchSettings,
    saveSettings,
    fetchLeaves,
    saveLeave,
    updateLeaveStatus,
    fetchCompOd,
    saveCompOd,
    updateCompOdStatus,
    fetchOvertime,
    fetchPendingOvertime,
    saveOvertime,
    approveOvertime,
    rejectOvertime,
    fetchShifts,
    saveShift,
    deleteShift,
    fetchShiftAssignments,
    saveShiftAssignment,
    deleteShiftAssignment,
    fetchHolidays,
    saveHoliday,
    deleteHoliday,
    fetchDashboardMetrics,
    bulkMarkPresent,
  } = useVolunteerAttendanceStore();

  const { user: currentUser } = useAuthorization();
  const { can_add, can_update, can_delete } = useModuleAccess(
    "volunteer-attendance",
  );

  // ── Navigation state ──
  const [activeGroup, setActiveGroup] = useState<GroupKey>("log");
  const [activeTab, setActiveTab] = useState<string>("daily");

  // ── View mode ──
  const [viewMode, setViewMode] = useState<"admin" | "volunteer" | "worker">(
    "volunteer",
  );

  // Date and filter selections
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());
  const [filterUserId, setFilterUserId] = useState<string>("");
  const [userSearch, setUserSearch] = useState<string>("");
  const [filterDay, setFilterDay] = useState<string>("");
  const [filterType, setFilterType] = useState<string>("All Types");
  const [filterStatus, setFilterStatus] = useState<string>("All Status");

  // ── Bulk daily attendance map (admin inline marking) ──
  const [bulkDailyMap, setBulkDailyMap] = useState<Record<number, string>>({});
  const [attendanceDate, setAttendanceDate] = useState<string>(formatLocalDate(today));
  const [dailyUserSearch, setDailyUserSearch] = useState<string>("");
  const [dailyTypeFilter, setDailyTypeFilter] = useState<string>("");

  // Modals & form entries state
  const [showManualEntryModal, setShowManualEntryModal] =
    useState<boolean>(false);
  const [showAddShiftForm, setShowAddShiftForm] = useState<boolean>(false);
  const [showAddHolidayForm, setShowAddHolidayForm] = useState<boolean>(false);
  const [selectedShiftId, setSelectedShiftId] = useState<number | null>(null);
  const [selectedShiftAssignmentId, setSelectedShiftAssignmentId] = useState<
    number | null
  >(null);
  const [selectedHolidayId, setSelectedHolidayId] = useState<number | null>(
    null,
  );
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [selectedRecordId, setSelectedRecordId] = useState<number | null>(null);
  const [manualForm, setManualForm] = useState({
    user_id: "",
    attendance_date: formatLocalDate(today),
    attendance_status: "full_day" as VolunteerAttendanceStatus,
    in_time: "09:30",
    out_time: "18:00",
    remarks: "",
  });

  // Tap checkin/checkout form (volunteer mode)
  const [tapFormData, setTapFormData] = useState({
    user_id: "",
    attendance_date: formatLocalDate(today),
    attendance_status: "full_day" as VolunteerAttendanceStatus,
    in_time: "",
    out_time: "",
    remarks: "",
  });
  const [tapStatusManuallySet, setTapStatusManuallySet] = useState(false);
  const [tapInLocked, setTapInLocked] = useState(false);
  const [tapOutLocked, setTapOutLocked] = useState(true);
  const [tapSaveDisabled, setTapSaveDisabled] = useState(false);

  // Apply Leave Forms State
  const [leaveForm, setLeaveForm] = useState({
    from_date: formatLocalDate(today),
    to_date: formatLocalDate(today),
    reason: "",
    attachment: "",
    contact_during_leave: "",
    reporting_to: "",
  });

  // Comp Off / OD Forms State
  const [compForm, setCompForm] = useState({
    request_type: "Compensatory Off" as any,
    date_worked: formatLocalDate(today),
    avail_comp_off_on: formatLocalDate(today),
    location_project: "",
    purpose_remarks: "",
  });

  // Overtime Forms State
  const [overtimeForm, setOvertimeForm] = useState({
    ot_date: formatLocalDate(today),
    in_time: "09:30",
    out_time: "18:00",
    expected_out_time: "18:00",
    ot_hours: 0,
    reason: "",
  });

  // Shift & Holidays Forms State
  const [shiftForm, setShiftForm] = useState({
    shift_name: "",
    start_time: "09:30",
    end_time: "18:00",
    is_flexible: false,
  });
  const [assignForm, setAssignForm] = useState({
    user_id: "",
    shift_id: "",
    effective_from: formatLocalDate(today),
    effective_to: "",
  });
  const [holidayForm, setHolidayForm] = useState({
    holiday_date: formatLocalDate(today),
    holiday_name: "",
    holiday_type: "National",
    applicable_to: "All",
  });

  // Reports filters
  const [reportFilterType, setReportFilterType] =
    useState<string>("Monthly Summary");
  const [reportFilterPeriod, setReportFilterPeriod] = useState<string>(
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`,
  );
  const [reportFilterDept, setReportFilterDept] =
    useState<string>("All Departments");
  const [reportFilterUserId, setReportFilterUserId] = useState<string>("");
  const [hasGeneratedReport, setHasGeneratedReport] = useState<boolean>(false);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<VolunteerAttendanceSettings>(
    {
      office_start_time: "09:30",
      office_end_time: "18:00",
      grace_period_mins: 15,
      late_mark_mins: 30,
      min_working_hours: 8,
      weekly_off: "Saturday & Sunday",
      auto_absent_time: "12:00",
      capture_method: "Manual Entry",
      casual_leave_per_year: 12,
      medical_leave_per_year: 15,
      earned_leave_per_year: 18,
      emergency_leave_per_year: 5,
      maternity_leave_days: 90,
      paternity_leave_days: 15,
      carry_forward_leaves: true,
      allow_leave_encashment: false,
      send_email_notifications: true,
      allow_wfh_requests: true,
    },
  );

  // Initial Auth & Users fetch
  useEffect(() => {
    fetchUsers(1, 1000);
    fetchVolunteers();
    fetchRoles();
    fetchSettings();
  }, [fetchUsers, fetchVolunteers, fetchRoles, fetchSettings]);

  // Handle Role Check to toggle Admin Mode
  const isAdmin = useMemo(() => {
    if (!user?.role_id) return false;
    if (Number(user.role_id) === 1) return true;
    const userRole = roles.find(
      (role) => Number(role.id) === Number(user.role_id),
    );
    return userRole?.name?.toLowerCase().includes("admin") ?? false;
  }, [roles, user?.role_id]);

  useEffect(() => {
    if (isAdmin) {
      setViewMode("admin");
    } else {
      setViewMode("volunteer");
    }
  }, [isAdmin]);

  // Set filter default for current user when in volunteer view
  useEffect(() => {
    const uid = currentUser?.id || user?.id;
    if (viewMode === "volunteer" && uid) {
      setFilterUserId(String(uid));
      setTapFormData((prev) => ({ ...prev, user_id: String(uid) }));
    }
  }, [viewMode, currentUser, user]);

  const buildFilters = () => {
    const filters: any = { month, year };
    if (viewMode === "admin") {
      if (filterUserId) filters.user_id = Number(filterUserId);
    } else {
      const uid = currentUser?.id || user?.id;
      if (uid) filters.user_id = Number(uid);
    }
    if (filterDay) filters.day = Number(filterDay);
    return filters;
  };

  const refreshAttendanceView = () => {
    getAttendance(viewMode === "admin" ? "admin" : "volunteer", buildFilters());
  };

  // Load metrics & tab details
  useEffect(() => {
    fetchDashboardMetrics();
    if (activeTab === "daily") {
      getAttendance(
        viewMode === "admin" ? "admin" : "volunteer",
        buildFilters(),
      );
    } else if (activeTab === "calendar") {
      getAttendance(
        viewMode === "admin" ? "admin" : "volunteer",
        buildFilters(),
      );
    } else if (activeTab === "leaves") {
      fetchLeaves({
        user_id:
          viewMode === "volunteer" ? currentUser?.id || user?.id : undefined,
      });
      fetchCompOd({
        user_id:
          viewMode === "volunteer" ? currentUser?.id || user?.id : undefined,
      });
    } else if (activeTab === "overtime") {
      if (viewMode === "admin") {
        fetchPendingOvertime();
      } else {
        fetchOvertime({
          user_id: currentUser?.id || user?.id,
        });
      }
    } else if (activeTab === "shifts") {
      fetchShifts();
      fetchShiftAssignments();
      fetchHolidays();
    } else if (activeTab === "holidays") {
      fetchHolidays();
    } else if (activeTab === "reports") {
      const parts = reportFilterPeriod.split("-");
      getAttendance("admin", {
        month: Number(parts[1]),
        year: Number(parts[0]),
      });
      fetchLeaves();
    } else if (activeTab === "settings") {
      fetchSettings();
    }
  }, [
    activeTab,
    month,
    year,
    filterUserId,
    filterDay,
    viewMode,
    reportFilterPeriod,
  ]);

  // Sync settings form state when settings object is loaded
  useEffect(() => {
    if (settings) {
      setSettingsForm({
        ...settings,
        office_start_time: settings.office_start_time?.slice(0, 5) || "09:30",
        office_end_time: settings.office_end_time?.slice(0, 5) || "18:00",
        auto_absent_time: settings.auto_absent_time?.slice(0, 5) || "12:00",
      });
    }
  }, [settings]);

  // Auto-tap load
  useEffect(() => {
    const uid = currentUser?.id || user?.id;
    if (!uid || activeTab !== "daily") return;

    const loadTapStatus = async () => {
      try {
        const found = await findAttendanceByDate(
          viewMode === "admin" ? "admin" : "volunteer",
          Number(uid),
          tapFormData.attendance_date,
        );
        if (found) {
          setTapFormData({
            user_id: String(found.user_id),
            attendance_date: found.attendance_date,
            attendance_status: found.attendance_status,
            in_time: found.in_time ? found.in_time.slice(0, 5) : "",
            out_time: found.out_time ? found.out_time.slice(0, 5) : "",
            remarks: found.remarks || "",
          });
          setTapInLocked(Boolean(found.in_time));
          setTapOutLocked(Boolean(found.out_time) || !found.in_time);
          setTapSaveDisabled(Boolean(found.in_time && found.out_time));
        } else {
          setTapFormData({
            user_id: String(uid),
            attendance_date: formatLocalDate(today),
            attendance_status: "full_day",
            in_time: "",
            out_time: "",
            remarks: "",
          });
          setTapInLocked(false);
          setTapOutLocked(true);
          setTapSaveDisabled(false);
        }
      } catch (err) {
        // Ignored
      }
    };
    loadTapStatus();
  }, [tapFormData.attendance_date, viewMode, activeTab, currentUser, user]);

  // derive tap status from timings
  useEffect(() => {
    if (tapStatusManuallySet) return;
    const computed = computeStatusFromTimes(
      tapFormData.in_time || null,
      tapFormData.out_time || null,
      null,
      settings,
    );
    setTapFormData((prev) => ({ ...prev, attendance_status: computed }));
  }, [
    tapFormData.in_time,
    tapFormData.out_time,
    tapStatusManuallySet,
    settings,
  ]);

  // ── Merged users + volunteers for admin daily inline marking ──
  const allAttendanceMembers = useMemo(() => {
    const memberMap = new Map<number, any>();
    (users || []).forEach((u: any) => {
      const numId = Number(u.id);
      if (numId) {
        memberMap.set(numId, { ...u, id: numId });
      }
    });
    (volunteers || []).forEach((v: any) => {
      const numId = Number(v.user_id || v.id);
      if (numId && !memberMap.has(numId)) {
        memberMap.set(numId, {
          id: numId,
          name: v.user_name || `${v.first_name || ""} ${v.last_name || ""}`.trim() || v.user_email,
          email: v.user_email || v.email,
          type: "Volunteer",
          role_type: "Volunteer",
        });
      }
    });
    return Array.from(memberMap.values());
  }, [users, volunteers]);

  const userOptions = useMemo(
    () =>
      allAttendanceMembers.map((u: any) => ({
        label: u.name || u.email || u.id,
        value: u.id,
      })),
    [allAttendanceMembers],
  );

  const currentUserDisplayName =
    currentUser?.name || user?.name || currentUser?.email || "Volunteer";

  const filteredUserOptions = useMemo(() => {
    if (!userSearch) return userOptions;
    const q = userSearch.toLowerCase();
    return userOptions.filter((o) => String(o.label).toLowerCase().includes(q));
  }, [userOptions, userSearch]);

  const dayOptions = useMemo(() => {
    const daysInMonth = new Date(year, month, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => i + 1);
  }, [month, year]);

  // ── Bulk mark active staff present ──
  const handleBulkMarkPresent = async () => {
    try {
      const response = await bulkMarkPresent(currentUser?.id || user?.id || 1);
      handleSuccessResponse("Bulk Attendance", "marked all present", response);
      fetchDashboardMetrics();
      getAttendance("admin", buildFilters());
    } catch (error) {
      handleErrorResponse("Bulk Attendance", "save", error);
    }
  };

  // Re-fetch attendance when attendanceDate or tab/viewMode changes (admin daily tab)
  useEffect(() => {
    if (viewMode !== "admin" || activeTab !== "daily") return;
    const d = new Date(attendanceDate + "T00:00:00");
    const m = d.getMonth() + 1;
    const y = d.getFullYear();
    setMonth(m);
    setYear(y);
    getAttendance("admin", { month: m, year: y });
  }, [attendanceDate, activeTab, viewMode]);

  // Sync bulkDailyMap with existing attendance records for attendanceDate
  // Also track which users already self-logged (locked from admin edit)
  const selfLoggedUserIds = useMemo(() => {
    const ids = new Set<number>();
    if (!attendance) return ids;
    attendance.forEach((rec: any) => {
      const recDate = rec.attendance_date ? rec.attendance_date.slice(0, 10) : "";
      if (recDate === attendanceDate && rec.user_id) {
        // A record is self-logged if created_by === user_id (volunteer logged their own)
        if (Number(rec.created_by) === Number(rec.user_id)) {
          ids.add(Number(rec.user_id));
        }
      }
    });
    return ids;
  }, [attendance, attendanceDate]);

  // Track which user IDs already have a saved record for attendanceDate
  const alreadySavedUserIds = useMemo(() => {
    const ids = new Set<number>();
    if (!attendance) return ids;
    attendance.forEach((rec: any) => {
      const recDate = rec.attendance_date ? rec.attendance_date.slice(0, 10) : "";
      if (recDate === attendanceDate && rec.user_id) {
        ids.add(Number(rec.user_id));
      }
    });
    return ids;
  }, [attendance, attendanceDate]);

  useEffect(() => {
    if (!attendance) return;
    const mapFromRecords: Record<number, string> = {};
    attendance.forEach((rec: any) => {
      const recDate = rec.attendance_date ? rec.attendance_date.slice(0, 10) : "";
      if (recDate === attendanceDate && rec.user_id) {
        mapFromRecords[Number(rec.user_id)] = rec.attendance_status;
      }
    });
    setBulkDailyMap(mapFromRecords);
  }, [attendance, attendanceDate]);

  // ── Admin: Mark all Full Day (inline) ──
  const handleMarkAllFullDay = () => {
    const map: Record<number, string> = {};
    filteredDailyUsers
      .filter((u: any) => !selfLoggedUserIds.has(Number(u.id)))
      .forEach((u: any) => { map[Number(u.id)] = "full_day"; });
    setBulkDailyMap((prev) => ({ ...prev, ...map }));
  };

  // ── Admin: Mark all Absent (inline) ──
  const handleMarkAllAbsent = () => {
    const map: Record<number, string> = {};
    filteredDailyUsers
      .filter((u: any) => !selfLoggedUserIds.has(Number(u.id)))
      .forEach((u: any) => { map[Number(u.id)] = "absent"; });
    setBulkDailyMap((prev) => ({ ...prev, ...map }));
  };

  // ── Admin: Save inline bulk attendance (skip self-logged users) ──
  const handleBulkSaveAttendance = async () => {
    const uid = currentUser?.id || user?.id;
    const entries = Object.entries(bulkDailyMap).filter(
      ([userId]) => !selfLoggedUserIds.has(Number(userId))
    );
    if (entries.length === 0) {
      Swal.fire("Nothing to save", "Please mark attendance for at least one member.", "info");
      return;
    }
    let saved = 0;
    let failed = 0;
    for (const [userId, status] of entries) {
      try {
        const payload = {
          user_id: Number(userId),
          attendance_date: attendanceDate,
          attendance_status: status as VolunteerAttendanceStatus,
          in_time: status === "full_day" || status === "second_half"
            ? (settings?.office_start_time?.slice(0, 5) || "09:30")
            : null,
          out_time: status === "full_day" || status === "first_half"
            ? (settings?.office_end_time?.slice(0, 5) || "18:00")
            : null,
          remarks: null,
          created_by: Number(uid || 1),
          updated_by: Number(uid || 1),
        };
        const parsed = clientAttendanceSchema.safeParse(payload);
        if (parsed.success) {
          await saveAttendance("admin", parsed.data);
          saved++;
        } else {
          failed++;
        }
      } catch {
        failed++;
      }
    }
    if (saved > 0) {
      Swal.fire({ icon: "success", title: "Success!", text: `Attendance saved for ${saved} member${saved !== 1 ? "s" : ""} successfully`, confirmButtonText: "OK" });
      fetchDashboardMetrics();
      const d = new Date(attendanceDate + "T00:00:00");
      getAttendance("admin", { month: d.getMonth() + 1, year: d.getFullYear() });
    }
    if (failed > 0) {
      Swal.fire("Partial Save", `${failed} record(s) could not be saved.`, "warning");
    }
  };

  // Open modal for manual entry
  const openManualEntryModal = (record?: VolunteerAttendance) => {
    if (record) {
      setSelectedRecordId(record.id);
      setManualForm({
        user_id: String(record.user_id),
        attendance_date: getDateInputValue(record.attendance_date),
        attendance_status: record.attendance_status,
        in_time: record.in_time ? record.in_time.slice(0, 5) : "",
        out_time: record.out_time ? record.out_time.slice(0, 5) : "",
        remarks: record.remarks || "",
      });
    } else {
      setSelectedRecordId(null);
      setManualForm({
        user_id: "",
        attendance_date: formatLocalDate(today),
        attendance_status: "full_day",
        in_time: "09:30",
        out_time: "18:00",
        remarks: "",
      });
    }
    setShowManualEntryModal(true);
  };

  const getFieldErrors = (issues: any[]) => {
    const errors = issues.reduce(
      (acc: Record<string, string>, i: any) => {
        const pathArr = Array.isArray(i.path) ? i.path : [];
        const key = pathArr.map((p: any) => String(p)).join(".");
        if (!acc[key]) acc[key] = i.message ?? "";
        return acc;
      },
      {} as Record<string, string>,
    );
    const firstMsg = issues[0]?.message;
    if (firstMsg) Swal.fire({ icon: "error", title: "Validation Error", text: firstMsg, confirmButtonText: "OK" });
    return errors;
  };

  // Save manual attendance (Admin)
  const saveManualEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const computed = computeStatusFromTimes(
      manualForm.in_time,
      manualForm.out_time,
      manualForm.attendance_status,
      settings,
    );
    const payload = {
      ...manualForm,
      in_time: manualForm.in_time === "" ? null : manualForm.in_time,
      out_time: manualForm.out_time === "" ? null : manualForm.out_time,
      user_id: Number(manualForm.user_id),
      attendance_status: manualForm.attendance_status || computed,
      created_by: Number(currentUser?.id || user?.id || 1),
      updated_by: Number(currentUser?.id || user?.id || 1),
    };

    const parsed = clientAttendanceSchema.safeParse(payload);
    if (!parsed.success) {
      setFormErrors(getFieldErrors(parsed.error.issues));
      return;
    }
    setFormErrors({});
    try {
      const response = await saveAttendance("admin", parsed.data);
      handleSuccessResponse("Attendance Entry", "saved successfully", response);
      setShowManualEntryModal(false);
      fetchDashboardMetrics();
      getAttendance("admin", buildFilters());
    } catch (error) {
      handleErrorResponse("Attendance Entry", "save", error);
    }
  };

  // Delete attendance record (Admin)
  const handleDeleteAttendance = async (id: number) => {
    const confirmed = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to delete this attendance record?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
    });
    if (!confirmed.isConfirmed) return;
    try {
      const response = await deleteAttendance(
        "admin",
        id,
        currentUser?.id || user?.id || 1,
      );
      handleSuccessResponse(
        "Attendance Record",
        "deleted successfully",
        response,
      );
      fetchDashboardMetrics();
      getAttendance("admin", buildFilters());
    } catch (error) {
      handleErrorResponse("Attendance Record", "delete", error);
    }
  };

  // Checkin Tap action (Volunteer)
  const handleTapIn = async () => {
    const uid = currentUser?.id || user?.id;
    if (!uid) return;

    const now = new Date();
    const currentInTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    try {
      const computed = computeStatusFromTimes(
        currentInTime,
        null,
        null,
        settings,
      );
      const payload = {
        user_id: Number(uid),
        attendance_date: tapFormData.attendance_date,
        in_time: currentInTime,
        out_time: null,
        attendance_status: computed,
        remarks: tapFormData.remarks || null,
        created_by: Number(uid),
        updated_by: Number(uid),
      };

      const response = await saveAttendance("volunteer", payload);
      handleSuccessResponse("Check In", "checked in successfully", response);

      setTapFormData((prev) => ({
        ...prev,
        in_time: currentInTime,
        attendance_status: computed,
      }));
      setTapInLocked(true);
      setTapOutLocked(false);
      fetchDashboardMetrics();
      refreshAttendanceView();
    } catch (error) {
      handleErrorResponse("Check In", "save", error);
    }
  };

  // Checkout Tap action (Volunteer)
  const handleTapOut = async () => {
    const uid = currentUser?.id || user?.id;
    if (!uid || !tapFormData.in_time) return;

    const now = new Date();
    const currentOutTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    try {
      const computed = computeStatusFromTimes(
        tapFormData.in_time,
        currentOutTime,
        null,
        settings,
      );
      const payload = {
        user_id: Number(uid),
        attendance_date: tapFormData.attendance_date,
        in_time: tapFormData.in_time,
        out_time: currentOutTime,
        attendance_status: computed,
        remarks: tapFormData.remarks || null,
        created_by: Number(uid),
        updated_by: Number(uid),
      };

      const response = await saveAttendance("volunteer", payload);
      handleSuccessResponse("Check Out", "checked out successfully", response);

      setTapFormData((prev) => ({
        ...prev,
        out_time: currentOutTime,
        attendance_status: computed,
      }));
      setTapOutLocked(true);
      setTapSaveDisabled(true);
      fetchDashboardMetrics();
      refreshAttendanceView();

      // ── Auto-submit OT if worked beyond standard shift and min_working_hours ──
      const minHours = settings?.min_working_hours
        ? Number(settings.min_working_hours)
        : 8;
      const expectedOutTime = settings?.office_end_time
        ? settings.office_end_time.slice(0, 5)
        : tapFormData.in_time;

      const parseToHours = (t: string) => {
        const [h, m] = t.split(":").map(Number);
        return h + (m || 0) / 60;
      };
      const inHours = parseToHours(tapFormData.in_time);
      const outHours = parseToHours(currentOutTime);
      let workedHours = outHours - inHours;
      if (workedHours < 0) workedHours += 24;

      const expectedOutHours = parseToHours(expectedOutTime);
      
      let shiftDuration = minHours;
      if (settings?.office_start_time && settings?.office_end_time) {
        const officeStartHours = parseToHours(settings.office_start_time.slice(0, 5));
        const officeEndHours = parseToHours(settings.office_end_time.slice(0, 5));
        shiftDuration = officeEndHours - officeStartHours;
        if (shiftDuration < 0) shiftDuration += 24;
      }

      let otHours = 0;
      if (workedHours >= minHours) {
        if (settings?.office_end_time) {
          let otByOffice = outHours - expectedOutHours;
          if (otByOffice < 0) otByOffice += 24;
          const extraWorked = Math.max(0, workedHours - shiftDuration);
          otHours = Math.min(otByOffice, extraWorked);
        } else {
          otHours = Math.max(0, workedHours - minHours);
        }
      }
      otHours = Number(otHours.toFixed(2));

      if (otHours > 0) {
        try {
          await saveOvertime({
            user_id: Number(uid),
            ot_date: tapFormData.attendance_date,
            in_time: tapFormData.in_time,
            out_time: currentOutTime,
            expected_out_time: expectedOutTime,
            ot_hours: otHours,
            status: "pending",
            created_by: Number(uid),
            updated_by: Number(uid),
          });
        } catch (err) {
          console.error("Failed to save overtime:", err);
          handleErrorResponse("Overtime", "save", err);
        }
      }
    } catch (error) {
      handleErrorResponse("Check Out", "save", error);
    }
  };

  // Mark absent (Volunteer)
  const handleMarkAbsent = async () => {
    const uid = currentUser?.id || user?.id;
    if (!uid) return;
    try {
      const payload = {
        user_id: Number(uid),
        attendance_date: tapFormData.attendance_date,
        in_time: null,
        out_time: null,
        attendance_status: "absent" as any,
        remarks: "Marked absent by user",
        created_by: Number(uid),
        updated_by: Number(uid),
      };
      const response = await saveAttendance("volunteer", payload);
      handleSuccessResponse("Status Update", "marked absent", response);
      setTapInLocked(true);
      setTapOutLocked(true);
      setTapSaveDisabled(true);
      fetchDashboardMetrics();
      refreshAttendanceView();
    } catch (error) {
      handleErrorResponse("Status Update", "save", error);
    }
  };

  const isWeeklyOffDate = (dateStr?: string) => {
    if (!dateStr) return false;
    const day = new Date(`${dateStr}T00:00:00`).getDay();
    const weeklyOff = settingsForm.weekly_off || "Saturday & Sunday";

    if (weeklyOff === "Saturday & Sunday") return day === 0 || day === 6;
    if (weeklyOff === "Sunday Only") return day === 0;
    return false;
  };

  const isHolidayDate = (dateStr?: string) => {
    if (!dateStr) return false;
    return holidays.some((holiday: any) => {
      const holidayDate = holiday?.holiday_date?.slice(0, 10);
      return holidayDate === dateStr;
    });
  };

  const getLeaveDateValidationError = (dateStr?: string) => {
    if (!dateStr) return "";
    if (isHolidayDate(dateStr)) {
      return "This date is already marked as a holiday.";
    }
    if (isWeeklyOffDate(dateStr)) {
      return "This date falls on the configured weekly off.";
    }
    return "";
  };

  const validateLeaveDateRange = (fromDate?: string, toDate?: string) => {
    const cleanFrom = fromDate || leaveForm.from_date;
    const cleanTo = toDate || leaveForm.to_date;

    if (!cleanFrom || !cleanTo) return "";

    const from = new Date(`${cleanFrom}T00:00:00`);
    const to = new Date(`${cleanTo}T00:00:00`);
    if (from > to) {
      return "From date cannot be after To date.";
    }

    const invalidDates: string[] = [];
    const current = new Date(from);
    while (current <= to) {
      const dateStr = formatLocalDate(current);
      if (isHolidayDate(dateStr) || isWeeklyOffDate(dateStr)) {
        invalidDates.push(dateStr);
      }
      current.setDate(current.getDate() + 1);
    }

    if (invalidDates.length > 0) {
      return `Leave cannot include ${invalidDates[0]} because it falls on a holiday or weekly off.`;
    }

    return "";
  };

  const handleLeaveDateInput = (fieldName: "from_date" | "to_date", value: string) => {
    const nextForm = {
      ...leaveForm,
      [fieldName]: value,
    };

    const fromValue = fieldName === "from_date" ? value : nextForm.from_date;
    const toValue = fieldName === "to_date" ? value : nextForm.to_date;

    if (fieldName === "from_date") {
      nextForm.to_date = value;
    }

    setLeaveForm(nextForm);

    const specificError = getLeaveDateValidationError(
      fieldName === "from_date" ? fromValue : toValue,
    );
    if (specificError) {
      setFormErrors((prev) => ({ ...prev, [fieldName]: specificError }));
      return;
    }

    const rangeError = validateLeaveDateRange(fromValue, toValue);
    if (rangeError) {
      setFormErrors((prev) => ({
        ...prev,
        from_date: rangeError,
        to_date: rangeError,
      }));
      return;
    }

    setFormErrors((prev) => {
      const next = { ...prev };
      delete next.from_date;
      delete next.to_date;
      return next;
    });
  };

  // Submit Leave application
  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    const uid = currentUser?.id || user?.id;
    if (!uid) return;

    const rangeError = validateLeaveDateRange(leaveForm.from_date, leaveForm.to_date);
    if (rangeError) {
      setFormErrors({
        from_date: rangeError,
        to_date: rangeError,
      });
      return;
    }

    const payload = {
      ...leaveForm,
      user_id: Number(uid),
      reporting_to: leaveForm.reporting_to
        ? Number(leaveForm.reporting_to)
        : undefined,
      status: "pending" as const,
      created_by: Number(uid),
      updated_by: Number(uid),
      reason: leaveForm.reason || undefined,
      attachment: leaveForm.attachment || undefined,
      contact_during_leave: leaveForm.contact_during_leave || undefined,
    };

    const parsed = clientLeaveSchema.safeParse(payload);
    if (!parsed.success) {
      setFormErrors(getFieldErrors(parsed.error.issues));
      return;
    }
    setFormErrors({});
    try {
      const normalized: VolunteerLeave = {
        ...parsed.data,
        reason: parsed.data.reason ?? undefined,
        attachment: parsed.data.attachment ?? undefined,
        contact_during_leave: parsed.data.contact_during_leave ?? undefined,
        reporting_to: parsed.data.reporting_to ?? undefined,
      };
      const response = await saveLeave(normalized);
      handleSuccessResponse(
        "Leave Application",
        "submitted successfully",
        response,
      );
      setLeaveForm({
        from_date: formatLocalDate(today),
        to_date: formatLocalDate(today),
        reason: "",
        attachment: "",
        contact_during_leave: "",
        reporting_to: "",
      });
      fetchLeaves({ user_id: uid });
    } catch (error) {
      handleErrorResponse("Leave Application", "apply", error);
    }
  };

  // Submit Comp Off & OD Requests
  const handleApplyCompOd = async (e: React.FormEvent) => {
    e.preventDefault();
    const uid = currentUser?.id || user?.id;
    if (!uid) return;

    const payload = {
      ...compForm,
      user_id: Number(uid),
      status: "pending" as const,
      created_by: Number(uid),
      updated_by: Number(uid),
    };

    const parsed = clientCompOdSchema.safeParse(payload);
    if (!parsed.success) {
      setFormErrors(getFieldErrors(parsed.error.issues));
      return;
    }
    setFormErrors({});
    try {
      const response = await saveCompOd(parsed.data);
      handleSuccessResponse(
        "Request Submission",
        "submitted successfully",
        response,
      );
      setCompForm({
        request_type: "Compensatory Off",
        date_worked: formatLocalDate(today),
        avail_comp_off_on: formatLocalDate(today),
        location_project: "",
        purpose_remarks: "",
      });
      fetchCompOd({ user_id: uid });
    } catch (error) {
      handleErrorResponse("Request Submission", "submit", error);
    }
  };

  // Leave approval / rejection
  const handleReviewLeave = async (
    id: number,
    status: "approved" | "rejected",
  ) => {
    try {
      const response = await updateLeaveStatus(
        id,
        status,
        currentUser?.id || user?.id || 1,
      );
      handleSuccessResponse("Leave Request", `marked as ${status}`, response);
      fetchLeaves();
    } catch (error) {
      handleErrorResponse("Leave Request Update", "update", error);
    }
  };

  // Comp Off/OD approval
  const handleReviewCompOd = async (
    id: number,
    status: "approved" | "rejected",
  ) => {
    try {
      const response = await updateCompOdStatus(
        id,
        status,
        currentUser?.id || user?.id || 1,
      );
      handleSuccessResponse("Request", `marked as ${status}`, response);
      fetchCompOd();
    } catch (error) {
      handleErrorResponse("Request Status Update", "update", error);
    }
  };

  // Overtime Handlers
  const handleApproveOvertime = async (id: number) => {
    try {
      const response = await approveOvertime(
        id,
        currentUser?.id || user?.id || 1,
      );
      handleSuccessResponse(
        "Overtime Request",
        "approved successfully",
        response,
      );
      fetchPendingOvertime();
    } catch (error) {
      handleErrorResponse("Overtime Approval", "approve", error);
    }
  };

  const handleRejectOvertime = async (id: number, rejectionNote: string) => {
    try {
      const response = await rejectOvertime(
        id,
        rejectionNote,
        currentUser?.id || user?.id || 1,
      );
      handleSuccessResponse(
        "Overtime Request",
        "rejected successfully",
        response,
      );
      fetchPendingOvertime();
    } catch (error) {
      handleErrorResponse("Overtime Rejection", "reject", error);
    }
  };

  // Shift Creation
  const handleAddShift = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...shiftForm,
      is_flexible: Boolean(shiftForm.is_flexible),
      start_time: shiftForm.is_flexible
        ? undefined
        : shiftForm.start_time || undefined,
      end_time: shiftForm.is_flexible
        ? undefined
        : shiftForm.end_time || undefined,
      ...(selectedShiftId ? { id: Number(selectedShiftId) } : {}),
    };
    const parsed = clientShiftSchema.safeParse(payload);
    if (!parsed.success) {
      setFormErrors(getFieldErrors(parsed.error.issues));
      return;
    }
    setFormErrors({});
    try {
      const response = await saveShift(parsed.data);
      handleSuccessResponse(
        selectedShiftId ? "Shift update" : "Shift creation",
        selectedShiftId ? "updated successfully" : "saved shift pattern",
        response,
      );
      setShiftForm({
        shift_name: "",
        start_time: "09:30",
        end_time: "18:00",
        is_flexible: false,
      });
      setSelectedShiftId(null);
      setShowAddShiftForm(false);
      fetchShifts();
    } catch (error) {
      handleErrorResponse("Shift Creation", "save", error);
    }
  };

  // Assign shift to member
  const handleAssignShift = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...assignForm,
      ...(selectedShiftAssignmentId
        ? { id: Number(selectedShiftAssignmentId) }
        : {}),
      user_id: Number(assignForm.user_id),
      shift_id: Number(assignForm.shift_id),
      effective_to: assignForm.effective_to || undefined,
      created_by: currentUser?.id || user?.id || 1,
      updated_by: currentUser?.id || user?.id || 1,
    };
    const parsed = clientShiftAssignSchema.safeParse(payload);
    if (!parsed.success) {
      setFormErrors(getFieldErrors(parsed.error.issues));
      return;
    }
    setFormErrors({});
    try {
      const response = await saveShiftAssignment(parsed.data);
      handleSuccessResponse(
        "Shift assignment",
        selectedShiftAssignmentId
          ? "updated successfully"
          : "assigned successfully",
        response,
      );
      setAssignForm({
        user_id: "",
        shift_id: "",
        effective_from: formatLocalDate(today),
        effective_to: "",
      });
      setSelectedShiftAssignmentId(null);
      fetchShiftAssignments();
    } catch (error) {
      handleErrorResponse("Shift Assignment", "save", error);
    }
  };

  const handleEditShiftAssignment = (assignment: VolunteerShiftAssignment) => {
    setAssignForm({
      user_id: String(assignment.user_id),
      shift_id: String(assignment.shift_id),
      effective_from: assignment.effective_from
        ? assignment.effective_from.slice(0, 10)
        : formatLocalDate(today),
      effective_to: assignment.effective_to
        ? assignment.effective_to.slice(0, 10)
        : "",
    });
    setSelectedShiftAssignmentId(assignment.id ?? null);
  };

  const handleDeleteShiftAssignment = async (id: number) => {
    const confirmed = await Swal.fire({
      title: "Delete Shift Assignment?",
      text: "This will remove the member's active shift assignment.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
    });
    if (!confirmed.isConfirmed) return;

    try {
      const response = await deleteShiftAssignment(id);
      handleSuccessResponse(
        "Shift assignment deletion",
        "deleted successfully",
        response,
      );
      if (selectedShiftAssignmentId === id) {
        setAssignForm({
          user_id: "",
          shift_id: "",
          effective_from: formatLocalDate(today),
          effective_to: "",
        });
        setSelectedShiftAssignmentId(null);
      }
      fetchShiftAssignments();
    } catch (error) {
      handleErrorResponse("Shift assignment deletion", "delete", error);
    }
  };

  const handleEditShift = (shift: VolunteerShift) => {
    setShiftForm({
      shift_name: shift.shift_name,
      start_time: shift.start_time?.slice(0, 5) || "09:30",
      end_time: shift.end_time?.slice(0, 5) || "18:00",
      is_flexible: shift.is_flexible,
    });
    setSelectedShiftId(shift.id ?? null);
    setShowAddShiftForm(true);
  };

  const handleDeleteShift = async (id: number) => {
    const confirmed = await Swal.fire({
      title: "Delete Shift?",
      text: "This will remove the shift pattern permanently.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
    });
    if (!confirmed.isConfirmed) return;

    try {
      const response = await deleteShift(id);
      handleSuccessResponse("Shift deletion", "deleted successfully", response);
      fetchShifts();
      fetchShiftAssignments();
    } catch (error) {
      handleErrorResponse("Shift deletion", "delete", error);
    }
  };

  const handleEditHoliday = (holiday: VolunteerHoliday) => {
    setHolidayForm({
      holiday_date: holiday.holiday_date
        ? holiday.holiday_date.slice(0, 10)
        : formatLocalDate(today),
      holiday_name: holiday.holiday_name,
      holiday_type: holiday.holiday_type,
      applicable_to: "All",
    });
    setSelectedHolidayId(holiday.id ?? null);
    setShowAddHolidayForm(true);
  };

  const handleDeleteHoliday = async (id: number) => {
    const confirmed = await Swal.fire({
      title: "Delete Holiday?",
      text: "This will remove the holiday entry permanently.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
    });
    if (!confirmed.isConfirmed) return;

    try {
      const response = await deleteHoliday(id);
      handleSuccessResponse(
        "Holiday deletion",
        "deleted successfully",
        response,
      );
      fetchHolidays();
    } catch (error) {
      handleErrorResponse("Holiday deletion", "delete", error);
    }
  };

  // Holiday creation
  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...holidayForm,
      holiday_date: holidayForm.holiday_date.slice(0, 10),
      applicable_to: "All",
      ...(selectedHolidayId ? { id: Number(selectedHolidayId) } : {}),
    };
    const parsed = clientHolidaySchema.safeParse(payload);
    if (!parsed.success) {
      setFormErrors(getFieldErrors(parsed.error.issues));
      return;
    }
    setFormErrors({});
    try {
      const response = await saveHoliday(parsed.data);
      handleSuccessResponse(
        selectedHolidayId ? "Holiday update" : "Holiday creation",
        selectedHolidayId ? "updated successfully" : "saved holiday",
        response,
      );
      setHolidayForm({
        holiday_date: formatLocalDate(today),
        holiday_name: "",
        holiday_type: "National",
        applicable_to: "All",
      });
      setSelectedHolidayId(null);
      setShowAddHolidayForm(false);
      fetchHolidays();
    } catch (error) {
      handleErrorResponse("Holiday Creation", "save", error);
    }
  };

  // Settings Save
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = clientSettingsSchema.safeParse(settingsForm);
    if (!parsed.success) {
      setFormErrors(getFieldErrors(parsed.error.issues));
      return;
    }
    setFormErrors({});
    try {
      const response = await saveSettings(parsed.data);
      handleSuccessResponse(
        "Attendance Settings",
        "saved successfully",
        response,
      );
    } catch (error) {
      handleErrorResponse("Attendance Settings", "save", error);
    }
  };

  // Build calendar matrix
  const calendarCells = useMemo(() => {
    return getCalendarCells(month, year);
  }, [month, year]);

  // Compute stats for selected member's calendar
  const calendarRecords = useMemo(() => {
    const uid =
      viewMode === "admin" && filterUserId
        ? Number(filterUserId)
        : currentUser?.id || user?.id;
    return attendance.filter((r) => Number(r.user_id) === Number(uid));
  }, [attendance, filterUserId, viewMode, currentUser, user]);

  const calendarStats = useMemo(() => {
    return computeCalendarStats(calendarRecords, holidays, month, year);
  }, [calendarRecords, holidays, month, year]);

  const getUserDetailsBound = (userId: number) => {
    return getUserDetails(userId, users || [], roles || []);
  };

  // Map filters list for today's table — uses attendanceDate (the date picker) instead of hardcoded today
  const todayRecordsList = useMemo(() => {
    return filterTodayRecords(
      attendance,
      attendanceDate,
      filterDay,
      userSearch,
      filterType,
      filterStatus,
      getUserDetailsBound,
    );
  }, [
    attendance,
    attendanceDate,
    filterDay,
    userSearch,
    filterType,
    filterStatus,
    users,
    roles,
  ]);

  // ── Filtered users list for admin daily inline marking ──
  const filteredDailyUsers = useMemo(() => {
    return allAttendanceMembers.filter((u: any) => {
      const nameMatch = !dailyUserSearch ||
        (u.name || u.email || "").toLowerCase().includes(dailyUserSearch.toLowerCase());
      const typeMatch = !dailyTypeFilter || (u.type || u.role_type || "") === dailyTypeFilter;
      return nameMatch && typeMatch;
    });
  }, [allAttendanceMembers, dailyUserSearch, dailyTypeFilter]);

  // ── Bulk daily stats (for admin inline mode) ──
  const bulkDailyStats = useMemo(() => {
    const counts = { full_day: 0, first_half: 0, second_half: 0, absent: 0 };
    Object.values(bulkDailyMap).forEach((v) => {
      if (v in counts) (counts as any)[v]++;
    });
    return counts;
  }, [bulkDailyMap]);

  const activeLeavesCount = useMemo(
    () => leaves.filter((l) => l.status === "pending").length,
    [leaves],
  );
  const activeCompOdCount = useMemo(
    () => compOdRequests.filter((c) => c.status === "pending").length,
    [compOdRequests],
  );
  const pendingOtCount = useMemo(
    () => overtimeRecords.filter((o) => o.status === "pending").length,
    [overtimeRecords],
  );
  const totalPendingCount = activeLeavesCount + activeCompOdCount + pendingOtCount;

  // Client-side report generation data table computation
  const reportsData = useMemo(() => {
    return generateReportData(
      reportFilterType,
      reportFilterPeriod,
      reportFilterDept,
      reportFilterUserId,
      attendance,
      users,
      roles,
      leaves,
      settings,
    );
  }, [
    reportFilterType,
    reportFilterPeriod,
    reportFilterDept,
    reportFilterUserId,
    attendance,
    users,
    roles,
    leaves,
    settings,
  ]);

  // Generate Report Form Submission
  const handleGenerateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportFilterPeriod || !reportFilterPeriod.includes("-")) {
      Swal.fire("Error", "Please select a valid month period", "error");
      return;
    }
    const [yearStr, monthStr] = reportFilterPeriod.split("-");
    const yearValue = Number(yearStr);
    const monthValue = Number(monthStr);

    try {
      await getAttendance("admin", { month: monthValue, year: yearValue });
      await fetchLeaves();
      setHasGeneratedReport(true);
    } catch (error) {
      handleErrorResponse("Reports", "fetch", error);
    }
  };

  // Export report to Excel (CSV format)
  const handleExportReport = () => {
    if (reportsData.length === 0) {
      Swal.fire(
        "No Data",
        "Please generate a report first before exporting.",
        "warning",
      );
      return;
    }
    const selectedUser = users.find((u) => String(u.id) === reportFilterUserId);
    exportReportToCSV(
      reportFilterType,
      reportFilterPeriod,
      reportsData,
      selectedUser?.name || selectedUser?.email,
    );
  };

  /* ── Navigation helpers ── */
  const switchGroup = (g: GroupKey) => {
    if ((GROUPS[g] as any).adminOnly && viewMode !== "admin") return;
    setActiveGroup(g);
    const firstTab = GROUPS[g].tabs[0];
    setActiveTab(firstTab);
  };

  const switchTab = (tab: string) => {
    const g = TAB_GROUP[tab];
    if (g) setActiveGroup(g);
    setActiveTab(tab);
  };

  const visibleGroups = (Object.keys(GROUPS) as GroupKey[]).filter(
    (g) => !(GROUPS[g] as any).adminOnly || viewMode === "admin",
  );

  const currentGroupTabs = GROUPS[activeGroup]?.tabs || [];

  /* ── tabProps passed to all tab components ── */
  const tabProps = {
    today,
    isAdmin,
    viewMode,
    loading,
    currentUserDisplayName,
    userOptions,
    filteredUserOptions,
    getUserDetails: getUserDetailsBound,
    getUserInitials,
    tapFormData,
    setTapFormData,
    tapInLocked,
    tapOutLocked,
    tapSaveDisabled,
    tapStatusManuallySet,
    setTapStatusManuallySet,
    handleTapIn,
    handleTapOut,
    handleMarkAbsent,
    calendarStats,
    showManualEntryModal,
    setShowManualEntryModal,
    selectedRecordId,
    manualForm,
    setManualForm,
    saveManualEntry,
    openManualEntryModal,
    handleDeleteAttendance,
    handleBulkMarkPresent,
    isAttendanceClosed,
    filterType,
    setFilterType,
    userSearch,
    setUserSearch,
    filterStatus,
    setFilterStatus,
    filterUserId,
    setFilterUserId,
    filterDay,
    setFilterDay,
    dayOptions,
    todayRecordsList,
    month,
    setMonth,
    year,
    setYear,
    calendarCells,
    calendarRecords,
    holidays,
    formatLocalDate,
    leaves,
    compOdRequests,
    handleReviewLeave,
    handleReviewCompOd,
    leaveForm,
    setLeaveForm,
    compForm,
    setCompForm,
    handleApplyLeave,
    handleApplyCompOd,
    shifts,
    shiftAssignments,
    shiftForm,
    setShiftForm,
    selectedShiftId,
    selectedShiftAssignmentId,
    setSelectedShiftAssignmentId,
    showAddShiftForm,
    setShowAddShiftForm,
    setSelectedShiftId,
    assignForm,
    setAssignForm,
    handleAddShift,
    handleEditShift,
    handleDeleteShift,
    handleAssignShift,
    handleEditShiftAssignment,
    handleDeleteShiftAssignment,
    holidayForm,
    setHolidayForm,
    selectedHolidayId,
    showAddHolidayForm,
    setShowAddHolidayForm,
    setSelectedHolidayId,
    handleAddHoliday,
    handleEditHoliday,
    handleDeleteHoliday,
    formatLocalDateToday: formatLocalDate(today),
    reports: reportsData,
    reportFilterType,
    setReportFilterType,
    reportFilterPeriod,
    setReportFilterPeriod,
    reportFilterDept,
    setReportFilterDept,
    reportFilterUserId,
    setReportFilterUserId,
    hasGeneratedReport,
    handleGenerateReport,
    handleExportReport,
    settingsForm,
    setSettingsForm,
    handleSaveSettings,
    currentUser,
    user,
    formErrors,
    clearError: (key: string) =>
      setFormErrors((prev) => {
        const n = { ...prev };
        delete n[key];
        return n;
      }),
    handleLeaveDateInput,
    getLeaveDateValidationError,
    validateLeaveDateRange,
    // ── Bulk daily (admin inline marking) ──
    users,
    bulkDailyMap,
    setBulkDailyMap,
    attendanceDate,
    setAttendanceDate,
    dailyUserSearch,
    setDailyUserSearch,
    dailyTypeFilter,
    setDailyTypeFilter,
    filteredDailyUsers,
    bulkDailyStats,
    handleBulkSaveAttendance,
    handleMarkAllFullDay,
    handleMarkAllAbsent,
    avatarColor,
    selfLoggedUserIds,
    alreadySavedUserIds,
  };

  const renderTab = () => {
    switch (activeTab) {
      case "daily":
        return <DailyTab {...tabProps} />;
      case "calendar":
        return <CalendarTab {...tabProps} />;
      case "leaves":
        return <LeavesTab {...tabProps} />;
      case "apply":
        return <ApplyLeaveTab {...tabProps} />;
      case "overtime":
        return (
          <OvertimeTab
            {...tabProps}
            overtimeRecords={overtimeRecords}
            handleApproveOvertime={handleApproveOvertime}
            handleRejectOvertime={handleRejectOvertime}
          />
        );
      case "shifts":
        return <ShiftsTab {...tabProps} />;
      case "holidays":
        return <HolidaysTab {...tabProps} />;
      case "reports":
        return <ReportsTab {...tabProps} />;
      case "settings":
        return <SettingsTab {...tabProps} />;
      default:
        return null;
    }
  };

  return (
    <div className="attn-module">
      <PageBreadcrumb
        name="Attendance & Leaves"
        title="Attendance Management"
        breadCrumbItems={["Apps", "Volunteer Attendance"]}
      />

      {/* ── Sticky Module Bar ── */}
      <div className="attn-module-bar">
        <div className="attn-topbar">
          <div className="attn-topbar-row">
            <div>
              <h1>Attendance Management</h1>
              <p>
                {activeGroup === "log" && activeTab === "daily" && "Attendance Log · Mark today's status for every member."}
                {activeGroup === "log" && activeTab === "calendar" && "Attendance Log · Review attendance history across the month."}
                {activeGroup === "requests" && activeTab === "leaves" && "Requests · Review and approve pending leave requests."}
                {activeGroup === "requests" && activeTab === "apply" && "Requests · Submit a leave or comp-off / on-duty request."}
                {activeGroup === "requests" && activeTab === "overtime" && "Requests · Review overtime worked beyond scheduled hours."}
                {activeGroup === "reports" && "Reports · Generate and export attendance data."}
                {activeGroup === "setup" && activeTab === "shifts" && "Setup & Settings · Manage shift patterns and assignments."}
                {activeGroup === "setup" && activeTab === "holidays" && "Setup & Settings · Declared holidays and working-day calendar."}
                {activeGroup === "setup" && activeTab === "settings" && "Setup & Settings · Office timings and leave policy."}
              </p>
            </div>
            <div className="attn-topbar-actions">
              {viewMode === "admin" && totalPendingCount > 0 && (
                <button
                  className="attn-pending-pill"
                  onClick={() => switchGroup("requests")}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
                  </svg>
                  {totalPendingCount} pending
                </button>
              )}
            </div>
          </div>

          {/* Primary tab strip */}
          <div className="attn-tabs-strip">
            {visibleGroups.map((g) => (
              <button
                key={g}
                className={`attn-tab-btn${activeGroup === g ? " active" : ""}`}
                onClick={() => switchGroup(g)}
              >
                <i className={`${GROUPS[g].icon} text-base`} />
                {GROUPS[g].label}
              </button>
            ))}
          </div>
        </div>

        {/* Secondary subtabs */}
        {currentGroupTabs.length > 1 && (
          <div className="attn-subtabs-wrap">
            <div className="attn-subtabs">
              {currentGroupTabs.map((t) => (
                <button
                  key={t}
                  className={`attn-subtab-btn${activeTab === t ? " active" : ""}`}
                  onClick={() => switchTab(t)}
                >
                  {TAB_LABEL[t]}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Tab content ── */}
      <div>
        {renderTab()}
      </div>
    </div>
  );
};

export default VolunteerAttendanceApp;
