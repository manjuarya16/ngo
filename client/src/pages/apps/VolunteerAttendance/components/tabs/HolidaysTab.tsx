import React from "react";
import { HOLIDAY_TYPES, formatDate } from "../constants";

const MONTH_NAMES = [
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
];

const typeBadgeClass = (t: string) => {
  if (t === "National") return "attn-b-second";
  if (t === "NGO Event") return "attn-b-full";
  return "attn-b-first";
};

const HolidaysTab: React.FC<any> = (p: any) => {
  const resetHoliday = {
    holiday_date: p.formatLocalDateToday,
    holiday_name: "",
    holiday_type: "National",
    applicable_to: "All",
  };

  return (
    <div className="attn-panel">
      <div className="attn-panel-head">
        <div>
          <h3>Holidays &amp; Working Days</h3>
          <div className="sub">Declared holidays for the year</div>
        </div>
        {p.viewMode === "admin" && !p.showAddHolidayForm && (
          <button
            type="button"
            className="attn-btn"
            onClick={() => p.setShowAddHolidayForm(true)}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Add Holiday
          </button>
        )}
      </div>

      {p.viewMode === "admin" && p.showAddHolidayForm && (
        <div className="attn-panel-body" style={{ borderBottom: "1px solid var(--attn-line)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700 }}>
              {p.selectedHolidayId ? "Edit Holiday" : "Add Holiday Event"}
            </div>
            <button
              type="button"
              className="attn-btn attn-btn-icon attn-btn-sm"
              onClick={() => {
                p.setShowAddHolidayForm(false);
                p.setSelectedHolidayId(null);
                p.setHolidayForm(resetHoliday);
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form onSubmit={p.handleAddHoliday}>
            <div className="attn-form-grid">
              <div className="attn-field">
                <label>
                  Date <span className="req">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={p.holidayForm.holiday_date}
                  onChange={(e) => {
                    p.clearError("holiday_date");
                    p.setHolidayForm((prev: any) => ({ ...prev, holiday_date: e.target.value }));
                  }}
                />
              </div>
              <div className="attn-field">
                <label>
                  Holiday Name <span className="req">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="E.g. Diwali"
                  value={p.holidayForm.holiday_name}
                  onChange={(e) => {
                    p.clearError("holiday_name");
                    p.setHolidayForm((prev: any) => ({ ...prev, holiday_name: e.target.value }));
                  }}
                />
              </div>
              <div className="attn-field">
                <label>Type</label>
                <select
                  value={p.holidayForm.holiday_type}
                  onChange={(e) => {
                    p.clearError("holiday_type");
                    p.setHolidayForm((prev: any) => ({ ...prev, holiday_type: e.target.value }));
                  }}
                >
                  {HOLIDAY_TYPES.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button type="submit" className="attn-btn attn-btn-primary">
                {p.selectedHolidayId ? "Update Holiday" : "Save Holiday"}
              </button>
              <button
                type="button"
                className="attn-btn"
                onClick={() => {
                  p.setShowAddHolidayForm(false);
                  p.setSelectedHolidayId(null);
                  p.setHolidayForm(resetHoliday);
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div>
        {p.holidays.length === 0 ? (
          <div className="attn-empty">No holidays declared.</div>
        ) : (
          p.holidays
            .slice()
            .sort((a: any, b: any) => (a.holiday_date || "").localeCompare(b.holiday_date || ""))
            .map((h: any) => {
              const dStr = h.holiday_date ? h.holiday_date.slice(0, 10) : "";
              const dayNum = dStr ? dStr.slice(8, 10) : "--";
              const monthIdx = dStr ? parseInt(dStr.slice(5, 7), 10) - 1 : 0;
              const monthShort = MONTH_NAMES[monthIdx] ? MONTH_NAMES[monthIdx].slice(0, 3) : "";

              return (
                <div key={h.id} className="attn-card-row">
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <div style={{ width: 44, textAlign: "center" }}>
                      <div style={{ fontSize: 17, fontWeight: 800, lineHeight: 1 }}>{dayNum}</div>
                      <div style={{ fontSize: 10, color: "var(--attn-ink-soft)", textTransform: "uppercase", fontWeight: 700 }}>
                        {monthShort}
                      </div>
                    </div>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{h.holiday_name}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span className={`attn-badge ${typeBadgeClass(h.holiday_type)}`}>{h.holiday_type}</span>
                    {p.viewMode === "admin" && (
                      <div style={{ display: "flex", gap: 4 }}>
                        <button
                          className="attn-btn attn-btn-icon attn-btn-sm"
                          title="Edit"
                          onClick={() => p.handleEditHoliday(h)}
                          style={{ color: "var(--attn-first)" }}
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                          </svg>
                        </button>
                        <button
                          className="attn-btn attn-btn-icon attn-btn-sm attn-btn-danger"
                          title="Delete"
                          onClick={() => h.id && p.handleDeleteHoliday(h.id)}
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
        )}
      </div>
    </div>
  );
};

export default HolidaysTab;
