import { z } from "zod";

const nameOnly = (field: string) =>
  z
    .string()
    .min(1, `${field} is required`)
    .max(100, `${field} must not exceed 100 characters`)
    .refine((v) => v.trim().length > 0, `${field} cannot be only spaces`)
    .regex(/^[a-zA-Z][a-zA-Z\s.'`-]*$/, `${field} must start with a letter and contain letters only`);

const lettersOnly = (field: string) =>
  z
    .string()
    .min(1, `${field} is required`)
    .max(100, `${field} must not exceed 100 characters`)
    .refine((v) => v.trim().length > 0, `${field} cannot be only spaces`)
    .regex(/^[a-zA-Z][a-zA-Z\s'-]*$/, `${field} must contain letters only, no numbers or special characters`);

const optionalLettersOnly = (field: string) =>
  z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z
      .string()
      .max(100, `${field} must not exceed 100 characters`)
      .refine((v) => !v || v.trim().length > 0, `${field} cannot be only spaces`)
      .refine((v) => !v || /^[a-zA-Z][a-zA-Z\s.'`-]*$/.test(v), `${field} must contain letters only`)
      .optional(),
  );

const mobileSchema = z
  .string()
  .min(1, "Mobile is required")
  .regex(/^\d+$/, "Mobile must contain only digits")
  .length(10, "Mobile must be exactly 10 digits")
  .refine((v) => !/^(\d)\1{9}$/.test(v), "Enter a valid mobile number")
  .refine((v) => /^[6-9]\d{9}$/.test(v), "Mobile number must start with 6, 7, 8 or 9");

const optionalMobile = z.preprocess(
  (v) => (v === "" || v === null ? undefined : v),
  z
    .string()
    .refine((v) => !v || /^\d+$/.test(v), "Alternate Mobile must contain only digits")
    .refine((v) => !v || v.length === 10, "Alternate Mobile must be exactly 10 digits")
    .optional(),
);

const panSchema = z.preprocess(
  (v) => (v === "" || v === null ? undefined : v),
  z
    .string()
    .refine((v) => !v || /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v), "Invalid PAN format (e.g. AAACT2319H)")
    .optional(),
);

const gstSchema = z.preprocess(
  (v) => (v === "" || v === null ? undefined : v),
  z
    .string()
    .refine((v) => !v || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v), "Invalid GST format")
    .optional(),
);

const addressSchema = (field: string) =>
  z
    .string()
    .min(1, `${field} is required`)
    .refine((v) => v.trim().length > 0, `${field} cannot be only spaces`)
    .refine((v) => /[a-zA-Z]/.test(v), `${field} must contain at least one letter`);

const pincodeSchema = z.preprocess(
  (v) => (v === "" || v === null ? undefined : v),
  z
    .string()
    .refine((v) => !v || /^\d{6}$/.test(v), "Pincode must be 6 digits")
    .optional(),
);

const ifscSchema = z.preprocess(
  (v) => (v === "" || v === null ? undefined : v),
  z
    .string()
    .refine((v) => !v || /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v), "Invalid IFSC code (e.g. SBIN0001234)")
    .optional(),
);

/* Nested schemas */
const donorProfileSchema = z.object({
  donor_id: z.string().min(1, "Donor ID is required"),
  donor_type: z.string().min(1, "Donor Type is required"),
  donor_category: z.string().optional(),
  alias_name: optionalLettersOnly("Alias Name"),
  communication_preference: z.string().optional(),
  relationship_manager: z.string().optional(),
  donor_since: z.string().optional(),
  status: z.string().optional(),
  tags: z.string().optional(),
  internal_notes: z.string().optional(),
});

const contactKycSchema = z.object({
  email: z.string().min(1, "Email is required").email("Invalid email format"),
  mobile: mobileSchema,
  alternate_mobile: optionalMobile,
  website: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.string().refine((v) => !v || /^[^\s]+$/.test(v), "Enter a valid website URL (no spaces)").optional(),
  ),
  address: addressSchema("Address"),
  city: lettersOnly("City"),
  state: z
    .string()
    .min(1, "State is required")
    .max(100, "State must not exceed 100 characters")
    .refine((v) => v.trim().length > 0, "State cannot be only spaces"),
  country: lettersOnly("Country"),
  pincode: pincodeSchema,
  pan_number: panSchema,
  gst_number: gstSchema,
  tan_number: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.string().refine((v) => !v || /^[A-Z]{4}[0-9]{5}[A-Z]$/.test(v), "Invalid TAN format").optional(),
  ),
  cin_number: z.string().optional(),
  kyc_status: z.string().optional(),
  fcra_registration_no: z.string().optional(),
});

const bankDetailsSchema = z.object({
  bank_name: z.string().optional(),
  branch_name: z.string().optional(),
  account_holder_name: z.string().optional(),
  account_number: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.string().refine((v) => !v || /^\d{9,18}$/.test(v), "Account number must be 9-18 digits").optional(),
  ),
  ifsc_code: ifscSchema,
  account_type: z.string().optional(),
  upi_id: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.string().refine((v) => !v || /^[\w.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(v), "Invalid UPI ID format").optional(),
  ),
  primary_account: z.boolean().optional(),
  bank_accounts: z.array(z.any()).optional(),
});

const bankAccountSchema = z.object({
  bank_name: z
    .string()
    .min(1, "Bank Name is required")
    .refine((v) => v.trim().length > 0, "Bank Name cannot be only spaces"),
  branch: z
    .string()
    .min(1, "Branch Name is required")
    .refine((v) => v.trim().length > 0, "Branch Name cannot be only spaces"),
  account_holder_name: z
    .string()
    .min(1, "Account Holder Name is required")
    .refine((v) => v.trim().length > 0, "Account Holder Name cannot be only spaces"),
  account_number: z
    .string()
    .min(1, "Account Number is required")
    .regex(/^\d{9,18}$/, "Account Number must be 9–18 digits with no letters or special characters"),
  ifsc_code: z
    .string()
    .min(1, "IFSC Code is required")
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC code (e.g. SBIN0001234)"),
  account_type: z.string().min(1, "Account Type is required"),
  upi_id: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.string().refine((v) => !v || /^[\w.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(v), "Invalid UPI ID format").optional(),
  ),
  primary: z.boolean().optional(),
});

/* ── Bank account draft (used when adding/editing a single bank account) ── */
export const bankAccountDraftSchema = z.object({
  bank_name: z
    .string()
    .min(1, "Bank Name is required")
    .refine((v) => v.trim().length > 0, "Bank Name cannot be only spaces")
    .regex(/^[a-zA-Z][a-zA-Z\s&'-]*$/, "Bank Name must contain letters only, no numbers"),
  branch: z
    .string()
    .min(1, "Branch Name is required")
    .refine((v) => v.trim().length > 0, "Branch Name cannot be only spaces")
    .regex(/^[a-zA-Z][a-zA-Z\s&'-]*$/, "Branch Name must contain letters only, no numbers"),
  account_holder_name: z
    .string()
    .min(1, "Account Holder Name is required")
    .refine((v) => v.trim().length > 0, "Account Holder Name cannot be only spaces")
    .regex(/^[a-zA-Z][a-zA-Z\s.'`-]*$/, "Account Holder Name must contain letters only, no numbers"),
  account_number: z
    .string()
    .min(1, "Account Number is required")
    .regex(/^\d{9,18}$/, "Account Number must be 9–18 digits with no letters or special characters"),
  ifsc_code: z
    .string()
    .min(1, "IFSC Code is required")
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC code (e.g. SBIN0001234)"),
  account_type: z.string().min(1, "Account Type is required"),
});

export const validateBankAccountDraft = (
  draft: Record<string, any>,
): { valid: boolean; errors: Record<string, string> } => {
  const result = bankAccountDraftSchema.safeParse(draft);
  if (result.success) return { valid: true, errors: {} };
  const errors: Record<string, string> = {};
  result.error.issues.forEach((issue) => {
    const key = String(issue.path[issue.path.length - 1] ?? "");
    if (key && !errors[key]) errors[key] = issue.message;
  });
  return { valid: false, errors };
};

/* ── Document draft (used when uploading a document) ── */
export const documentDraftSchema = z.object({
  file_name: z.string().min(1, "Please upload a file."),
  document_type: z.string().min(1, "Document Type is required."),
  remarks: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z
      .string()
      .refine((v) => !v || v.trim().length > 0, "Remarks cannot be only spaces")
      .refine((v) => !v || /[a-zA-Z0-9]/.test(v), "Remarks must contain at least one letter or digit")
      .optional(),
  ),
});

export const validateDocumentDraft = (
  draft: Record<string, any>,
): { valid: boolean; errors: Record<string, string> } => {
  const result = documentDraftSchema.safeParse(draft);
  if (result.success) return { valid: true, errors: {} };
  const errors: Record<string, string> = {};
  result.error.issues.forEach((issue) => {
    const key = String(issue.path[issue.path.length - 1] ?? "");
    if (key && !errors[key]) errors[key] = issue.message;
  });
  return { valid: false, errors };
};

const documentSchema = z.object({
  document_type: z.string(),
  file_name: z.string(),
  file_url: z.string(),
  remarks: z.string().optional(),
  upload_date: z.string().optional(),
});

const csrDetailsSchema = z.object({
  csr_registration_number: z.string().optional(),
  csr_committee_contact: z.string().optional(),
  csr_committee_email: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.string().refine((v) => !v || z.string().email().safeParse(v).success, "Invalid email format").optional(),
  ),
  annual_csr_obligation: z.string().optional(),
  financial_year: z.string().optional(),
  csr_budget_allocation: z.string().optional(),
  schedule_vii_category: z.string().optional(),
  last_csr_report_received_date: z.string().optional(),
  next_csr_report_due_date: z.string().optional(),
  impact_assessment_required: z.string().optional(),
  csr_remarks: z.string().optional(),
});

const mouDetailsSchema = z.object({
  mou_reference_number: z.string().optional(),
  mou_signed: z.boolean().optional(),
  mou_date: z.string().optional(),
  mou_valid_till: z.string().optional(),
  reporting_frequency: z.string().optional(),
  next_report_due_date: z.string().optional(),
  mou_focus_areas: z.string().optional(),
  mou_file: z.string().optional(),
});

/* Main donor form schema */
export const donorFormSchema = z.object({
  donor_name: nameOnly("Donor Name"),
  organization: z.string().optional(),
  source_acquisition: z.string().min(1, "Source Acquisition is required"),
  industry_sector: z.preprocess((v) => (v === "" || v === null ? undefined : v), z.string().optional()),
  preferred_cause: z.string().min(1, "Preferred Cause is required"),
  donor_profile: donorProfileSchema,
  contact_kyc: contactKycSchema,
  bank_details: bankDetailsSchema.optional(),
  documents: z.array(documentSchema).optional(),
  csr_details: csrDetailsSchema.optional(),
  mou_details: mouDetailsSchema.optional(),
  donations: z.array(z.any()).optional(),
  pledges: z.array(z.any()).optional(),
  communications: z.array(z.any()).optional(),
}).refine(
  (data) => (data.donor_name || "").trim().toLowerCase() !== "anonymous donor",
  {
    message: "Cannot manually create or update a donor with the name 'Anonymous Donor'",
    path: ["donor_name"],
  }
);

/* Per-tab validation schemas */
export const tabSchemas = {
  0: z.object({
    donor_name: nameOnly("Donor Name"),
    source_acquisition: z.string().min(1, "Source Acquisition is required"),
    industry_sector: z.preprocess((v) => (v === "" || v === null ? undefined : v), z.string().optional()),
    preferred_cause: z.string().min(1, "Preferred Cause is required"),
    donor_profile: z.object({
      donor_id: z.string().min(1, "Donor ID is required"),
      donor_type: z.string().min(1, "Donor Type is required"),
    }),
  }).superRefine((data, ctx) => {
    const type = data.donor_profile?.donor_type?.toLowerCase() || "";
    if (["government", "csr", "governement"].includes(type)) {
      if (!data.industry_sector) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["industry_sector"],
          message: "Industry Sector is required",
        });
      }
    }
  }),
  1: z.object({
    contact_kyc: z.object({
      email: z.string().min(1, "Email is required").email("Invalid email format"),
      mobile: mobileSchema,
      alternate_mobile: optionalMobile,
      website: z.preprocess(
        (v) => (v === "" || v === null ? undefined : v),
        z.string().refine((v) => !v || /^[^\s]+$/.test(v), "Enter a valid website URL (no spaces)").optional(),
      ),
      address: addressSchema("Address"),
      city: lettersOnly("City"),
      state: z
        .string()
        .min(1, "State is required")
        .max(100, "State must not exceed 100 characters")
        .refine((v) => v.trim().length > 0, "State cannot be only spaces"),
      country: lettersOnly("Country"),
      pincode: pincodeSchema,
      pan_number: panSchema,
      gst_number: gstSchema,
      tan_number: z.preprocess(
        (v) => (v === "" || v === null ? undefined : v),
        z.string().refine((v) => !v || /^[A-Z]{4}[0-9]{5}[A-Z]$/.test(v), "Invalid TAN format").optional(),
      ),
      cin_number: z.preprocess(
        (v) => (v === "" || v === null ? undefined : v),
        z.string()
          .refine((v) => !v || /^[A-Z0-9]{21}$/.test(v), "Invalid CIN format")
          .optional(),
      ),
      kyc_status: z.preprocess(
        (v) => (v === "" || v === null ? undefined : v),
        z.enum(["Verified", "Pending", "Rejected"]).optional(),
      ),
      fcra_registration_no: z.preprocess(
        (v) => (v === "" || v === null ? undefined : v),
        z.string().refine((v) => !v || v.trim().length > 0, "FCRA Registration No cannot be only spaces").optional(),
      ),
    }),
  }),
  2: z.any(), 
  3: z.any(),
  4: z.object({
    csr_details: z.object({
      csr_registration_number: z.string().min(1, "CSR Registration Number is required"),
      csr_committee_contact: z.string().min(1, "CSR Committee Contact Person is required"),
      csr_committee_email: z.string().min(1, "Committee Contact Email is required").email("Invalid email format"),
      schedule_vii_category: z.string().min(1, "Schedule VII Focus Area is required"),
    }),
    mou_details: z.object({
      mou_reference_number: z.string().min(1, "MOU Reference Number is required"),
    }),
  }),
};

export type DonorFormData = z.infer<typeof donorFormSchema>;
