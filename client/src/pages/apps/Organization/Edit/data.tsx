import React from "react";

import { EditField, FormFieldProps } from "@/interface/organinizationInterfac";

export const FormField: React.FC<FormFieldProps> = ({
  field,
  value,
  onChange,
  error,
}) => {
  const baseClasses = "form-input";
  const errorClasses = error
    ? "border-red-500 focus:ring-red-500 focus:border-red-500"
    : "";

  switch (field.type) {
    case "email":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">
            {field.label}
            {field.required && <span className="text-red-500 ms-1">*</span>}
          </label>
          <input
            type="email"
            name={field.key}
            className={`${baseClasses} ${errorClasses}`}
            placeholder={field.placeholder}
            value={value}
            onChange={onChange}
            required={field.required}
          />
          {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
      );

    case "tel":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">
            {field.label}
            {field.required && <span className="text-red-500 ms-1">*</span>}
          </label>
          <input
            type="tel"
            name={field.key}
            className={`${baseClasses} ${errorClasses}`}
            placeholder={field.placeholder}
            value={value}
            maxLength={10}
            onChange={(e) => {
              const numeric = e.target.value.replace(/\D/g, "").slice(0, 10);
              onChange({
                ...e,
                target: { ...e.target, name: field.key, value: numeric },
              } as any);
            }}
            required={field.required}
          />
          {value && value.length > 0 && value.length < 10 && (
            <p className="mt-1 text-sm text-red-500">Phone number must be exactly 10 digits</p>
          )}
          {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
      );

    case "url":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">
            {field.label}
            {field.required && <span className="text-red-500 ms-1">*</span>}
          </label>
          <input
            type="url"
            name={field.key}
            className={`${baseClasses} ${errorClasses}`}
            placeholder={field.placeholder}
            value={value}
            onChange={onChange}
            required={field.required}
          />
          {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
      );

    case "number":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">
            {field.label}
            {field.required && <span className="text-red-500 ms-1">*</span>}
          </label>
          <input
            type="number"
            name={field.key}
            className={`${baseClasses} ${errorClasses}`}
            placeholder={field.placeholder}
            value={value}
            onChange={onChange}
            required={field.required}
          />
          {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
      );

    case "date":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">
            {field.label}
            {field.required && <span className="text-red-500 ms-1">*</span>}
          </label>
          <input
            type="date"
            name={field.key}
            className={`${baseClasses} ${errorClasses}`}
            value={value}
            min="1900-01-01"
            max={new Date().toISOString().split("T")[0]}
            onChange={onChange}
            required={field.required}
          />
          {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
      );

    case "textarea":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">
            {field.label}
            {field.required && <span className="text-red-500 ms-1">*</span>}
          </label>
          <textarea
            name={field.key}
            className={`${baseClasses} ${errorClasses}`}
            placeholder={field.placeholder}
            value={value}
            onChange={onChange}
            rows={4}
            required={field.required}
          />
          {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
      );

    case "dropdown":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">
            {field.label}
            {field.required && <span className="text-red-500 ms-1">*</span>}
          </label>
          <select
            name={field.key}
            className={`${baseClasses} ${errorClasses}`}
            value={value}
            onChange={onChange}
            required={field.required}
          >
            {field.options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
      );

    case "radio":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">
            {field.label}
            {field.required && <span className="text-red-500 ms-1">*</span>}
          </label>
          <div className="space-y-2">
            {field.options?.map((option) => (
              <div key={option.value} className="flex items-center">
                <input
                  type="radio"
                  id={`${field.key}-${option.value}`}
                  name={field.key}
                  value={option.value}
                  checked={value === option.value}
                  onChange={onChange}
                  required={field.required}
                  className="h-4 w-4"
                />
                <label htmlFor={`${field.key}-${option.value}`} className="ml-2">
                  {option.label}
                </label>
              </div>
            ))}
          </div>
          {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
      );

    case "checkbox":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">
            {field.label}
            {field.required && <span className="text-red-500 ms-1">*</span>}
          </label>
          <div className="space-y-2">
            {field.options?.map((option) => (
              <div key={option.value} className="flex items-center">
                <input
                  type="checkbox"
                  id={`${field.key}-${option.value}`}
                  name={field.key}
                  value={option.value}
                  checked={value?.includes(option.value)}
                  onChange={onChange}
                  className="h-4 w-4"
                />
                <label htmlFor={`${field.key}-${option.value}`} className="ml-2">
                  {option.label}
                </label>
              </div>
            ))}
          </div>
          {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
      );

    case "file":
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">
            {field.label}
            {field.required && <span className="text-red-500 ms-1">*</span>}
          </label>
          <input
            type="file"
            name={field.key}
            className={`form-input ${errorClasses}`}
            onChange={onChange}
            required={field.required}
          />
          {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
      );

    case "text":
    default:
      return (
        <div className={field.className || ""}>
          <label className="mb-2 block">
            {field.label}
            {field.required && <span className="text-red-500 ms-1">*</span>}
          </label>
          <input
            type="text"
            name={field.key}
            className={`${baseClasses} ${errorClasses}`}
            placeholder={field.placeholder}
            value={value}
            onChange={onChange}
            required={field.required}
          />
          {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
      );
  }
};
