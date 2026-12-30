import { z } from "zod";
import type { ValidationResult } from "@/interface/assetInterface";

const requiredString = (message: string) =>
  z.string().trim().min(1, message);

const nameField = (label: string) =>
  z
    .string()
    .min(1, `${label} is required`)
    .refine((v) => v.trim().length > 0, `${label} cannot be only spaces`)
    .refine((v) => /[a-zA-Z]/.test(v), `${label} must contain at least one letter`);

const optionalText = (label: string) =>
  z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z
      .string()
      .refine((v) => !v || v.trim().length > 0, `${label} cannot be only spaces`)
      .refine((v) => !v || /[a-zA-Z0-9]/.test(v), `${label} must contain at least one letter or digit`)
      .optional(),
  );

const mapZodErrors = (error: z.ZodError): ValidationResult => {
  const errors: Record<string, string> = {};
  error.issues.forEach((issue) => {
    const pathStr = issue.path.join(".");
    if (!errors[pathStr]) {
      errors[pathStr] = issue.message;
    }
  });
  return { isValid: false, errors };
};

const parseValidation = <T>(schema: z.ZodType<T>, data: unknown) => {
  const result = schema.safeParse(data);
  if (result.success) {
    return { isValid: true, errors: {} };
  }
  return mapZodErrors(result.error);
};

export const getFirstValidationMessage = (
  errors: Record<string, string>,
  fallback = "Please fill all required fields",
) => Object.values(errors)[0] || fallback;

// 1. Asset Category Schema
export const assetCategorySchema = z.object({
  name: nameField("Category name").pipe(z.string().max(100, "Max 100 characters")),
  description: optionalText("Description"),
  status: z.string().optional(),
});

// 2. Asset Item Schema (mirrors StockItem)
export const assetItemSchema = z.object({
  name: nameField("Asset name").pipe(z.string().max(150, "Max 150 characters")),
  category_id: z.union([z.string(), z.number()]).refine(
    (value) => value !== "" && value !== 0 && value !== null && value !== undefined,
    { message: "Category is required" },
  ),
  unit: requiredString("Unit is required"),
  location: optionalText("Location"),
  condition: z.enum(["Good", "Fair", "Poor", "Damaged", "Under Repair"]).optional().default("Good"),
  status: z.enum(["Active", "Inactive"]).optional().default("Active"),
});

export const validateAssetItemForm = (formData: any): ValidationResult => {
  return parseValidation(assetItemSchema, {
    name: formData.name || "",
    category_id: formData.category_id || "",
    unit: formData.unit || "",
    location: formData.location || null,
    condition: formData.condition || "Good",
    status: formData.status || "Active",
  });
};

// 3. Asset In (Incoming Log) Schema
export const assetInSchema = z.object({
  item_id: requiredString("Asset item is required"),
  qty: z
    .number({ message: "Quantity must be a positive number" })
    .positive("Quantity must be a positive number"),
  unit_cost: z
    .number({ message: "Unit cost/value must be a non-negative number" })
    .min(0, "Unit cost/value must be non-negative")
    .optional(),
  source: z.enum(["Purchase", "Self_Entry"]).optional().default("Self_Entry"),
  vendor_donor_name: z.string().optional().nullable(),
  invoice_no: z.string().optional().nullable(),
  received_date: requiredString("Received date is required"),
  remarks: optionalText("Remarks"),
});

export const validateAssetInForm = (formData: any): ValidationResult => {
  const qtyVal =
    formData.qty === "" || formData.qty === undefined || formData.qty === null
      ? undefined
      : Number(formData.qty);
  const unitCostVal =
    formData.unit_cost === "" || formData.unit_cost === undefined || formData.unit_cost === null
      ? undefined
      : Number(formData.unit_cost);

  return parseValidation(assetInSchema, {
    item_id: String(formData.item_id || ""),
    qty: qtyVal,
    unit_cost: unitCostVal,
    source: formData.source || "Self_Entry",
    vendor_donor_name: formData.vendor_donor_name || null,
    invoice_no: formData.invoice_no || null,
    received_date: formData.received_date || "",
    remarks: formData.remarks || null,
  });
};
