import React from "react";
import { WEEKLY_OFF_OPTIONS } from "../constants";

const SettingsTab: React.FC<any> = (p: any) => (
  <div className="attn-panel">
    <div className="attn-panel-head">
      <h3>Attendance Policy Settings</h3>
    </div>
    <div className="attn-panel-body">
      <form onSubmit={p.handleSaveSettings}>
        <div className="attn-section-sub">Office Timings</div>
        <div className="attn-form-grid">
          <div className="attn-field">
            <label>
              Office Start Time <span className="req">*</span>
            </label>
            <input
              type="time"
              required
              value={p.settingsForm.office_start_time}
              onChange={(e) => {
                p.clearError("office_start_time");
                p.setSettingsForm((prev: any) => ({ ...prev, office_start_time: e.target.value }));
              }}
            />
          </div>
          <div className="attn-field">
            <label>
              Office End Time <span className="req">*</span>
            </label>
            <input
              type="time"
              required
              value={p.settingsForm.office_end_time}
              onChange={(e) => {
                p.clearError("office_end_time");
                p.setSettingsForm((prev: any) => ({ ...prev, office_end_time: e.target.value }));
              }}
            />
          </div>
          <div className="attn-field">
            <label>
              Late Mark After (minutes) <span className="req">*</span>
            </label>
            <input
              type="number"
              className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              required
              value={p.settingsForm.late_mark_mins}
              onChange={(e) => {
                p.clearError("late_mark_mins");
                p.setSettingsForm((prev: any) => ({ ...prev, late_mark_mins: Number(e.target.value) }));
              }}
            />
          </div>
          <div className="attn-field">
            <label>
              Min Working Hours / Day <span className="req">*</span>
            </label>
            <input
              type="number"
              className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              required
              value={p.settingsForm.min_working_hours}
              onChange={(e) => {
                p.clearError("min_working_hours");
                p.setSettingsForm((prev: any) => ({ ...prev, min_working_hours: Number(e.target.value) }));
              }}
            />
          </div>
          <div className="attn-field">
            <label>Weekly Off</label>
            <select
              value={p.settingsForm.weekly_off}
              onChange={(e) => {
                p.clearError("weekly_off");
                p.setSettingsForm((prev: any) => ({ ...prev, weekly_off: e.target.value }));
              }}
            >
              {WEEKLY_OFF_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="attn-field">
            <label>
              Auto Mark Absent After <span className="req">*</span>
            </label>
            <input
              type="time"
              required
              value={p.settingsForm.auto_absent_time}
              onChange={(e) => {
                p.clearError("auto_absent_time");
                p.setSettingsForm((prev: any) => ({ ...prev, auto_absent_time: e.target.value }));
              }}
            />
          </div>
        </div>

        <button type="submit" className="attn-btn attn-btn-primary" style={{ marginTop: 14 }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" />
            <path d="M17 21v-8H7v8M7 3v5h8" />
          </svg>
          Save Settings
        </button>
      </form>
    </div>
  </div>
);

export default SettingsTab;
