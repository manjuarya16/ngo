import React, { useState } from "react";
import { formatDate, formatTime } from "../constants";
import type { OvertimeRecord } from "@/interface/volunteerAttendanceInterface";

const AVATAR_COLORS = ["#6366f1", "#0891b2", "#d97706", "#059669", "#db2777", "#7c3aed"];
const avatarColor = (id: number) => AVATAR_COLORS[Math.abs(id) % AVATAR_COLORS.length];
const initials = (n: string) =>
  n
    ? n
        .split(" ")
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "??";

const StatusBadge = ({ status }: { status: string }) => {
  const map: Record<string, string> = {
    pending: "attn-b-pending",
    approved: "attn-b-approved",
    rejected: "attn-b-rejected",
  };
  const labels: Record<string, string> = {
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
  };
  return (
    <span className={`attn-badge ${map[status] || "attn-b-pending"}`}>
      <span className="dot" />
      {labels[status] || status}
    </span>
  );
};

const OvertimeTab: React.FC<any> = (p: any) => {
  const [rejectId, setRejectId] = useState<number | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [rejectError, setRejectError] = useState("");

  const submitReject = () => {
    if (!rejectNote.trim()) {
      setRejectError("Rejection note is required");
      return;
    }
    if (rejectId !== null) {
      p.handleRejectOvertime(rejectId, rejectNote.trim());
      setRejectId(null);
      setRejectNote("");
      setRejectError("");
    }
  };

  return (
    <div>
      <div className="attn-panel">
        <div className="attn-panel-head">
          <div>
            <h3>{p.viewMode === "admin" ? "Pending Overtime Requests" : "My Overtime Records"}</h3>
            <div className="sub">
              OT = Worked hours − minimum working hours ({p.settingsForm?.min_working_hours ?? 8}h/day)
            </div>
          </div>
        </div>

        <div className="attn-req-list">
          {p.overtimeRecords.length === 0 ? (
            <div className="attn-empty">No overtime records found.</div>
          ) : (
            p.overtimeRecords.map((o: OvertimeRecord) => {
              const userName = (o as any).user_name || `User #${o.user_id}`;
              const avColor = avatarColor(o.user_id || o.id || 1);
              return (
                <div key={o.id} className="attn-req-card">
                  <div className="attn-who">
                    <div className="attn-avatar" style={{ background: avColor }}>
                      {initials(userName)}
                    </div>
                    <div>
                      <div className="name">{userName}</div>
                      <div className="meta">{formatDate(o.ot_date)}</div>
                    </div>
                  </div>
                  <div className="attn-req-detail">
                    In <b>{formatTime(o.in_time)}</b> → Out <b>{formatTime(o.out_time)}</b> (expected {formatTime(o.expected_out_time)})
                    <br />
                    <span className="attn-badge attn-b-first" style={{ marginTop: 2 }}>
                      +{Number(o.ot_hours).toFixed(2)}h OT
                    </span>
                  </div>
                  <StatusBadge status={o.status} />
                  <div className="attn-req-actions">
                    {p.viewMode === "admin" && o.status === "pending" && (
                      <>
                        <button
                          className="attn-btn attn-btn-icon attn-btn-success"
                          title="Approve"
                          onClick={() => p.handleApproveOvertime(o.id!)}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        </button>
                        <button
                          className="attn-btn attn-btn-icon attn-btn-danger"
                          title="Reject"
                          onClick={() => {
                            setRejectId(o.id!);
                            setRejectNote("");
                            setRejectError("");
                          }}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                            <path d="M18 6 6 18M6 6l12 12" />
                          </svg>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Reject Modal */}
      {rejectId !== null && (
        <div className="attn-modal-overlay" onClick={() => setRejectId(null)}>
          <div className="attn-modal" onClick={(e) => e.stopPropagation()}>
            <h4>Rejection Note</h4>
            <div className="sub">Provide a short reason for rejecting this request.</div>
            <div className="attn-field">
              <textarea
                value={rejectNote}
                onChange={(e) => {
                  setRejectNote(e.target.value);
                  setRejectError("");
                }}
                rows={3}
                placeholder="E.g. Not pre-approved by manager..."
              />
              {rejectError && <span style={{ color: "var(--attn-absent)", fontSize: 11.5 }}>{rejectError}</span>}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button
                type="button"
                className="attn-btn"
                onClick={() => {
                  setRejectId(null);
                  setRejectNote("");
                  setRejectError("");
                }}
              >
                Cancel
              </button>
              <button type="button" className="attn-btn attn-btn-danger" onClick={submitReject}>
                Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OvertimeTab;
