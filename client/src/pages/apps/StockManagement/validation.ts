import { z } from "zod";

const requiredString = (message: string) => z.string().trim().min(1, message);

export type ValidationResult = {
  isValid: boolean;
  errors: Record<string, string>;
};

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

// 1. Stock Item Schema
export const stockItemSchema = z.object({
  name: requiredString("Item name is required"),
  unit: requiredString("Unit is required"),
  current_stock: z
    .union([
      z.number().min(0, "Opening stock must be a non-negative number"),
      z.null(),
      z.undefined(),
    ])
    .optional(),
});

export const validateStockItemForm = (formData: any): ValidationResult => {
  const currentStockVal =
    formData.current_stock === "" ||
    formData.current_stock === null ||
    formData.current_stock === undefined
      ? undefined
      : Number(formData.current_stock);

  return parseValidation(stockItemSchema, {
    name: formData.name || "",
    unit: formData.unit || "",
    current_stock: currentStockVal,
  });
};

// 2. Stock In Schema
export const stockInLineSchema = z.object({
  item_id: requiredString("Stock item is required"),
  qty: z
    .number({ message: "Quantity must be a positive number" })
    .positive("Quantity must be a positive number"),
  unit_cost: z
    .number({ message: "Unit cost must be a non-negative number" })
    .min(0, "Unit cost must be non-negative")
    .optional(),
  linked_donation_id: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional(),
});

export const stockInBatchSchema = z.object({
  source: requiredString("Source is required"),
  received_date: requiredString("Received date is required"),
  vendor_donor_name: requiredString("Vendor/Donor name is required"),
  lines: z
    .array(stockInLineSchema)
    .min(1, "At least one line item is required"),
});

export const validateStockInBatchForm = (
  formData: any,
  donationFunds?: {
    donation_id: number;
    balance: number;
    receipt_no: string;
  }[],
): ValidationResult => {
  const parsedLines = (formData.lines || []).map((line: any) => {
    const qtyVal =
      line.qty === "" || line.qty === undefined || line.qty === null
        ? undefined
        : Number(line.qty);
    const unitCostVal =
      line.unit_cost === "" ||
      line.unit_cost === undefined ||
      line.unit_cost === null
        ? undefined
        : Number(line.unit_cost);
    return {
      item_id: String(line.item_id || ""),
      qty: qtyVal,
      unit_cost: unitCostVal,
      linked_donation_id: line.linked_donation_id || undefined,
    };
  });

  const dynamicSchema = stockInBatchSchema.superRefine((data, ctx) => {
    if (donationFunds && Array.isArray(donationFunds)) {
      const costsByFund: Record<number, number> = {};
      data.lines.forEach((line) => {
        if (line.linked_donation_id) {
          const fundId = Number(line.linked_donation_id);
          const lineCost = Number(line.qty || 0) * Number(line.unit_cost || 0);
          costsByFund[fundId] = (costsByFund[fundId] || 0) + lineCost;
        }
      });

      for (const [fundIdStr, totalCost] of Object.entries(costsByFund)) {
        const fundId = Number(fundIdStr);
        const fund = donationFunds.find(
          (f) => Number(f.donation_id) === fundId,
        );
        if (fund) {
          if (totalCost > fund.balance) {
            data.lines.forEach((line, index) => {
              if (Number(line.linked_donation_id) === fundId) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["lines", index, "qty"],
                  message: `Exceeds available fund balance of ₹${fund.balance} for ${fund.receipt_no}`,
                });
              }
            });
          }
        }
      }
    }
  });

  return parseValidation(dynamicSchema, {
    source: formData.source || "",
    received_date: formData.received_date || "",
    vendor_donor_name: formData.vendor_donor_name || "",
    lines: parsedLines,
  });
};

// 3. Stock Out Schema
export const stockOutSchema = z
  .object({
    item_id: requiredString("Stock item is required"),
    qty: z
      .number({ message: "Quantity/Amount must be a positive number" })
      .positive("Quantity/Amount must be a positive number"),
    issue_date: requiredString("Issue date is required"),
    issued_by: z.string().trim().optional(),
    available_stock: z.number().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.available_stock !== undefined && data.qty > data.available_stock) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["qty"],
        message: `Quantity exceeds available stock (${data.available_stock} available)`,
      });
    }
  });

export const validateStockOutForm = (
  formData: any,
  availableStock?: number,
): ValidationResult => {
  const qtyVal =
    formData.qty === "" || formData.qty === undefined || formData.qty === null
      ? undefined
      : Number(formData.qty);

  return parseValidation(stockOutSchema, {
    item_id: String(formData.item_id || ""),
    qty: qtyVal,
    issue_date: formData.issue_date || "",
    issued_by: formData.issued_by
      ? String(formData.issued_by).trim()
      : undefined,
    available_stock: availableStock,
  });
};

// 4. Fund Transaction Schema
export const fundTransactionSchema = z.object({
  txn_date: requiredString("Date is required"),
  description: requiredString("Description is required"),
  fund_source: requiredString("Fund Source / Head is required"),
  txn_type: z.enum(["Grant", "Donation", "Income", "Expense"]),
  amount: z
    .number({ message: "Amount must be a positive number" })
    .positive("Amount must be a positive number"),
  reference_no: z.string().nullable().optional(),
});

export const validateFundTransactionForm = (
  formData: any,
): ValidationResult => {
  const amountVal =
    formData.amount === "" ||
    formData.amount === undefined ||
    formData.amount === null
      ? undefined
      : Number(formData.amount);

  return parseValidation(fundTransactionSchema, {
    txn_date: formData.txn_date || "",
    description: formData.description || "",
    fund_source: formData.fund_source || "",
    txn_type: formData.txn_type || "",
    amount: amountVal,
    reference_no: formData.reference_no || null,
  });
};
