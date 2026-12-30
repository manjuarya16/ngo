export const TABS = [
  { id: "daily", label: "Daily Attendance", icon: "mgc_calendar_day_line" },
  { id: "calendar", label: "Calendar View", icon: "mgc_calendar_line" },
  { id: "leaves", label: "Leave Requests", icon: "mgc_file_list_line" },
  { id: "apply", label: "Apply Leave", icon: "mgc_file_check_line" },
  {
    id: "overtime",
    label: "Overtime",
    icon: "mgc_hourglass_line",
    adminOnly: true,
  },
  { id: "shifts", label: "Shifts", icon: "mgc_time_line" },
  { id: "holidays", label: "Holidays", icon: "mgc_calendar_star_line" },
  {
    id: "reports",
    label: "Reports",
    icon: "mgc_clipboard_line",
    adminOnly: true,
  },
  {
    id: "settings",
    label: "Settings",
    icon: "mgc_settings_4_line",
    adminOnly: true,
  },
];

export const ATTENDANCE_OPTIONS = [
  { label: "Full Day", value: "full_day" },
  { label: "First Half", value: "first_half" },
  { label: "Second Half", value: "second_half" },
  { label: "Absent", value: "absent" },
];

export const LEAVE_TYPES = [
  { label: "Casual Leave (CL)", value: "Casual Leave (CL)" },
  { label: "Medical / Sick Leave (ML)", value: "Medical / Sick Leave (ML)" },
  { label: "Maternity Leave", value: "Maternity Leave" },
  { label: "Paternity Leave", value: "Paternity Leave" },
];

export const HALF_DAY_OPTIONS = [
  { label: "No - Full Day", value: "no" },
  { label: "Yes - Morning Half", value: "morning" },
  { label: "Yes - Afternoon Half", value: "afternoon" },
];

export const COMP_OD_TYPES = [
  {
    label: "Compensatory Off (Weekend project duty)",
    value: "Compensatory Off",
  },
  { label: "On Duty (OD) - Field Outreach Camps", value: "On Duty (OD)" },
  { label: "Outdoor Duty - Office travel", value: "Outdoor Duty" },
];

export const HOLIDAY_TYPES = [
  { label: "National", value: "National" },
  { label: "NGO Event", value: "NGO Event" },
  { label: "Regional", value: "Regional" },
];

export const WEEKLY_OFF_OPTIONS = [
  { label: "Saturday & Sunday", value: "Saturday & Sunday" },
  { label: "Sunday Only", value: "Sunday Only" },
  { label: "No Weekly Off", value: "No Weekly Off" },
];

export const CAPTURE_METHODS = [
  { label: "Manual Entry", value: "Manual Entry" },
  { label: "Biometric", value: "Biometric" },
  { label: "QR Code", value: "QR Code" },
  { label: "Mobile App Check-in", value: "Mobile App Check-in" },
  { label: "GPS Based", value: "GPS Based" },
];

export const REPORT_TYPES = [
  { label: "Monthly Summary", value: "Monthly Summary" },
  { label: "Individual Report", value: "Individual Report" },
  { label: "Late Arrivals", value: "Late Arrivals" },
  { label: "Leave Utilization", value: "Leave Utilization" },
  { label: "Volunteer Hours", value: "Volunteer Hours" },
];

export const DEPARTMENT_OPTIONS = [
  { label: "All Departments", value: "All Departments" },
  { label: "Staff", value: "Staff" },
  { label: "Volunteers", value: "Volunteers" },
  { label: "Workers", value: "Workers" },
];

export const MONTH_OPTIONS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
].map((label, index) => ({ label, value: index + 1 }));

export const currentYear = new Date().getFullYear();

// ── Utility helpers ──────────────────────────────────────────────────────────

export const formatLocalDate = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
};

export const formatDate = (value?: string): string => {
  if (!value) return "-";
  const match = value.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return value;
  return `${match[3]}/${match[2]}/${match[1]}`;
};

export const formatTime = (value?: string): string => {
  if (!value) return "-";
  const match = value.match(/(\d{2}):(\d{2})/);
  if (!match) return "-";
  const hours = parseInt(match[1], 10);
  const ampm = hours >= 12 ? "PM" : "AM";
  const display = hours % 12 || 12;
  return `${display}:${match[2]} ${ampm}`;
};

export const getDateInputValue = (value?: string): string => {
  if (!value) return "";
  const match = value.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return "";
  return `${match[1]}-${match[2]}-${match[3]}`;
};
