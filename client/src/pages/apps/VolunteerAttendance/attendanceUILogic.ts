import type {
  AttendanceStatusOption,
  CalendarCell,
  CalendarStats,
  DateParts,
  UserDetails,
  VolunteerAttendanceStatus,
} from "@/interface/volunteerAttendanceInterface";

export const extractDateParts = (
  value?: string,
): DateParts | null => {
  if (!value) return null;
  const match = value.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
};

export const extractTimeParts = (value?: string): string | null => {
  if (!value) return null;
  const match = value.match(/(\d{2}):(\d{2})/);
  if (!match) return null;
  return `${match[1]}:${match[2]}`;
};

export const normalizeStatus = (status: string | null | undefined): string => {
  if (!status) return "";
  const s = String(status).toLowerCase().trim();
  if (s === "present" || s === "full_day" || s === "fullday") return "full_day";
  if (s === "half_day" || s === "halfday" || s === "first_half" || s === "firsthalf") return "first_half";
  if (s === "second_half" || s === "secondhalf") return "second_half";
  if (s === "absent") return "absent";
  if (s === "leave" || s === "on_leave" || s === "on leave") return "leave";
  if (s === "wfh") return "wfh";
  return s;
};

export const formatStatus = (
  value: string,
  attendanceOptions: AttendanceStatusOption[],
) => {
  if (value === "wfh") return "WFH";
  if (value === "leave") return "On Leave";
  return (
    attendanceOptions.find((option) => option.value === value)?.label ||
    value ||
    "-"
  );
};

export const computeStatusFromTimes = (
  inTime?: string | null,
  outTime?: string | null,
  existing?: string | null,
  settings?: any,
): VolunteerAttendanceStatus => {
  if (existing) return existing as VolunteerAttendanceStatus;
  if (!inTime && !outTime) return "absent" as VolunteerAttendanceStatus;
  const parse = (t: string) => {
    const [hh, mm] = t.split(":");
    return Number(hh) + Number(mm || "0") / 60;
  };

  const minWorkingHours = settings?.min_working_hours
    ? Number(settings.min_working_hours)
    : 8;
  const halfWorkingHours = minWorkingHours / 2;

  let midDayHour = 12;
  if (settings?.office_start_time) {
    try {
      const officeStart = parse(settings.office_start_time);
      midDayHour = officeStart + halfWorkingHours;
    } catch (e) {}
  }

  if (!inTime || !outTime) {
    const t = inTime || outTime || "00:00";
    try {
      const val = parse(t);
      return (
        val < midDayHour ? "first_half" : "second_half"
      ) as VolunteerAttendanceStatus;
    } catch (e) {
      return "first_half" as VolunteerAttendanceStatus;
    }
  }
  try {
    const start = parse(inTime);
    const end = parse(outTime);
    let dur = end - start;
    if (dur < 0) dur += 24;
    if (dur >= minWorkingHours) return "full_day" as VolunteerAttendanceStatus;
    if (dur >= halfWorkingHours) return "half_day" as VolunteerAttendanceStatus;
    return "absent" as VolunteerAttendanceStatus;
  } catch (e) {
    return "first_half" as VolunteerAttendanceStatus;
  }
};

export const getUserInitials = (name: string): string => {
  if (!name) return "?";
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

export const getUserDetails = (
  userId: number,
  users: any[],
  roles: any[],
): UserDetails => {
  const foundUser = users?.find((u) => Number(u.id) === Number(userId));
  if (!foundUser) {
    return { roleName: "Member", userType: "Staff" };
  }

  const foundRole = roles?.find(
    (r) => Number(r.id) === Number(foundUser.role_id),
  );
  const roleName = foundRole?.name || "Member";

  let userType = "Staff";
  const roleLower = roleName.toLowerCase();
  if (roleLower.includes("volunteer")) {
    userType = "Volunteer";
  } else if (roleLower.includes("worker") || roleLower.includes("field")) {
    userType = "Worker";
  }

  return { roleName, userType };
};

export const getCalendarCells = (
  month: number,
  year: number,
): CalendarCell[] => {
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDayIndex = new Date(year, month - 1, 1).getDay();
  const cells: CalendarCell[] = [];

  // pad initial empty cells
  for (let i = 0; i < firstDayIndex; i++) {
    cells.push({ day: null, dateStr: null });
  }
  // fill month days
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ day: d, dateStr });
  }
  return cells;
};

export const computeCalendarStats = (
  calendarRecords: any[],
  holidays: any[],
  month: number,
  year: number,
): CalendarStats => {
  let present = 0;
  let absent = 0;
  let leave = 0;
  let wfh = 0;

  const ymStr = `${year}-${String(month).padStart(2, "0")}`;

  calendarRecords.forEach((r) => {
    if (!r.attendance_date) return;
    if (r.attendance_date.slice(0, 7) !== ymStr) return;

    const s = r.attendance_status;
    if (
      s === "full_day" ||
      s === "half_day" ||
      s === "first_half" ||
      s === "second_half"
    ) {
      present++;
    } else if (s === "absent") {
      absent++;
    } else if (s === "leave") {
      leave++;
    } else if (s === "wfh") {
      wfh++;
    }
  });

  const holiday = holidays.filter((h) => {
    if (!h.holiday_date) return false;
    const hDate = new Date(h.holiday_date);
    return hDate.getMonth() + 1 === month && hDate.getFullYear() === year;
  }).length;

  const totalDays = present + absent + leave + wfh;
  const rate =
    present + absent > 0
      ? Math.round((present / (present + absent)) * 100)
      : 100;

  return { present, absent, leave, holiday, wfh, rate, totalDays };
};

export const filterTodayRecords = (
  attendance: any[],
  selectedDateStr: string,
  filterDay: string,
  userSearch: string,
  filterType: string,
  filterStatus: string,
  getUserDetailsFn: (userId: number) => UserDetails,
) => {
  return attendance.filter((r) => {
    // 1. Filter by selected date; if filterDay is also set, match that specific day within the month
    if (!r.attendance_date) return false;
    const recDate = r.attendance_date.slice(0, 10);
    if (filterDay) {
      // Match year-month of selectedDateStr + the chosen day
      const ymPrefix = selectedDateStr.slice(0, 7);
      const dayPadded = String(filterDay).padStart(2, "0");
      if (recDate !== `${ymPrefix}-${dayPadded}`) return false;
    } else {
      if (recDate !== selectedDateStr) return false;
    }

    // 2. Filter by search name or ID
    if (userSearch) {
      const q = userSearch.toLowerCase();
      const userName = (r.user_name || "").toLowerCase();
      const userIdStr = String(r.user_id);
      if (!userName.includes(q) && !userIdStr.includes(q)) return false;
    }

    // 3. Filter by User Type (Staff, Volunteer, Worker)
    if (filterType !== "All Types") {
      const { userType } = getUserDetailsFn(r.user_id);
      if (userType !== filterType) return false;
    }

    // 4. Filter by Status (Present, Absent, On Leave, WFH)
    if (filterStatus !== "All Status") {
      const s = r.attendance_status;
      if (
        filterStatus === "Present" &&
        !(
          s === "full_day" ||
          s === "half_day" ||
          s === "first_half" ||
          s === "second_half"
        )
      )
        return false;
      if (filterStatus === "Absent" && s !== "absent") return false;
      if (filterStatus === "On Leave" && s !== "leave") return false;
      if (filterStatus === "WFH" && s !== "wfh") return false;
    }

    return true;
  });
};

export const generateReportData = (
  reportType: string,
  period: string, // "YYYY-MM"
  dept: string, // "All Departments", "Staff", "Volunteers", "Workers"
  selectedUserId: string, // for Individual Report
  attendance: any[],
  users: any[],
  roles: any[],
  leaves: any[],
  settings: any
): any[] => {
  if (!period) return [];
  const [yearStr, monthStr] = period.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);

  const ymStr = `${year}-${String(month).padStart(2, "0")}`;

  const getUserDetailsFn = (userId: number) => getUserDetails(userId, users, roles);

  let filteredUsers = users || [];
  if (dept && dept !== "All" && dept !== "All Departments") {
    filteredUsers = filteredUsers.filter((u: any) => {
      const details = getUserDetailsFn(u.id);
      const roleName = String(details.roleName).toLowerCase();
      const deptName = dept.toLowerCase();
      if (deptName === "volunteers" || deptName === "volunteer") {
        return roleName.includes("volunteer");
      } else if (deptName === "staff") {
        return (
          roleName.includes("staff") ||
          roleName.includes("manager") ||
          roleName.includes("admin") ||
          roleName.includes("accountant")
        );
      } else if (deptName === "workers" || deptName === "worker") {
        return roleName.includes("worker");
      }
      return true;
    });
  }

  if (reportType === "Monthly Summary") {
    const results: any[] = [];
    filteredUsers.forEach((u: any) => {
      const userAtt = attendance.filter(
        (r) => Number(r.user_id) === Number(u.id) && r.attendance_date?.slice(0, 7) === ymStr
      );
      // Only include users who have at least one record for the selected period
      if (userAtt.length === 0) return;

      let present = 0;
      let absent = 0;
      let leave = 0;
      let wfh = 0;
      let totalHrs = 0;

      userAtt.forEach((r: any) => {
        const s = r.attendance_status;
        if (s === "full_day" || s === "wfh") {
          present += 1;
          if (s === "wfh") wfh += 1;
          totalHrs += Number(r.total_hours || 8);
        } else if (s === "half_day" || s === "first_half" || s === "second_half") {
          present += 0.5;
          totalHrs += Number(r.total_hours || 4);
        } else if (s === "absent") {
          absent += 1;
        } else if (s === "leave") {
          leave += 1;
        }
      });

      const workingDays = present + absent + leave;
      // Attendance rate = present / (present + absent), leaves don't penalise rate
      const attRate =
        present + absent > 0 ? Math.round((present / (present + absent)) * 100) : 0;
      const avgHours = present > 0 ? Number((totalHrs / present).toFixed(1)) : 0;
      const details = getUserDetailsFn(u.id);

      results.push({
        id: u.id,
        name: u.name || u.email || `Member #${u.id}`,
        role: details.roleName,
        working_days: workingDays,
        present,
        absent,
        leave,
        wfh,
        attendance_rate: `${attRate}%`,
        avg_hours: avgHours > 0 ? `${avgHours}h` : "—",
      });
    });
    return results;
  }


  if (reportType === "Individual Report") {
    if (!selectedUserId) return [];
    const member = users.find((u) => String(u.id) === String(selectedUserId));
    if (!member) return [];

    const userAtt = attendance.filter(
      (r) => Number(r.user_id) === Number(selectedUserId) && r.attendance_date?.slice(0, 7) === ymStr
    );

    // Sort by date ascending
    userAtt.sort((a, b) => String(a.attendance_date).localeCompare(String(b.attendance_date)));

    return userAtt.map((r: any) => ({
      id: r.id,
      date: r.attendance_date ? r.attendance_date.slice(0, 10) : "-",
      status: r.attendance_status,
      in_time: r.in_time || "-",
      out_time: r.out_time || "-",
      total_hours: r.total_hours != null ? `${r.total_hours}h` : "-",
      remarks: r.remarks || "-",
    }));
  }

  if (reportType === "Late Arrivals") {
    const startTimeStr = settings?.office_start_time || "09:30";
    const graceMins = settings?.grace_period_mins != null ? Number(settings.grace_period_mins) : 15;

    const parseTimeToMins = (t: string) => {
      const [h, m] = t.split(":").map(Number);
      return h * 60 + (m || 0);
    };

    const scheduledMins = parseTimeToMins(startTimeStr);
    const limitMins = scheduledMins + graceMins;

    const lateLogs: any[] = [];
    filteredUsers.forEach((u: any) => {
      const userAtt = attendance.filter(
        (r) => Number(r.user_id) === Number(u.id) && r.attendance_date?.slice(0, 7) === ymStr
      );

      userAtt.forEach((r: any) => {
        if (r.in_time) {
          const checkInMins = parseTimeToMins(r.in_time);
          if (checkInMins > limitMins) {
            const lateDiff = checkInMins - scheduledMins;
            const details = getUserDetailsFn(u.id);
            lateLogs.push({
              id: r.id,
              date: r.attendance_date ? r.attendance_date.slice(0, 10) : "-",
              name: u.name || u.email || `Member #${u.id}`,
              role: details.roleName,
              scheduled_start: startTimeStr,
              in_time: r.in_time,
              late_minutes: lateDiff,
              remarks: r.remarks || "-",
            });
          }
        }
      });
    });

    lateLogs.sort((a, b) => a.date.localeCompare(b.date));
    return lateLogs;
  }

  if (reportType === "Leave Utilization") {
    return filteredUsers.map((u: any) => {
      const userLeaves = leaves.filter(
        (l) =>
          Number(l.user_id) === Number(u.id) &&
          l.status === "approved" &&
          (l.from_date?.slice(0, 7) === ymStr || l.to_date?.slice(0, 7) === ymStr)
      );

      let cl = 0;
      let ml = 0;
      let maternity = 0;
      let paternity = 0;

      userLeaves.forEach((l: any) => {
        const type = String(l.leave_type).toLowerCase();
        let days = 1;
        if (l.from_date && l.to_date) {
          const diffTime = Math.abs(new Date(l.to_date).getTime() - new Date(l.from_date).getTime());
          days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        }
        if (l.half_day && l.half_day !== "no") {
          days = days * 0.5;
        }

        if (type.includes("casual")) cl += days;
        else if (type.includes("medical") || type.includes("sick")) ml += days;
        else if (type.includes("maternity")) maternity += days;
        else if (type.includes("paternity")) paternity += days;
      });

      const details = getUserDetailsFn(u.id);

      return {
        id: u.id,
        name: u.name || u.email || `Member #${u.id}`,
        role: details.roleName,
        cl,
        ml,
        maternity,
        paternity,
        total: cl + ml + maternity + paternity,
      };
    });
  }

  if (reportType === "Volunteer Hours") {
    const hourResults: any[] = [];
    filteredUsers.forEach((u: any) => {
      const userAtt = attendance.filter(
        (r) => Number(r.user_id) === Number(u.id) && r.attendance_date?.slice(0, 7) === ymStr
      );
      if (userAtt.length === 0) return; // skip users with no records

      let presentDays = 0;
      let totalHrs = 0;
      let maxHrs = 0;

      userAtt.forEach((r: any) => {
        const s = r.attendance_status;
        if (s === "full_day" || s === "wfh") {
          presentDays += 1;
          const hrs = r.total_hours != null ? Number(r.total_hours) : 0;
          totalHrs += hrs;
          if (hrs > maxHrs) maxHrs = hrs;
        } else if (s === "half_day" || s === "first_half" || s === "second_half") {
          presentDays += 0.5;
          const hrs = r.total_hours != null ? Number(r.total_hours) : 0;
          totalHrs += hrs;
          if (hrs > maxHrs) maxHrs = hrs;
        }
      });

      const avgHrs = presentDays > 0 ? Number((totalHrs / presentDays).toFixed(1)) : 0;
      const details = getUserDetailsFn(u.id);

      hourResults.push({
        id: u.id,
        name: u.name || u.email || `Member #${u.id}`,
        role: details.roleName,
        days_present: presentDays,
        total_hours: totalHrs > 0 ? `${totalHrs}h` : "—",
        avg_hours: avgHrs > 0 ? `${avgHrs}h` : "—",
        max_hours: maxHrs > 0 ? `${maxHrs}h` : "—",
      });
    });
    return hourResults;
  }


  return [];
};

export const exportReportToCSV = (
  reportType: string,
  period: string,
  reportsData: any[],
  selectedUserName?: string
) => {
  if (reportsData.length === 0) return;

  let headers: string[] = [];
  let rows: any[][] = [];

  if (reportType === "Monthly Summary") {
    headers = ["Name", "Role", "Working Days", "Present", "Absent", "Leave", "WFH", "Attendance %", "Avg Hours"];
    rows = reportsData.map((r) => [
      r.name,
      r.role,
      r.working_days,
      r.present,
      r.absent,
      r.leave,
      r.wfh,
      r.attendance_rate,
      r.avg_hours,
    ]);
  } else if (reportType === "Individual Report") {
    headers = ["Date", "Status", "Check In", "Check Out", "Total Hours", "Remarks"];
    rows = reportsData.map((r) => [
      r.date,
      r.status,
      r.in_time,
      r.out_time,
      r.total_hours,
      r.remarks,
    ]);
  } else if (reportType === "Late Arrivals") {
    headers = ["Date", "Name", "Role", "Scheduled Start", "Check In", "Late Minutes", "Remarks"];
    rows = reportsData.map((r) => [
      r.date,
      r.name,
      r.role,
      r.scheduled_start,
      r.in_time,
      r.late_minutes,
      r.remarks,
    ]);
  } else if (reportType === "Leave Utilization") {
    headers = ["Name", "Role", "Casual Leaves (CL)", "Medical Leaves (ML)", "Maternity Leaves", "Paternity Leaves", "Total Leaves"];
    rows = reportsData.map((r) => [
      r.name,
      r.role,
      r.cl,
      r.ml,
      r.maternity,
      r.paternity,
      r.total,
    ]);
  } else if (reportType === "Volunteer Hours") {
    headers = ["Name", "Role", "Days Present", "Total Hours Contributed", "Average Daily Hours", "Highest Daily Hours"];
    rows = reportsData.map((r) => [
      r.name,
      r.role,
      r.days_present,
      r.total_hours,
      r.avg_hours,
      r.max_hours,
    ]);
  }

  const csvContent = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const periodLabel = period.replace("-", "_");
  const typeLabel = reportType.toLowerCase().replace(/\s+/g, "_");
  const nameSuffix = reportType === "Individual Report" && selectedUserName ? `_${selectedUserName.toLowerCase().replace(/\s+/g, "_")}` : "";
  
  link.href = url;
  link.download = `attendance_${typeLabel}_report_${periodLabel}${nameSuffix}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};
