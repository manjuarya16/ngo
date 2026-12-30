import React from "react";

import { FormFieldProps } from "@/interface/branchInterface";

export const FormField: React.FC<FormFieldProps> = ({
  field,
  value,
  onChange,
  error,
}) => {
  const baseClasses = "form-input";
  const customClasses = field.className
    ? `${baseClasses} ${field.className}`
    : baseClasses;

  switch (field.type) {
    case "email":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">{field.label}</label>
          <input
            type="email"
            name={field.key}
            className={baseClasses}
            placeholder={field.placeholder}
            value={value}
            onChange={onChange}
            required={field.required}
          />
        </div>
      );

    case "number":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">{field.label}</label>
          <input
            type="number"
            name={field.key}
            className={baseClasses}
            placeholder={field.placeholder}
            value={value}
            onChange={onChange}
            required={field.required}
          />
        </div>
      );

    case "date":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">{field.label}</label>
          <input
            type="date"
            name={field.key}
            className={baseClasses}
            value={value}
            onChange={onChange}
            required={field.required}
          />
        </div>
      );

    case "textarea":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">{field.label}</label>
          <textarea
            name={field.key}
            className={baseClasses}
            placeholder={field.placeholder}
            value={value}
            onChange={onChange}
            rows={4}
            required={field.required}
          />
        </div>
      );

    case "dropdown":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">{field.label}</label>
          <select
            name={field.key}
            className={baseClasses}
            value={value}
            onChange={onChange}
            required={field.required}
          >
            {field.options?.map((option: any) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {error ? <p className="text-red-500 text-sm mt-1">{error}</p> : null}
        </div>
      );

    case "radio":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">{field.label}</label>
          <div className="flex gap-x-6">
            {field.options?.map((option: any) => (
              <div key={option.value} className="flex">
                <input
                  type="radio"
                  id={`${field.key}-${option.value}`}
                  name={field.key}
                  value={option.value}
                  checked={String(value) === option.value}
                  onChange={onChange}
                  className="form-radio"
                />
                <label
                  htmlFor={`${field.key}-${option.value}`}
                  className="text-sm text-gray-500 ms-2 dark:text-gray-400"
                >
                  {option.label}
                </label>
              </div>
            ))}
          </div>
        </div>
      );

    case "checkbox":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">{field.label}</label>
          <input
            type="checkbox"
            name={field.key}
            className="form-checkbox"
            checked={value}
            onChange={(e) =>
              onChange({
                ...e,
                target: { ...e.target, value: e.target.checked },
              } as any)
            }
            required={field.required}
          />
        </div>
      );

    case "file":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">{field.label}</label>
          <input
            type="file"
            name={field.key}
            className={baseClasses}
            onChange={onChange}
            required={field.required}
          />
        </div>
      );

    case "url":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">{field.label}</label>
          <input
            type="url"
            name={field.key}
            className={baseClasses}
            placeholder={field.placeholder}
            value={value}
            onChange={onChange}
            required={field.required}
          />
        </div>
      );

    default:
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">{field.label}</label>
          <input
            type="text"
            name={field.key}
            className={`${baseClasses}${field.disabled ? " cursor-not-allowed opacity-70" : ""}`}
            placeholder={field.placeholder}
            value={value}
            onChange={onChange}
            required={field.required}
            disabled={field.disabled}
          />
        </div>
      );
  }
};
