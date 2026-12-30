import type React from "react";
import type {
  ActionBtnProps,
  EmptyRowProps,
  FieldProps,
  InputProps,
  RequestStatusBadgeProps,
  SectionCardProps,
  SectionSubTitleProps,
  SelectFieldProps,
  StatusBadgeProps,
  TableWrapperProps,
  TdProps,
  TextareaProps,
  ThProps,
} from "@/interface/volunteerAttendanceInterface";

export const Field = ({
  label,
  required,
  error,
  children,
}: FieldProps) => (
  <div className="mb-4">
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5 flex items-center">
      {label}
      {required && <span className="text-red-500 ms-1">*</span>}
    </label>
    {children}
    {error && <p className="text-red-500 text-xs mt-1 font-medium">{error}</p>}
  </div>
);

export const Input = ({
  id,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  disabled,
  className = "",
  min,
  max,
  step,
}: InputProps) => (
  <input
    id={id || name}
    name={name}
    type={type}
    value={value ?? ""}
    onChange={onChange}
    placeholder={placeholder}
    disabled={disabled}
    min={min}
    max={max}
    step={step}
    className={`form-input w-full text-sm disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-800 dark:disabled:text-gray-400 ${className}`}
  />
);

export const SelectField = ({
  id,
  name,
  value,
  onChange,
  options,
  placeholder,
  disabled,
  className = "",
}: SelectFieldProps) => (
  <select
    id={id || name}
    name={name}
    value={value ?? ""}
    onChange={onChange}
    disabled={disabled}
    className={`form-select w-full text-sm disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-800 dark:disabled:text-gray-400 ${className}`}
  >
    {placeholder && <option value="">{placeholder}</option>}
    {options.map((opt) => (
      <option key={opt.value} value={opt.value}>
        {opt.label}
      </option>
    ))}
  </select>
);

export const Textarea = ({
  id,
  name,
  value,
  onChange,
  placeholder,
  rows = 3,
  disabled,
}: TextareaProps) => (
  <textarea
    id={id || name}
    name={name}
    value={value ?? ""}
    onChange={onChange}
    placeholder={placeholder}
    rows={rows}
    disabled={disabled}
    className="form-input w-full text-sm disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-800 dark:disabled:text-gray-400"
  />
);

export const SectionCard = ({
  title,
  headerRight,
  children,
  className = "",
}: SectionCardProps) => (
  <div className={`card mb-4 ${className}`}>
    <div className="flex justify-between items-center px-5 py-4 border-b border-gray-200 dark:border-gray-700">
      <h4 className="text-base font-bold text-gray-800 dark:text-gray-100">
        {title}
      </h4>
      {headerRight}
    </div>
    <div className="p-5">{children}</div>
  </div>
);

export const SectionSubTitle = ({ label }: SectionSubTitleProps) => (
  <h6 className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-4">
    {label}
  </h6>
);

export const StatusBadge = ({ status }: StatusBadgeProps) => {
  switch (status) {
    case "full_day":
      return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">Present</span>;
    case "first_half":
      return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">First Half</span>;
    case "second_half":
      return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">Second Half</span>;
    case "half_day":
      return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-cyan-50 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400">Half Day</span>;
    case "absent":
      return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400">Absent</span>;
    case "leave":
      return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">On Leave</span>;
    case "wfh":
      return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400">WFH</span>;
    default:
      return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">—</span>;
  }
};

export const RequestStatusBadge = ({ status }: RequestStatusBadgeProps) => {
  switch (status) {
    case "approved":
      return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">Approved</span>;
    case "rejected":
      return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400">Rejected</span>;
    default:
      return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">Pending</span>;
  }
};

export const TableWrapper = ({ children }: TableWrapperProps) => (
  <div className="overflow-x-auto">
    <table className="w-full text-sm">
      {children}
    </table>
  </div>
);

export const Th = ({ children, right }: ThProps) => (
  <th className={`px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 ${right ? "text-right" : "text-left"}`}>
    {children}
  </th>
);

export const Td = ({ children, className = "" }: TdProps) => (
  <td className={`px-3 py-3 border-b border-gray-100 dark:border-gray-800 text-gray-700 dark:text-gray-300 ${className}`}>
    {children}
  </td>
);

export const EmptyRow = ({ colSpan, message }: EmptyRowProps) => (
  <tr>
    <td colSpan={colSpan} className="px-3 py-8 text-center text-sm text-gray-400 dark:text-gray-500">
      {message}
    </td>
  </tr>
);

export const ActionBtn = ({
  onClick,
  variant = "default",
  title,
  children,
}: ActionBtnProps) => {
  const cls = {
    default: "p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors inline-flex items-center justify-center",
    danger:  "p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors inline-flex items-center justify-center",
    success: "p-1.5 rounded-lg text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors inline-flex items-center justify-center",
    blue:    "p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors inline-flex items-center justify-center",
  }[variant];
  return (
    <button type="button" onClick={onClick} title={title} className={cls}>
      {children}
    </button>
  );
};
