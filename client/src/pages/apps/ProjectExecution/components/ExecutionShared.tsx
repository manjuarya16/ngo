export const statusLabel = (s?: string) =>
  (s || "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) || "—";

export const formatDate = (d?: string) => {
  if (!d) return "Ongoing";
  const date = new Date(d);
  return isNaN(date.getTime())
    ? d
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

export const priorityBadge = (p?: string) => {
  if (p === "high") return "bg-danger/15 text-danger";
  if (p === "medium") return "bg-warning/15 text-warning";
  return "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300";
};

export const milestoneBadge = (s?: string) => {
  if (s === "completed") return "bg-success/15 text-success";
  if (s === "in_progress") return "bg-info/15 text-info";
  if (s === "delayed") return "bg-danger/15 text-danger";
  return "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300";
};

export const ProgressRing = ({
  pct,
  color,
  size = 72,
}: {
  pct: number;
  color: string;
  size?: number;
}) => {
  const r = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#e2e8f0"
        strokeWidth={6}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={6}
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.6s ease" }}
      />
      <text
        x="50%"
        y="50%"
        dominantBaseline="middle"
        textAnchor="middle"
        fill={color}
        style={{
          fontSize: 13,
          fontWeight: 700,
          transform: "rotate(90deg)",
          transformOrigin: "50% 50%",
        }}
      >
        {pct}%
      </text>
    </svg>
  );
};

export const EmptyState = ({ icon, text }: { icon: string; text: string }) => (
  <div className="py-14 text-center text-slate-400">
    <i className={`${icon} text-5xl block mb-3 opacity-30`} />
    <p className="text-sm">{text}</p>
  </div>
);
