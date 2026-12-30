import { type FormEvent, type ReactNode } from "react";
import type {
  StockIn,
  StockInSource,
  StockItem,
  StockItemCategory,
  StockOut,
  StockOutPurpose,
  StockUnit,
} from "@/interface/stockInterface";

export const categories: StockItemCategory[] = [
  "Food",
  "Medicine",
  "Clothing",
  "Education",
  "Hygiene",
];
export const units: { value: StockUnit; label: string }[] = [
  // Weight
  { value: "Gram", label: "Gram (g)" },
  { value: "Kg", label: "Kilogram (Kg)" },
  { value: "Quintal", label: "Quintal (100 Kg)" },
  { value: "Ton", label: "Ton (1000 Kg)" },
  // Volume
  { value: "ML", label: "Millilitre (ML)" },
  { value: "Litre", label: "Litre (L)" },
  // Count
  { value: "Piece", label: "Piece" },
  { value: "Dozen", label: "Dozen (12 pcs)" },
  { value: "Set", label: "Set" },
  { value: "Pair", label: "Pair" },
  { value: "Bundle", label: "Bundle" },
  // Packaging
  { value: "Packet", label: "Packet" },
  { value: "Box", label: "Box" },
  { value: "Bag", label: "Bag" },
  { value: "Bottle", label: "Bottle" },
  // Medical
  { value: "Tablet", label: "Tablet" },
  { value: "Strip", label: "Strip" },
  { value: "Vial", label: "Vial" },
  // Other
  { value: "Meter", label: "Meter (m)" },
  { value: "INR", label: "INR (₹)" },
  { value: "Session", label: "Session" },
];
export const sources: StockInSource[] = ["Purchase", "Self Entry"];
export const purposes: StockOutPurpose[] = [
  "Monthly Ration",
  "Emergency Relief",
  "Medical Aid",
  "Educational Kit",
  "Clothing Drive",
  "Other",
];

export const emptyItem: StockItem = {
  name: "",
  category: "Food",
  unit: "Piece",
  current_stock: 0,
  min_stock: 0,
  location: "",
  status: "Active",
  benefit_category_id: null,
  benefit_item_id: null,
};

export const emptyStockIn: StockIn = {
  item_id: "",
  qty: "",
  unit_cost: 0,
  source: "Purchase",
  vendor_donor_name: "",
  invoice_no: "",
  received_date: new Date().toISOString().slice(0, 10),
  remarks: "",
  donation_item_id: null,
};

export const emptyStockOut: StockOut = {
  item_id: "",
  beneficiary_id: "",
  benefit_category_id: null,
  benefit_item_id: null,
  qty: "",
  purpose: "Monthly Ration",
  issue_date: new Date().toISOString().slice(0, 10),
  issued_by: "",
  remarks: "",
  payment_mode: "",
};

export const fmtNumber = (value: unknown) =>
  Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

export const fmtDate = (value?: string | null) => {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const statusClass = (item: StockItem) => {
  const inactive = item.status === "Inactive" || item.status === "I";
  return inactive ? "bg-gray-100 text-gray-700" : "bg-success/20 text-success";
};

export const StatCard = ({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string | number;
  icon: string;
  tone: string;
}) => {
  const borderMap: Record<string, string> = {
    "bg-primary/20 text-primary": "border-blue-500",
    "bg-success/20 text-success": "border-green-500",
    "bg-danger/20 text-danger": "border-red-500",
    "bg-dark/10 text-dark": "border-gray-400",
    "bg-info/20 text-info": "border-cyan-500",
    "bg-warning/20 text-warning": "border-yellow-500",
  };
  const bgMap: Record<string, string> = {
    "bg-primary/20 text-primary": "bg-blue-100 dark:bg-blue-900/50",
    "bg-success/20 text-success": "bg-green-100 dark:bg-green-900/50",
    "bg-danger/20 text-danger": "bg-red-100 dark:bg-red-900/50",
    "bg-dark/10 text-dark": "bg-gray-100 dark:bg-gray-700/50",
    "bg-info/20 text-info": "bg-cyan-100 dark:bg-cyan-900/50",
    "bg-warning/20 text-warning": "bg-yellow-100 dark:bg-yellow-900/50",
  };
  return (
    <div
      className={`card border-b-4 ${borderMap[tone] || "border-gray-400"} h-full relative`}
    >
      <div className="p-5 h-full">
        <div className="absolute top-4 end-4 h-12 w-12 rounded-2xl inline-flex items-center mt-[-10px] justify-center ${bgMap[tone] || tone}">
          <i className={`${icon} text-xl ${tone.split(" ")[1] || ""}`} />
        </div>
        <div className="pr-16">
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
            {label}
          </p>
          <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
            {value}
          </h3>
        </div>
      </div>
    </div>
  );
};

export const MovementTable = ({
  headings,
  rows,
  onHeaderClick,
  sortIndex,
  sortDirection,
  columnClassNames,
}: {
  headings: string[];
  rows: (React.ReactNode)[][];
  onHeaderClick?: (index: number) => void;
  sortIndex?: number | null;
  sortDirection?: "asc" | "desc" | null;
  columnClassNames?: string[];
}) => (
  <div className="overflow-x-auto">
    <table className="table-fixed w-full divide-y divide-slate-200 dark:divide-slate-700">
      <thead className="bg-slate-50 dark:bg-slate-900">
        <tr>
          {headings.map((heading, index) => {
            const isSortable = !!onHeaderClick;
            const isActive = sortIndex === index;
            return (
              <th
                key={heading}
                onClick={() => isSortable && onHeaderClick(index)}
                className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400 ${
                  isSortable ? "cursor-pointer select-none" : ""
                } ${columnClassNames?.[index] ?? ""}`}
              >
                <div className="flex items-center gap-1">
                  {heading}
                  {isSortable &&
                    (isActive ? (
                      sortDirection === "asc" ? (
                        <i className="mgc_arrow_up_line text-xs text-primary" />
                      ) : (
                        <i className="mgc_arrow_down_line text-xs text-primary" />
                      )
                    ) : (
                      <i className="mgc_unfold_more_line text-xs text-slate-400 opacity-60" />
                    ))}
                </div>
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
        {rows.length ? (
          rows.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              className="hover:bg-slate-50 dark:hover:bg-slate-900"
            >
              {row.map((cell, cellIndex) => (
                <td
                  key={`${rowIndex}-${cellIndex}`}
                  className={`px-4 py-4 text-sm text-slate-700 dark:text-slate-300 break-words ${columnClassNames?.[cellIndex] ?? ""}`}
                >
                  <div>
                    {cell || "-"}
                  </div>
                </td>
              ))}
            </tr>
          ))
        ) : (
          <tr>
            <td
              colSpan={headings.length}
              className="py-12 text-center text-slate-400"
            >
              <i className="mgc_inbox_line text-4xl block mb-2 opacity-50" />
              No records found
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
);

export const FormModal = ({
  title,
  children,
  onClose,
  onSubmit,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  onSubmit: (event: FormEvent) => void;
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
    <div className="w-full max-w-3xl rounded bg-white dark:bg-slate-900 shadow-xl">
      <form onSubmit={onSubmit}>
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 p-5">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {title}
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400">
            <i className="mgc_close_line text-2xl" />
          </button>
        </div>
        <div className="p-5 max-h-[70vh] overflow-y-auto">{children}</div>
        <div className="flex justify-start gap-3 border-t border-slate-200 dark:border-slate-700 p-5">
          <button type="button" onClick={onClose} className="btn bg-dark/20">
            Cancel
          </button>
          <button type="submit" className="btn bg-primary text-white">
            Save
          </button>
        </div>
      </form>
    </div>
  </div>
);

export const Input = ({
  label,
  value,
  onChange,
  type = "text",
  required,
  placeholder,
  error,
  disabled,
  step,
}: {
  label: ReactNode;
  value: string | number;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  step?: string;
}) => (
  <label className="block">
    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
      {label}
    </span>
    <input
      type={type}
      value={value}
      required={required}
      placeholder={placeholder}
      min={type === "number" ? "0" : undefined}
      step={step ?? (type === "number" ? "0.01" : undefined)}
      inputMode={type === "number" ? "numeric" : undefined}
      onWheel={type === "number" ? (e) => (e.target as HTMLInputElement).blur() : undefined}
      onChange={(event) => {
        const rawValue = event.target.value;
        if (type === "number" && step === "1") {
          onChange(rawValue.replace(/[^0-9]/g, ""));
          return;
        }
        onChange(rawValue);
      }}
      disabled={disabled}
      className={`form-input w-full text-sm [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${disabled ? "bg-slate-100 dark:bg-slate-800 text-slate-500 cursor-not-allowed border-slate-200" : ""} ${error ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
    />
    {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
  </label>
);

export const Select = ({
  label,
  value,
  options,
  onChange,
  error,
  disabled,
}: {
  label: ReactNode;
  value: string;
  options: string[] | { value: string; label: string }[];
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}) => (
  <label className="block">
    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
      {label}
    </span>
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      className={`form-select w-full text-sm ${disabled ? "bg-slate-100 dark:bg-slate-800 text-slate-500 cursor-not-allowed border-slate-200" : ""} ${error ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
    >
      {(options as any[]).map((option) => {
        const val = typeof option === "string" ? option : option.value;
        const lbl =
          typeof option === "string"
            ? option === "A"
              ? "Active"
              : option === "I"
                ? "Inactive"
                : option
            : option.label;
        return (
          <option key={val} value={val}>
            {lbl}
          </option>
        );
      })}
    </select>
    {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
  </label>
);

export const StockItemSelect = ({
  items,
  value,
  onChange,
  error,
  disabled,
}: {
  items: StockItem[];
  value: string | number;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}) => (
  <label className="block">
    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
      Item <span className="text-red-500">*</span>
    </span>
    <select
      value={value}
      required
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      className={`form-select w-full text-sm ${disabled ? "bg-slate-100 dark:bg-slate-800 text-slate-500 cursor-not-allowed border-slate-200" : ""} ${error ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
    >
      <option value="">Select item</option>
      {items.map((item) => (
        <option key={item.id} value={item.id}>
          {item.code} - {item.name} ({fmtNumber(item.current_stock)} {item.unit}
          )
        </option>
      ))}
    </select>
    {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
  </label>
);
