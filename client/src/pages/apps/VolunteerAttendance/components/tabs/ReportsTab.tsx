import React from "react";
import { REPORT_TYPES, DEPARTMENT_OPTIONS } from "../constants";

// Human-readable column labels per report type
const COL_LABELS: Record<string, Record<string, string>> = {
  "Monthly Summary": {
    id: "#", name: "Member", role: "Role / Designation",
    working_days: "Days Logged", present: "Present", absent: "Absent",
    leave: "Leave", wfh: "WFH", attendance_rate: "Attendance %", avg_hours: "Avg Hours/Day",
  },
  "Individual Report": {
    id: "#", date: "Date", status: "Status", in_time: "Check-In",
    out_time: "Check-Out", total_hours: "Hours", remarks: "Remarks",
  },
  "Late Arrivals": {
    id: "#", date: "Date", name: "Member", role: "Role",
    scheduled_start: "Scheduled", in_time: "Actual In", late_minutes: "Late (min)", remarks: "Remarks",
  },
  "Leave Utilization": {
    id: "#", name: "Member", role: "Role", cl: "Casual (CL)", ml: "Medical (ML)",
    maternity: "Maternity", paternity: "Paternity", total: "Total Days",
  },
  "Volunteer Hours": {
    id: "#", name: "Member", role: "Role", days_present: "Days Present",
    total_hours: "Total Hours", avg_hours: "Avg / Day", max_hours: "Max Day",
  },
};

const STATUS_LABELS: Record<string, string> = {
  full_day: "Full Day", half_day: "Half Day", first_half: "First Half",
  second_half: "Second Half", absent: "Absent", leave: "On Leave", wfh: "WFH",
};

const formatCell = (col: string, val: any): string => {
  if (val == null || val === "") return "—";
  if (col === "status") return STATUS_LABELS[String(val)] || String(val);
  return String(val);
};

const ReportsTab: React.FC<any> = (p: any) => {
  const tableData: any[] = p.reports || [];
  const reportType: string = p.reportFilterType || "Monthly Summary";
  const labelMap = COL_LABELS[reportType] || {};
  const colKeys = tableData.length > 0
    ? Object.keys(tableData[0]).filter((k) => k !== "id")
    : [];

  const hasGenerated: boolean = p.hasGeneratedReport || false;

  return (
    <div className="attn-panel">
      <div className="attn-panel-head">
        <div>
          <h3>Attendance Reports</h3>
          <div className="sub">Generate and export attendance data for any month</div>
        </div>
        <button className="attn-btn attn-btn-success" onClick={p.handleExportReport}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 3v12m0 0-4-4m4 4 4-4M4 21h16" />
          </svg>
          Export CSV
        </button>
      </div>

      <div className="attn-panel-body" style={{ borderBottom: "1px solid var(--attn-line)" }}>
        <form onSubmit={p.handleGenerateReport}>
          <div className="attn-form-grid attn-form-grid-4" style={{ alignItems: "end" }}>
            <div className="attn-field" style={{ marginBottom: 0 }}>
              <label>Report Type</label>
              <select value={p.reportFilterType} onChange={(e) => p.setReportFilterType(e.target.value)}>
                {REPORT_TYPES.map((r: any) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
            <div className="attn-field" style={{ marginBottom: 0 }}>
              <label>Month / Period</label>
              <input
                type="month"
                value={p.reportFilterPeriod}
                onChange={(e) => p.setReportFilterPeriod(e.target.value)}
              />
            </div>
            <div className="attn-field" style={{ marginBottom: 0 }}>
              <label>Department / Type</label>
              <select value={p.reportFilterDept} onChange={(e) => p.setReportFilterDept(e.target.value)}>
                {DEPARTMENT_OPTIONS.map((d: any) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="attn-btn attn-btn-primary" style={{ justifyContent: "center" }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 17V9M13 17v-5M17 17V6" />
                <rect x="3" y="3" width="18" height="18" rx="2" />
              </svg>
              Generate
            </button>
          </div>
        </form>
      </div>

      <div className="attn-tbl-wrap">
        {!hasGenerated ? (
          <div className="attn-empty">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M9 17V9M13 17v-5M17 17V6" />
              <rect x="3" y="3" width="18" height="18" rx="2" />
            </svg>
            Select filters above and click <strong>Generate</strong> to view the report.
          </div>
        ) : colKeys.length === 0 || tableData.length === 0 ? (
          <div className="attn-empty">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
            No attendance records found for the selected period and filters.
          </div>
        ) : (
          <table className="attn-simple">
            <thead>
              <tr>
                {colKeys.map((col) => (
                  <th key={col}>{labelMap[col] || col.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableData.map((row: any, idx: number) => (
                <tr key={idx}>
                  {colKeys.map((col) => (
                    <td key={col}>{formatCell(col, row[col])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {hasGenerated && tableData.length > 0 && (
        <div className="attn-panel-body" style={{ borderTop: "1px solid var(--attn-line)", paddingTop: 10, fontSize: 12, color: "var(--attn-ink-soft)" }}>
          {tableData.length} record{tableData.length !== 1 ? "s" : ""} · Only members with logged attendance in the selected period are shown.
        </div>
      )}
    </div>
  );
};

export default ReportsTab;
