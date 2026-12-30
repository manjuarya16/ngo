import type { ReactNode, InputHTMLAttributes } from "react";
import type {
  FieldProps,
  SelectFieldProps,
} from "@/interface/projectManagementInterface";

export type { FieldProps, SelectFieldProps };

export const today = () => new Date().toISOString().slice(0, 10);

export const addDays = (dateValue: string, days: number) => {
  const date = new Date(dateValue);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

export const numberValue = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const formatCurrency = (value: unknown) =>
  `Rs. ${numberValue(value).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

export const statusBadgeClass = (status?: string) => {
  switch (status) {
    case "active":
    case "completed":
    case "approved":
      return "bg-success/20 text-success";
    case "on_hold":
    case "in_progress":
    case "submitted":
    case "delayed":
      return "bg-warning/20 text-warning";
    case "closed":
    case "cancelled":
    case "inactive":
      return "bg-danger/20 text-danger";
    default:
      return "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300";
  }
};

export const Field = ({
  label,
  value,
  type = "text",
  required,
  placeholder,
  min,
  max,
  error,
  onChange,
}: FieldProps) => (
  <div>
    <label className="block text-sm font-medium mb-1">
      {label}
      {required && <span className="text-danger ms-1">*</span>}
    </label>
    <input
      type={type}
      className={`form-input w-full${error ? " border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
      value={value ?? ""}
      placeholder={placeholder}
      required={required}
      min={min}
      max={max}
      onChange={(event) => onChange(event.target.value)}
    />
    {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
  </div>
);

export const SelectField = ({
  label,
  value,
  required,
  options,
  placeholder = "Select",
  error,
  onChange,
}: SelectFieldProps) => {
  const seen = new Set<string>();
  const dedupedOptions = options.filter((opt) => {
    const k = String(opt.value);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return (
    <div>
      <label className="block text-sm font-medium mb-1">
        {label}
        {required && <span className="text-danger ms-1">*</span>}
      </label>
      <select
        className={`form-select w-full${error ? " border-red-500 focus:border-red-500" : ""}`}
        value={value ?? ""}
        required={required}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{placeholder}</option>
        {dedupedOptions.map((option) => (
          <option key={String(option.value)} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
};

export const TextAreaField = ({
  label,
  value,
  required,
  placeholder,
  error,
  onChange,
}: FieldProps) => (
  <div>
    <label className="block text-sm font-medium mb-1">
      {label}
      {required && <span className="text-danger ms-1">*</span>}
    </label>
    <textarea
      className={`form-input w-full${error ? " border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
      rows={3}
      value={value ?? ""}
      placeholder={placeholder}
      required={required}
      onChange={(event) => onChange(event.target.value)}
    />
    {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
  </div>
);

export const SectionCard = ({
  title,
  icon,
  action,
  children,
}: {
  title: string;
  icon: string;
  action?: ReactNode;
  children: ReactNode;
}) => (
  <div className="card p-6">
    <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
      <h3 className="font-semibold">{title}</h3>
      <div className="flex items-center gap-3">
        {action}
        <div className="inline-flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-700 w-9 h-9">
          <i className={`${icon} text-lg`} />
        </div>
      </div>
    </div>
    {children}
  </div>
);

export const AddRowButton = ({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="btn bg-primary/20 text-sm font-medium text-primary hover:text-white hover:bg-primary"
  >
    <i className="mgc_add_circle_line me-2" />
    {label}
  </button>
);

export const DeleteIconButton = ({ onClick }: { onClick: () => void | Promise<void> }) => (
  <button
    type="button"
    onClick={onClick as () => void}
    title="Delete"
    className="text-danger"
  >
    <i className="mgc_delete_line text-lg" />
  </button>
);

/* ── Shared display helpers used by Detail & Execution views ── */

export const statusLabel = (status?: string) =>
  (status || "draft")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

export const memberStatusBadge = (status?: string) => {
  switch (status) {
    case "active":
      return "bg-success/15 text-success";
    case "inactive":
      return "bg-danger/15 text-danger";
    case "completed":
      return "bg-info/15 text-info";
    default:
      return "bg-slate-100 text-slate-500";
  }
};

export const InfoCard = ({
  icon,
  label,
  value,
  color = "text-primary",
  bg = "bg-primary/10",
}: {
  icon: string;
  label: string;
  value: any;
  color?: string;
  bg?: string;
}) => (
  <div className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
    <div
      className={`w-11 h-11 rounded-xl ${bg} flex items-center justify-center shrink-0`}
    >
      <i className={`${icon} text-xl ${color}`} />
    </div>
    <div className="min-w-0">
      <p className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-0.5">
        {label}
      </p>
      <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
        {value || "—"}
      </p>
    </div>
  </div>
);

export const StatBadge = ({
  label,
  value,
  color,
}: {
  label: string;
  value: any;
  color: string;
}) => (
  <div className={`rounded-xl p-4 ${color}`}>
    <p className="text-2xl font-bold">{value}</p>
    <p className="text-xs mt-1 opacity-80 font-medium">{label}</p>
  </div>
);

export const BudgetBar = ({
  allocated,
  utilized,
}: {
  allocated?: number | string;
  utilized?: number | string;
}) => {
  const total = numberValue(allocated);
  const used = numberValue(utilized);
  const pct = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;
  const barColor =
    pct >= 90 ? "bg-danger" : pct >= 60 ? "bg-warning" : "bg-success";
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-500">Utilized</span>
        <span className="font-medium">{pct}%</span>
      </div>
      <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1.5">
        <div
          className={`h-1.5 rounded-full ${barColor} transition-all`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

export const EmptyState = ({ icon, text }: { icon: string; text: string }) => (
  <div className="py-16 text-center text-slate-400">
    <i className={`${icon} text-5xl block mb-3 opacity-40`} />
    <p className="text-sm">{text}</p>
  </div>
);
