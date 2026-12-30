import React from "react";

import { FormFieldProps } from "@/interface/branchInterface";

export const FormField: React.FC<FormFieldProps & { disabled?: boolean }> = ({
  field,
  value,
  onChange,
  error,
  disabled,
}) => {
  const baseClasses = "form-input";

  switch (field.type) {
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
            disabled={disabled}
          />
          {error ? <p className="text-red-500 text-sm mt-1">{error}</p> : null}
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
            disabled={disabled}
          />
          {error ? <p className="text-red-500 text-sm mt-1">{error}</p> : null}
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
            disabled={disabled}
          >
            <option value="">Select</option>
            {field.options?.map((option: any) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {error ? <p className="text-red-500 text-sm mt-1">{error}</p> : null}
        </div>
      );

    default:
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">{field.label}</label>
          <input
            type="text"
            name={field.key}
            className={baseClasses}
            placeholder={field.placeholder}
            value={value}
            onChange={onChange}
            required={field.required}
            disabled={disabled}
          />
          {error ? <p className="text-red-500 text-sm mt-1">{error}</p> : null}
        </div>
      );
  }
};

export default FormField;
