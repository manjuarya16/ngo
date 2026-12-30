import { z } from "zod";

// ─── Reusable primitives ──────────────────────────────────────────────────────

const optionalStr = (field: string) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : String(v)),
    z.string().optional(),
  );

const startsWithLetter = (field: string, optional = false) => {
  const base = z
    .string()
    .refine((v) => /^[a-zA-Z]/.test(v), `${field} must start with a letter`);
  if (optional)
    return z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : String(v)),
      base.optional(),
    );
  return base;
};

const nameField = (field: string, optional = false) => {
  const base = z
    .string()
    .refine((v) => v.trim().length > 0, `${field} cannot be only spaces`)
    .refine((v) => /^[a-zA-Z]/.test(v), `${field} must start with a letter`)
    .refine(
      (v) => /^[a-zA-Z][a-zA-Z0-9\s.,'&()\-/]*$/.test(v),
      `${field} must start with a letter`,
    );
  if (optional)
    return z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : String(v)),
      base.optional(),
    );
  return base;
};

// ─── Record New Donation fields ───────────────────────────────────────────────

export const donationRowSchema = z.object({
  purpose: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : String(v)),
    z
      .string()
      .refine((v) => /^[a-zA-Z]/.test(v), "Purpose must start with a letter")
      .refine(
        (v) => /^[a-zA-Z][a-zA-Z0-9\s.,'&()\-/]*$/.test(v),
        "Purpose must start with a letter and cannot begin with a space, number, or special character",
      )
      .optional(),
  ),

  financial_year: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : String(v)),
    z
      .string()
      .refine(
        (v) => /^[a-zA-Z0-9]/.test(v),
        "Financial Year must start with a letter or digit",
      )
      .refine(
        (v) => /^[a-zA-Z0-9][a-zA-Z0-9\-]*$/.test(v),
        "Financial Year must start with a letter or digit (e.g. 2024-25)",
      )
      .optional(),
  ),

  tax_exemption_ref: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : String(v)),
    z
      .string()
      .refine(
        (v) => /^[a-zA-Z]/.test(v),
        "Tax Exemption Ref must start with a letter",
      )
      .optional(),
  ),

  notes: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : String(v)),
    z
      .string()
      .refine((v) => v.trim().length > 0, "Notes cannot be only spaces")
      .refine(
        (v) => /[a-zA-Z0-9]/.test(v),
        "Notes must contain at least one letter or digit",
      )
      .optional(),
  ),
});

// ─── Payment mode sub-schemas ─────────────────────────────────────────────────

const accountHolderName = z
  .string()
  .min(1, "Account Holder Name is required")
  .refine((v) => v.trim().length > 0, "Account Holder Name cannot be only spaces")
  .refine(
    (v) => /^[a-zA-Z]/.test(v),
    "Account Holder Name must start with a letter",
  )
  .refine(
    (v) => /^[a-zA-Z\s]+$/.test(v),
    "Account Holder Name must contain only letters and spaces",
  );

const bankName = z
  .string()
  .min(1, "Bank Name is required")
  .refine((v) => v.trim().length > 0, "Bank Name cannot be only spaces")
  .refine((v) => /^[a-zA-Z]/.test(v), "Bank Name must start with a letter")
  .refine(
    (v) => /^[a-zA-Z\s]+$/.test(v),
    "Bank Name must contain only letters and spaces",
  );

const accountNumber = z
  .string()
  .min(1, "Account Number is required")
  .regex(/^\d{9,18}$/, "Account Number must be 9–18 digits");

const ifscCode = z
  .string()
  .min(1, "IFSC Code is required")
  .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/i, "IFSC Code must be in format ABCD0123456 (e.g. SBIN0001234)");

const transactionRef = z
  .string()
  .min(1, "Transaction ID is required")
  .refine(
    (v) => /^[a-zA-Z0-9]/.test(v),
    "Transaction ID must start with a letter or digit",
  );

const paymentDate = z.string().min(1, "Payment Date is required");

const branchName = z
  .string()
  .min(1, "Branch Name is required")
  .refine((v) => v.trim().length > 0, "Branch Name cannot be only spaces")
  .refine((v) => /^[a-zA-Z]/.test(v), "Branch Name must start with a letter")
  .refine(
    (v) => /^[a-zA-Z][a-zA-Z0-9\s.'\-]*$/.test(v),
    "Branch Name must start with a letter",
  );

const chequeNumber = z
  .string()
  .min(1, "Cheque Number is required")
  .regex(/^\d{6}$/, "Cheque Number must be exactly 6 digits");

const upiId = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : String(v)),
  z
    .string()
    .refine(
      (v) => /^[a-zA-Z0-9]/.test(v),
      "UPI ID must start with a letter or digit",
    )
    .refine((v) => v.includes("@"), "UPI ID must contain @")
    .optional(),
);

const gatewayName = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : String(v)),
  z
    .string()
    .refine(
      (v) => /^[a-zA-Z]/.test(v),
      "Gateway Name must start with a letter",
    )
    .optional(),
);

export const chequePaymentSchema = z.object({
  bank_name: bankName,
  account_holder_name: accountHolderName,
  account_number: accountNumber,
  cheque_number: chequeNumber,
  cheque_date: z.string().min(1, "Cheque Date is required"),
  branch_name: branchName,
  payment_date: paymentDate,
});

export const upiPaymentSchema = z.object({
  upi_id: upiId,
  account_holder_name: accountHolderName,
  transaction_ref: transactionRef,
  payment_date: paymentDate,
});

export const bankTransferPaymentSchema = z.object({
  bank_name: bankName,
  account_number: accountNumber,
  account_holder_name: accountHolderName,
  ifsc_code: ifscCode,
  transaction_ref: transactionRef,
  payment_date: paymentDate,
});

export const onlinePaymentSchema = z.object({
  gateway_name: gatewayName,
  transaction_ref: transactionRef,
  payment_date: paymentDate,
});

// ─── Helper: validate a payment mode object and return flat error map ─────────

type ZodSchema = z.ZodTypeAny;

export const validatePaymentFields = (
  mode: string,
  data: Record<string, any>,
): Record<string, string> => {
  const pm = mode.toLowerCase();
  let schema: ZodSchema | null = null;

  if (pm.includes("cheque")) schema = chequePaymentSchema;
  else if (pm.includes("upi")) schema = upiPaymentSchema;
  else if (pm.includes("neft") || pm.includes("rtgs") || pm.includes("bank"))
    schema = bankTransferPaymentSchema;
  else if (pm.includes("online")) schema = onlinePaymentSchema;

  if (!schema) return {};

  const result = schema.safeParse(data);
  if (result.success) return {};

  const errors: Record<string, string> = {};
  result.error.issues.forEach((issue) => {
    const key = String(issue.path[issue.path.length - 1] ?? "");
    if (key && !errors[key]) errors[key] = issue.message;
  });
  return errors;
};

// ─── Helper: validate donation row fields and return flat error map ───────────

export const validateDonationRow = (
  data: Record<string, any>,
): Record<string, string> => {
  const result = donationRowSchema.safeParse(data);
  if (result.success) return {};

  const errors: Record<string, string> = {};
  result.error.issues.forEach((issue) => {
    const key = String(issue.path[issue.path.length - 1] ?? "");
    if (key && !errors[key]) errors[key] = issue.message;
  });
  return errors;
};
