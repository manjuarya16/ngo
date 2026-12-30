import React from "react";
import { ATTENDANCE_OPTIONS, formatTime } from "../constants";
import type { AttendanceTabProps } from "@/interface/volunteerAttendanceInterface";

const AVATAR_COLORS = ["#6366f1","#0891b2","#d97706","#059669","#db2777","#7c3aed","#e11d48","#16a34a"];
const avatarColor = (id: number) => AVATAR_COLORS[Math.abs(id) % AVATAR_COLORS.length];
const initials = (name: string) => name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

const SEG_OPTIONS = [
  { val: "full_day",    cls: "seg-full",   label: "Full" },
  { val: "first_half", cls: "seg-first",  label: "1st Half" },
  { val: "second_half",cls: "seg-second", label: "2nd Half" },
  { val: "absent",     cls: "seg-absent", label: "Absent" },
];

type StatusBadgeInlineProps = { status: string };
const StatusBadgeInline: React.FC<StatusBadgeInlineProps> = ({ status }) => {
  const map: Record<string, string> = {
    full_day:    "attn-b-present",
    first_half:  "attn-b-first",
    second_half: "attn-b-second",
    absent:      "attn-b-absent",
    leave:       "attn-b-leave",
    wfh:         "attn-b-wfh",
    half_day:    "attn-b-first",
  };
  const labels: Record<string, string> = {
    full_day: "Present", first_half: "First Half", second_half: "Second Half",
    absent: "Absent", leave: "On Leave", wfh: "WFH", half_day: "Half Day",
  };
  return (
    <span className={`attn-badge ${map[status] || "attn-b-pending"}`}>
      <span className="dot" />
      {labels[status] || status}
    </span>
  );
};

const DailyTab: React.FC<AttendanceTabProps> = (p: any) => {
  /* ───── ADMIN VIEW ───── */
  if (p.viewMode === "admin") {
    const isClosed = !!p.isAttendanceClosed;
    return (
      <div>
        {/* Closed month banner */}
        {isClosed && (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            background: "#fef3c7",
            border: "1px solid #f59e0b",
            borderRadius: 8,
            padding: "10px 16px",
            marginBottom: 12,
            color: "#92400e",
            fontSize: 13,
            fontWeight: 500,
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            This month's salary has already been processed. Attendance is locked and cannot be modified.
          </div>
        )}

        {/* Stats row */}
        <div className="attn-stats">
          <div className="attn-stat">
            <div className="n" style={{ color: "var(--attn-full)" }}>{p.bulkDailyStats.full_day}</div>
            <div className="l">Full Day</div>
          </div>
          <div className="attn-stat">
            <div className="n" style={{ color: "var(--attn-first)" }}>{p.bulkDailyStats.first_half}</div>
            <div className="l">First Half</div>
          </div>
          <div className="attn-stat">
            <div className="n" style={{ color: "var(--attn-second)" }}>{p.bulkDailyStats.second_half}</div>
            <div className="l">Second Half</div>
          </div>
          <div className="attn-stat">
            <div className="n" style={{ color: "var(--attn-absent)" }}>{p.bulkDailyStats.absent}</div>
            <div className="l">Absent</div>
          </div>
        </div>

        {/* Filters + bulk actions */}
        <div className="attn-panel">
          <div className="attn-panel-body" style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", paddingBottom: 14 }}>
            <div className="attn-search">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                placeholder="Search by name..."
                value={p.dailyUserSearch}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => p.setDailyUserSearch(e.target.value)}
              />
            </div>
            <select
              className="attn-filter"
              value={p.dailyTypeFilter}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => p.setDailyTypeFilter(e.target.value)}
            >
              <option value="">All Types</option>
              <option value="Staff">Staff</option>
              <option value="Volunteer">Volunteer</option>
              <option value="Worker">Worker</option>
            </select>
            <input
              type="date"
              className="attn-filter"
              value={p.attendanceDate}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => p.setAttendanceDate(e.target.value)}
            />
            {!isClosed && (
              <div style={{ display: "flex", gap: 8, marginLeft: "auto", flexWrap: "wrap", alignItems: "center" }}>
                <button className="attn-btn" onClick={p.handleMarkAllFullDay}>Mark all Full Day</button>
                <button className="attn-btn attn-btn-danger" onClick={p.handleMarkAllAbsent}>Mark all Absent</button>
                <button className="attn-btn" onClick={() => p.openManualEntryModal()}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Manual Entry
                </button>
                <button
                  className="attn-btn attn-btn-primary"
                  onClick={p.handleBulkSaveAttendance}
                  style={{ fontWeight: 600 }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                  Save Attendance ({Object.keys(p.bulkDailyMap).length})
                </button>
              </div>
            )}
          </div>
        </div>

        {/* User listing */}
        <div className="attn-panel">
          {p.loading ? (
            <div className="attn-empty">Loading members...</div>
          ) : p.filteredDailyUsers.length === 0 ? (
            <div className="attn-empty">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
              </svg>
              No members match your search.
            </div>
          ) : (
            <div>
              {p.filteredDailyUsers.map((u: any) => {
                const uid = Number(u.id);
                const currentStatus = p.bulkDailyMap[uid] || "";
                const isSelfLogged = p.selfLoggedUserIds instanceof Set
                  ? p.selfLoggedUserIds.has(uid)
                  : false;
                const avColor = avatarColor(uid);
                const userInitials = initials(u.name || u.email || "?");
                const userType = u.type || u.role_type || "";
                const userRole = u.role_name || u.role || "";

                return (
                  <div
                    key={uid}
                    className="attn-daily-row"
                    style={isSelfLogged ? { opacity: 0.82, background: "var(--attn-bg)" } : {}}
                  >
                    <div className="attn-who">
                      <div className="attn-avatar" style={{ background: avColor }}>{userInitials}</div>
                      <div>
                        <div className="name">{u.name || u.email}</div>
                        <div className="meta">
                          {userRole}
                          {userRole && userType ? " · " : ""}
                          {userType}
                        </div>
                      </div>
                    </div>

                    {isSelfLogged ? (
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <StatusBadgeInline status={currentStatus} />
                        <span style={{
                          fontSize: 11,
                          color: "var(--attn-ink-soft)",
                          background: "var(--attn-line)",
                          borderRadius: 6,
                          padding: "2px 8px",
                          fontWeight: 500,
                        }}>
                          Self-logged · locked
                        </span>
                      </div>
                    ) : isClosed ? (
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        {currentStatus ? (
                          <StatusBadgeInline status={currentStatus} />
                        ) : (
                          <span className="attn-unmarked-tag">Not marked</span>
                        )}
                        <span style={{
                          fontSize: 11,
                          color: "var(--attn-ink-soft)",
                          background: "var(--attn-line)",
                          borderRadius: 6,
                          padding: "2px 8px",
                          fontWeight: 500,
                        }}>
                          🔒 Locked
                        </span>
                      </div>
                    ) : (
                      <>
                        <div className="attn-segmented">
                          {SEG_OPTIONS.map((opt) => (
                            <div key={opt.val} className={`attn-seg-opt ${opt.cls}`}>
                              <input
                                type="radio"
                                name={`status-${uid}`}
                                id={`opt-${uid}-${opt.val}`}
                                value={opt.val}
                                checked={currentStatus === opt.val}
                                onChange={() =>
                                  p.setBulkDailyMap((prev: Record<number, string>) => ({
                                    ...prev,
                                    [uid]: opt.val,
                                  }))
                                }
                              />
                              <label htmlFor={`opt-${uid}-${opt.val}`}>{opt.label}</label>
                            </div>
                          ))}
                        </div>
                        {!currentStatus ? (
                          <span className="attn-unmarked-tag">Not marked</span>
                        ) : (
                          <StatusBadgeInline status={currentStatus} />
                        )}
                      </>
                    )}
                  </div>
                );
              })}

            </div>
          )}
        </div>

        {/* Manual Entry Modal (inline panel) */}
        {p.showManualEntryModal && (
          <div className="attn-modal-overlay" onClick={() => p.setShowManualEntryModal(false)}>
            <div className="attn-modal" onClick={(e: React.MouseEvent) => e.stopPropagation()}>
              <h4>{p.selectedRecordId ? "Edit Attendance Log" : "Manual Attendance Entry"}</h4>
              <div className="sub">Set precise check-in/out times for a specific member.</div>
              <form onSubmit={p.saveManualEntry}>
                <div className="attn-form-grid">
                  <div className="attn-field">
                    <label>Member <span className="req">*</span></label>
                    <select
                      value={p.manualForm.user_id}
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                        p.clearError("user_id");
                        p.setManualForm((prev: any) => ({ ...prev, user_id: e.target.value }));
                      }}
                      disabled={p.selectedRecordId !== null}
                      required
                    >
                      <option value="">Select member...</option>
                      {p.userOptions.map((o: any) => (
                        <option key={o.value} value={String(o.value)}>{String(o.label)}</option>
                      ))}
                    </select>
                    {p.formErrors["user_id"] && <span style={{ color: "var(--attn-absent)", fontSize: 11.5 }}>{p.formErrors["user_id"]}</span>}
                  </div>
                  <div className="attn-field">
                    <label>Date <span className="req">*</span></label>
                    <input
                      type="date"
                      value={p.manualForm.attendance_date}
                      max={new Date().toISOString().slice(0, 10)}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        p.clearError("attendance_date");
                        p.setManualForm((prev: any) => ({ ...prev, attendance_date: e.target.value }));
                      }}
                      disabled={p.selectedRecordId !== null}
                      required
                    />
                  </div>
                  <div className="attn-field">
                    <label>Status</label>
                    <select
                      value={p.manualForm.attendance_status}
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                        p.clearError("attendance_status");
                        p.setManualForm((prev: any) => ({ ...prev, attendance_status: e.target.value }));
                      }}
                    >
                      {ATTENDANCE_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="attn-field">
                    <label>Check In</label>
                    <input
                      type="time"
                      value={p.manualForm.in_time || ""}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        p.clearError("in_time");
                        p.setManualForm((prev: any) => ({ ...prev, in_time: e.target.value }));
                      }}
                    />
                  </div>
                  <div className="attn-field">
                    <label>Check Out</label>
                    <input
                      type="time"
                      value={p.manualForm.out_time || ""}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        p.clearError("out_time");
                        p.setManualForm((prev: any) => ({ ...prev, out_time: e.target.value }));
                      }}
                    />
                    {p.formErrors["out_time"] && <span style={{ color: "var(--attn-absent)", fontSize: 11.5 }}>{p.formErrors["out_time"]}</span>}
                  </div>
                  <div className="attn-field">
                    <label>Remarks (Max 300 chars)</label>
                    <input
                      type="text"
                      maxLength={300}
                      value={p.manualForm.remarks}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        p.clearError("remarks");
                        p.setManualForm((prev: any) => ({ ...prev, remarks: e.target.value }));
                      }}
                      placeholder="Reason for manual entry..."
                    />
                  </div>
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
                  <button type="button" className="attn-btn" onClick={() => p.setShowManualEntryModal(false)}>Cancel</button>
                  <button type="submit" className="attn-btn attn-btn-primary">Save Log</button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    );
  }

  /* ───── VOLUNTEER VIEW ───── */
  return (
    <div>
      <div className="attn-panel">
        <div className="attn-panel-head">
          <div>
            <h3>Log Today's Attendance</h3>
            <div className="sub">Tap In when you arrive, Tap Out when you leave.</div>
          </div>
          <StatusBadgeInline status={p.tapFormData.attendance_status} />
        </div>
        <div className="attn-panel-body">
          {/* User info strip */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--attn-bg)", border: "1px solid var(--attn-line)", borderRadius: 10, padding: "12px 14px", marginBottom: 18 }}>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>{p.currentUserDisplayName}</div>
              <div style={{ fontSize: 12, color: "var(--attn-ink-soft)", marginTop: 2 }}>
                Total Hours Logged: {p.calendarStats.present * 8}h
              </div>
            </div>
            {p.tapSaveDisabled && (
              <span className="attn-badge attn-b-approved">Logged</span>
            )}
          </div>

          {/* Date display */}
          <div className="attn-form-grid" style={{ marginBottom: 16 }}>
            <div className="attn-field">
              <label>Date</label>
              <input type="date" value={p.tapFormData.attendance_date} onChange={() => {}} disabled />
            </div>
            <div className="attn-field">
              <label>Manual Status Override</label>
              <select
                value={p.tapFormData.attendance_status}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                  p.setTapStatusManuallySet(true);
                  p.setTapFormData((prev: any) => ({ ...prev, attendance_status: e.target.value }));
                }}
                disabled={p.tapSaveDisabled}
              >
                {ATTENDANCE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Tap buttons */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
            <button
              type="button"
              onClick={p.handleTapIn}
              disabled={p.tapInLocked || p.tapSaveDisabled}
              className="attn-btn attn-btn-success"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              {p.tapFormData.in_time ? `Checked In at ${formatTime(p.tapFormData.in_time)}` : "Tap In (Arrival)"}
            </button>
            <button
              type="button"
              onClick={p.handleTapOut}
              disabled={p.tapOutLocked || p.tapSaveDisabled}
              className="attn-btn attn-btn-primary"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
              </svg>
              {p.tapFormData.out_time ? `Checked Out at ${formatTime(p.tapFormData.out_time)}` : "Tap Out (Departure)"}
            </button>
            <button
              type="button"
              onClick={p.handleMarkAbsent}
              disabled={p.tapInLocked || p.tapSaveDisabled}
              className="attn-btn attn-btn-danger"
              style={{ marginLeft: "auto" }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
              Mark Absent
            </button>
          </div>

          {/* Remarks */}
          <div className="attn-field">
            <label>Activity Remarks (Optional)</label>
            <textarea
              value={p.tapFormData.remarks}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                p.setTapFormData((prev: any) => ({ ...prev, remarks: e.target.value }))
              }
              placeholder="E.g. Assisted in rural health camp setup"
              rows={2}
              disabled={p.tapSaveDisabled}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default DailyTab;
