import React from "react";
import { formatDate } from "../constants";

const resetShiftForm = { shift_name: "", start_time: "09:30", end_time: "18:00", is_flexible: false };

const ShiftsTab: React.FC<any> = (p: any) => (
  <div>
    <div className="attn-form-grid" style={{ alignItems: "start" }}>
      {/* Left panel: Active Shift Patterns */}
      <div className="attn-panel" style={{ marginBottom: 0 }}>
        <div className="attn-panel-head">
          <div>
            <h3>Shift Patterns</h3>
            <div className="sub">Active shift timings your team follows</div>
          </div>
        </div>

        <div>
          {p.shifts.length === 0 ? (
            <div className="attn-empty">No shift patterns defined yet.</div>
          ) : (
            p.shifts.map((s: any) => (
              <div key={s.id} className="attn-card-row">
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>{s.shift_name}</div>
                  <div className="meta" style={{ fontSize: 11.5, color: "var(--attn-ink-soft)", marginTop: 2 }}>
                    {s.is_flexible ? "Flexible timings" : `${s.start_time?.slice(0, 5)} — ${s.end_time?.slice(0, 5)}`}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span className={`attn-badge ${s.is_flexible ? "attn-b-second" : "attn-b-present"}`}>
                    {s.is_flexible ? "Flex" : "Active"}
                  </span>
                  {p.viewMode === "admin" && (
                    <div style={{ display: "flex", gap: 4 }}>
                      <button
                        className="attn-btn attn-btn-icon attn-btn-sm"
                        title="Edit"
                        onClick={() => p.handleEditShift(s)}
                        style={{ color: "var(--attn-first)" }}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                        </svg>
                      </button>
                      <button
                        className="attn-btn attn-btn-icon attn-btn-sm attn-btn-danger"
                        title="Delete"
                        onClick={() => s.id && p.handleDeleteShift(s.id)}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {p.viewMode === "admin" && (
          <div className="attn-panel-body" style={{ paddingTop: 14 }}>
            {!p.showAddShiftForm ? (
              <button
                type="button"
                className="attn-btn"
                onClick={() => p.setShowAddShiftForm(true)}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add Shift
              </button>
            ) : (
              <div style={{ marginTop: 10 }}>
                <div className="attn-section-sub">
                  {p.selectedShiftId ? "Edit Shift Pattern" : "Add Shift Pattern"}
                </div>
                <form onSubmit={p.handleAddShift}>
                  <div className="attn-field">
                    <label>
                      Shift Name <span className="req">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="E.g. Night Shift"
                      value={p.shiftForm.shift_name}
                      onChange={(e) => {
                        p.clearError("shift_name");
                        p.setShiftForm((prev: any) => ({ ...prev, shift_name: e.target.value }));
                      }}
                    />
                  </div>

                  <label className="attn-toggle" style={{ marginBottom: 14 }}>
                    <input
                      type="checkbox"
                      checked={p.shiftForm.is_flexible}
                      onChange={(e) =>
                        p.setShiftForm((prev: any) => ({ ...prev, is_flexible: e.target.checked }))
                      }
                    />
                    <span className="sw" /> Flexible Shift
                  </label>

                  {!p.shiftForm.is_flexible && (
                    <div className="attn-form-grid">
                      <div className="attn-field">
                        <label>Start Time</label>
                        <input
                          type="time"
                          value={p.shiftForm.start_time}
                          onChange={(e) =>
                            p.setShiftForm((prev: any) => ({ ...prev, start_time: e.target.value }))
                          }
                        />
                      </div>
                      <div className="attn-field">
                        <label>End Time</label>
                        <input
                          type="time"
                          value={p.shiftForm.end_time}
                          onChange={(e) =>
                            p.setShiftForm((prev: any) => ({ ...prev, end_time: e.target.value }))
                          }
                        />
                      </div>
                    </div>
                  )}

                  <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                    <button type="submit" className="attn-btn attn-btn-primary">
                      Save Shift
                    </button>
                    <button
                      type="button"
                      className="attn-btn"
                      onClick={() => {
                        p.setShowAddShiftForm(false);
                        p.setSelectedShiftId(null);
                        p.setShiftForm(resetShiftForm);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right panel: Assign Shift to Member */}
      {p.viewMode === "admin" && (
        <div className="attn-panel" style={{ marginBottom: 0 }}>
          <div className="attn-panel-head">
            <div>
              <h3>Assign Shift to Member</h3>
              <div className="sub">Set an effective date range</div>
            </div>
          </div>
          <div className="attn-panel-body">
            <form onSubmit={p.handleAssignShift}>
              <div className="attn-field">
                <label>
                  Member <span className="req">*</span>
                </label>
                <select
                  required
                  value={p.assignForm.user_id}
                  onChange={(e) => {
                    p.clearError("user_id");
                    p.setAssignForm((prev: any) => ({ ...prev, user_id: e.target.value }));
                  }}
                >
                  <option value="">Select Member...</option>
                  {p.userOptions.map((o: any) => (
                    <option key={String(o.value)} value={String(o.value)}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="attn-field">
                <label>
                  Shift Pattern <span className="req">*</span>
                </label>
                <select
                  required
                  value={p.assignForm.shift_id}
                  onChange={(e) => {
                    p.clearError("shift_id");
                    p.setAssignForm((prev: any) => ({ ...prev, shift_id: e.target.value }));
                  }}
                >
                  <option value="">Select Shift...</option>
                  {p.shifts.map((s: any) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.shift_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="attn-form-grid">
                <div className="attn-field">
                  <label>
                    Effective From <span className="req">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={p.assignForm.effective_from}
                    onChange={(e) =>
                      p.setAssignForm((prev: any) => ({ ...prev, effective_from: e.target.value }))
                    }
                  />
                </div>
                <div className="attn-field">
                  <label>Effective To</label>
                  <input
                    type="date"
                    value={p.assignForm.effective_to}
                    onChange={(e) =>
                      p.setAssignForm((prev: any) => ({ ...prev, effective_to: e.target.value }))
                    }
                  />
                </div>
              </div>

              <button type="submit" className="attn-btn attn-btn-primary">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Assign Shift
              </button>
            </form>
          </div>
        </div>
      )}
    </div>

    {/* Bottom Panel: Active Shift Assignments */}
    {p.viewMode === "admin" && (
      <div className="attn-panel" style={{ marginTop: 16 }}>
        <div className="attn-panel-head">
          <h3>Active Shift Assignments</h3>
        </div>
        <div>
          {p.shiftAssignments.length === 0 ? (
            <div className="attn-empty">No active shift assignments.</div>
          ) : (
            p.shiftAssignments.map((a: any) => {
              const userName = a.user_name || `User #${a.user_id}`;
              const shiftName = a.shift_name || `Shift #${a.shift_id}`;
              return (
                <div key={a.id} className="attn-card-row">
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{userName}</div>
                    <div className="meta" style={{ fontSize: 11.5, color: "var(--attn-ink-soft)", marginTop: 2 }}>
                      {shiftName} · from {formatDate(a.effective_from)}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {a.effective_to ? (
                      <span className="attn-badge attn-b-pending">until {formatDate(a.effective_to)}</span>
                    ) : (
                      <span className="attn-badge attn-b-present">Ongoing</span>
                    )}
                    <button
                      className="attn-btn attn-btn-icon attn-btn-sm attn-btn-danger"
                      title="Remove"
                      onClick={() => a.id && p.handleDeleteShiftAssignment(a.id)}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6 6 18M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    )}
  </div>
);

export default ShiftsTab;
