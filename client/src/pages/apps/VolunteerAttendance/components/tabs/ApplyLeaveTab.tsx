import React from "react";

const ApplyLeaveTab: React.FC<any> = (p: any) => (
  <div className="attn-form-grid" style={{ alignItems: "start" }}>
    <div className="attn-panel" style={{ marginBottom: 0 }}>
      <div className="attn-panel-head">
        <div>
          <h3>Apply for Leave</h3>
          <div className="sub">Submit your leave application for approval</div>
        </div>
      </div>
      <div className="attn-panel-body">
        <form onSubmit={p.handleApplyLeave}>
          <div className="attn-form-grid">
            <div className="attn-field">
              <label>
                From Date <span className="req">*</span>
              </label>
              <input
                type="date"
                required
                value={p.leaveForm.from_date}
                min={p.formatLocalDateToday}
                onChange={(e) => {
                  p.handleLeaveDateInput("from_date", e.target.value);
                }}
                onBlur={(e) => {
                  const msg = p.getLeaveDateValidationError(e.target.value);
                  if (msg) {
                    e.target.setCustomValidity(msg);
                    e.target.reportValidity();
                  } else {
                    e.target.setCustomValidity("");
                  }
                }}
              />
            </div>
            <div className="attn-field">
              <label>
                To Date <span className="req">*</span>
              </label>
              <input
                type="date"
                required
                value={p.leaveForm.to_date}
                onChange={(e) => {
                  p.handleLeaveDateInput("to_date", e.target.value);
                }}
                min={p.leaveForm.from_date || undefined}
                onBlur={(e) => {
                  const msg = p.getLeaveDateValidationError(e.target.value);
                  if (msg) {
                    e.target.setCustomValidity(msg);
                    e.target.reportValidity();
                  } else if (p.validateLeaveDateRange(p.leaveForm.from_date, e.target.value)) {
                    const rangeMsg = p.validateLeaveDateRange(p.leaveForm.from_date, e.target.value);
                    e.target.setCustomValidity(rangeMsg);
                    e.target.reportValidity();
                  } else {
                    e.target.setCustomValidity("");
                  }
                }}
              />
            </div>
          </div>
          <div className="attn-field">
            <label>
              Reason / Description <span className="req">*</span>
            </label>
            <textarea
              required
              rows={2}
              placeholder="Explain the reason briefly..."
              value={p.leaveForm.reason}
              onChange={(e) => {
                p.clearError("reason");
                p.setLeaveForm((prev: any) => ({ ...prev, reason: e.target.value }));
              }}
            />
          </div>
          <div className="attn-form-grid">
            <div className="attn-field">
              <label>Emergency Contact</label>
              <input
                type="text"
                placeholder="Mobile number"
                value={p.leaveForm.contact_during_leave}
                onChange={(e) => {
                  p.clearError("contact_during_leave");
                  p.setLeaveForm((prev: any) => ({ ...prev, contact_during_leave: e.target.value }));
                }}
              />
            </div>
            <div className="attn-field">
              <label>Reporting Approver</label>
              <select
                value={p.leaveForm.reporting_to}
                onChange={(e) => {
                  p.clearError("reporting_to");
                  p.setLeaveForm((prev: any) => ({ ...prev, reporting_to: e.target.value }));
                }}
              >
                <option value="">Select Approver...</option>
                {p.userOptions.map((o: any) => (
                  <option key={String(o.value)} value={String(o.value)}>
                    {o.label} (Coordinator)
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button type="submit" className="attn-btn attn-btn-primary" style={{ width: "100%", justifyContent: "center" }}>
            Submit Leave Request
          </button>
        </form>
      </div>
    </div>
  </div>
);

export default ApplyLeaveTab;
