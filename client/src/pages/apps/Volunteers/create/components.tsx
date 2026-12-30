import type { FieldErrors, UseFormRegister } from "react-hook-form";
import type { VolunteerFormData } from "@/schemas/volunteerSchema";
import { inputCls, inputErrCls, labelCls } from "./style";

// ─── Section title ────────────────────────────────────────────────────────────

export const SectionTitle = ({ title }: { title: string }) => (
  <div className="mt-6 mb-4">
    <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 border-b border-gray-100 dark:border-gray-700 pb-2">
      {title}
    </p>
  </div>
);

// ─── Field wrapper ────────────────────────────────────────────────────────────

export const Field = ({
  label,
  required,
  children,
  colSpan,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  colSpan?: number;
}) => (
  <div
    className={
      colSpan === 2 ? "md:col-span-2" : colSpan === 3 ? "md:col-span-3" : ""
    }
  >
    <label className={labelCls}>
      {label}
      {required && <span className="text-red-500 ms-1">*</span>}
    </label>
    {children}
  </div>
);

// ─── renderFieldErrors ────────────────────────────────────────────────────────
// Mirrors the Users module pattern exactly.
// RHF stores errors as { fieldName: { message: string } } so we unwrap
// .message into a flat string before the same collect/dedup logic runs.

export const makeRenderFieldErrors =
  (errors: FieldErrors<VolunteerFormData>) => (key: string) => {
    const collect = (k: string): string[] => {
      const val = (errors as any)[k];
      if (!val) return [];
      // RHF wraps messages: { message: "..." }
      if (typeof val === "object" && !Array.isArray(val) && val.message)
        return [String(val.message)];
      return Array.isArray(val) ? val.map(String) : [String(val)];
    };

    let msgs = collect(key);
    Object.keys(errors).forEach((k) => {
      if (k === key) return;
      if (
        k.endsWith(`.${key}`) ||
        k.startsWith(`${key}.`) ||
        k.includes(`.${key}.`)
      )
        msgs = msgs.concat(collect(k));
    });
    msgs = Array.from(new Set(msgs));
    if (msgs.length === 0) return null;
    return msgs.map((m, i) => (
      <p key={`${key}-${i}`} className="mt-1 text-sm text-red-500">
        {m}
      </p>
    ));
  };

// ─── inputCls / selectCls helpers ────────────────────────────────────────────
// Mirrors inputCls(field) from Users — returns error border when the field
// has an error, normal border otherwise.

export const makeInputCls =
  (errors: FieldErrors<VolunteerFormData>) =>
  (field: string): string =>
    (errors as any)[field] ? inputErrCls : inputCls;

// ─── renderSelect factory ─────────────────────────────────────────────────────

export const makeRenderSelect =
  (
    register: UseFormRegister<VolunteerFormData>,
    errors: FieldErrors<VolunteerFormData>,
    watch?: any,
  ) =>
  (
    fieldName: keyof VolunteerFormData,
    options: readonly { label: string; value: string }[],
    opts?: { valueAsNumber?: boolean },
  ) => {
    const rawValue = watch ? watch(fieldName) : undefined;
    const strVal =
      rawValue !== undefined && rawValue !== null ? String(rawValue) : "";
    const hasValue =
      strVal.trim() !== "" && strVal !== "undefined" && strVal !== "null";

    // Find if exact or case-insensitive match exists in options
    const matchedOption = hasValue
      ? options.find(
          (o) =>
            o.value === strVal ||
            o.value.toLowerCase() === strVal.toLowerCase() ||
            o.label.toLowerCase() === strVal.toLowerCase(),
        )
      : undefined;

    const selectedValue = matchedOption ? matchedOption.value : strVal;

    return (
      <select
        className={(errors as any)[fieldName] ? inputErrCls : inputCls}
        value={selectedValue}
        {...register(fieldName, opts)}
      >
        <option value="">— select —</option>
        {hasValue && !matchedOption && (
          <option value={strVal}>{strVal}</option>
        )}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  };
