import React from "react";
import { formatDate } from "../constants";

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

const LeavesTab: React.FC<any> = (p: any) => {
  return (
    <div>
      {/* Leave Applications Panel */}
      <div className="attn-panel">
        <div className="attn-panel-head">
          <div>
            <h3>Leave Applications</h3>
            <div className="sub">Review and approve pending leave requests</div>
          </div>
        </div>
        <div className="attn-req-list">
          {p.leaves.length === 0 ? (
            <div className="attn-empty">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6" />
              </svg>
              <div>No leave applications found.</div>
            </div>
          ) : (
            p.leaves.map((l: any) => {
              const userName = l.user_name || `User #${l.user_id}`;
              const avColor = avatarColor(l.user_id || l.id);
              return (
                <div key={l.id} className="attn-req-card">
                  <div className="attn-who">
                    <div className="attn-avatar" style={{ background: avColor }}>
                      {initials(userName)}
                    </div>
                    <div>
                      <div className="name">{userName}</div>
                      <div className="meta">{l.leave_type}</div>
                    </div>
                  </div>
                  <div className="attn-req-detail">
                    <b>{formatDate(l.from_date)}</b> to <b>{formatDate(l.to_date)}</b>
                    {l.half_day && l.half_day !== "no" ? ` · ${l.half_day}` : ""}
                    <br />
                    {l.reason || "—"}
                  </div>
                  <StatusBadge status={l.status} />
                  <div className="attn-req-actions">
                    {p.viewMode === "admin" && l.status === "pending" && (
                      <>
                        <button
                          className="attn-btn attn-btn-icon attn-btn-success"
                          title="Approve"
                          onClick={() => p.handleReviewLeave(l.id, "approved")}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        </button>
                        <button
                          className="attn-btn attn-btn-icon attn-btn-danger"
                          title="Reject"
                          onClick={() => p.handleReviewLeave(l.id, "rejected")}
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

      {/* Comp Off & OD Requests Panel - removed */}
    </div>
  );
};

export default LeavesTab;
