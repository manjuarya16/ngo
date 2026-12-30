import type React from "react";

export const Field = ({
  label,
  required,
  error,
  children,
}: {
  label: string | React.ReactNode;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) => (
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
  onBlur,
  placeholder,
  type = "text",
  disabled,
  className = "",
  max,
  min,
}: {
  id?: string;
  name: string;
  value?: string | number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
  className?: string;
  max?: string;
  min?: string;
}) => (
  <input
    id={id || name}
    name={name}
    type={type}
    value={value ?? ""}
    onChange={onChange}
    onBlur={onBlur}
    placeholder={placeholder}
    disabled={disabled}
    max={max}
    min={min}
    className={`form-input w-full text-sm disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-800 dark:disabled:text-gray-400 ${className}`}
  />
);

export const Select = ({
  id,
  name,
  value,
  onChange,
  options,
  placeholder,
  disabled,
  className = "",
}: {
  id?: string;
  name: string;
  value?: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options: { label: string; value: string }[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}) => (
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
  onBlur,
  placeholder,
  rows = 3,
  disabled,
}: {
  id?: string;
  name: string;
  value?: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  rows?: number;
  disabled?: boolean;
}) => (
  <textarea
    id={id || name}
    name={name}
    value={value ?? ""}
    onChange={onChange}
    onBlur={onBlur}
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
}: {
  title: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) => (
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

export const SubTabs = ({
  tabs,
  activeTab,
  onChange,
}: {
  tabs: string[];
  activeTab: number;
  onChange: (index: number) => void;
}) => (
  <div className="flex border-b border-gray-200 dark:border-gray-700 mb-4 overflow-x-auto">
    {tabs.map((tab, idx) => (
      <button
        key={idx}
        type="button"
        onClick={() => onChange(idx)}
        className={`px-4 py-2.5 border-b-2 text-sm font-medium whitespace-nowrap transition-colors ${
          activeTab === idx
            ? "border-primary text-primary"
            : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
        }`}
      >
        {tab}
      </button>
    ))}
  </div>
);
