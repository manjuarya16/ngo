import React from "react";
import { MONTH_OPTIONS } from "../constants";
import type { AttendanceTabProps } from "@/interface/volunteerAttendanceInterface";

const CalendarTab: React.FC<AttendanceTabProps> = (p: any) => (
  <div className="attn-panel">
    <div className="attn-panel-head">
      <div>
        <h3>
          Calendar View — {MONTH_OPTIONS.find((o) => o.value === p.month)?.label} {p.year}
        </h3>
        <div className="sub">Color shows each day's attendance status</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {p.viewMode === "admin" && (
          <select
            className="attn-filter"
            value={p.filterUserId}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => p.setFilterUserId(e.target.value)}
          >
            <option value="">All Members</option>
            {p.userOptions.map((o: any) => (
              <option key={String(o.value)} value={String(o.value)}>
                {o.label}
              </option>
            ))}
          </select>
        )}
        <button
          type="button"
          className="attn-btn attn-btn-icon"
          onClick={() => {
            if (p.month === 1) {
              p.setMonth(12);
              p.setYear(p.year - 1);
            } else p.setMonth(p.month - 1);
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <button
          type="button"
          className="attn-btn attn-btn-icon"
          onClick={() => {
            if (p.month === 12) {
              p.setMonth(1);
              p.setYear(p.year + 1);
            } else p.setMonth(p.month + 1);
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>
    </div>

    <div className="attn-panel-body">
      {/* Stats Strip */}
      <div className="attn-stats" style={{ marginBottom: 18 }}>
        <div className="attn-stat">
          <div className="n" style={{ color: "var(--attn-present)" }}>
            {p.calendarStats.present}
          </div>
          <div className="l">Present</div>
        </div>
        <div className="attn-stat">
          <div className="n" style={{ color: "var(--attn-absent)" }}>
            {p.calendarStats.absent}
          </div>
          <div className="l">Absent</div>
        </div>
        <div className="attn-stat">
          <div className="n" style={{ color: "var(--attn-leave)" }}>
            {p.calendarStats.leave}
          </div>
          <div className="l">On Leave</div>
        </div>
        <div className="attn-stat">
          <div className="n" style={{ color: "var(--attn-holiday)" }}>
            {p.calendarStats.holiday}
          </div>
          <div className="l">Holiday</div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="attn-cal-grid">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="attn-cal-dow">
            {d}
          </div>
        ))}
        {p.calendarCells.map((cell: any, idx: number) => {
          if (!cell.day) return <div key={`empty-${idx}`} />;
          const dateStr = cell.dateStr;
          const match = p.calendarRecords.find(
            (r: any) => r.attendance_date?.slice(0, 10) === dateStr
          );
          const isToday = dateStr === p.formatLocalDate(p.today);
          const isHoliday = p.holidays.some(
            (h: any) => h.holiday_date?.slice(0, 10) === dateStr
          );

          let cls = "attn-cal-cell";
          if (isHoliday) {
            cls += " st-holiday";
          } else if (match) {
            const s = match.attendance_status;
            if (["full_day", "half_day", "first_half", "second_half"].includes(s)) {
              cls += " st-present";
            } else if (s === "absent") cls += " st-absent";
            else if (s === "leave") cls += " st-leave";
            else if (s === "wfh") cls += " st-wfh";
          }
          if (isToday) cls += " today";

          return (
            <div key={`day-${cell.day}`} className={cls}>
              {cell.day}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="attn-cal-legend">
        <div className="attn-legend-item">
          <span className="sw" style={{ background: "var(--attn-present)" }} />
          Present
        </div>
        <div className="attn-legend-item">
          <span className="sw" style={{ background: "var(--attn-absent)" }} />
          Absent
        </div>
        <div className="attn-legend-item">
          <span className="sw" style={{ background: "var(--attn-leave)" }} />
          On Leave
        </div>
        <div className="attn-legend-item">
          <span className="sw" style={{ background: "var(--attn-holiday)" }} />
          Holiday
        </div>
        <div className="attn-legend-item">
          <span className="sw" style={{ background: "var(--attn-wfh)" }} />
          WFH
        </div>
        <div className="attn-legend-item">
          <span
            className="sw"
            style={{ border: "2px solid var(--attn-brand)", background: "#fff" }}
          />
          Today
        </div>
      </div>
    </div>
  </div>
);

export default CalendarTab;
