import { z } from "zod";
import type { Donation } from "@/interface/donationInterface";

export type DonationFormState = Donation;

const optionalMobile = z
  .string()
  .refine((v) => !v || /^\d+$/.test(v), "Must contain only digits")
  .refine((v) => !v || v.length === 10, "Must be exactly 10 digits")
  .optional();

const panSchema = z
  .string()
  .refine(
    (v) => !v || /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v),
    "Invalid PAN (e.g. AAACT2319H)",
  )
  .optional();

const gstSchema = z
  .string()
  .refine(
    (v) => !v || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v),
    "Invalid GST format",
  )
  .optional();

const donationSummarySchema = z.object({
  donation_date: z.string().min(1, "Donation Date is required"),
  donation_category: z.string().min(1, "Donation Category is required"),
  amount: z.preprocess((val) => {
    if (val === null || val === undefined || val === "") return undefined;
    return Number(val);
  }, z.number().positive("Amount must be greater than 0").optional()),
  financial_year: z
    .string()
    .refine((v) => !v || /^\d{4}-\d{2,4}$/.test(v), "Format: 2024-25")
    .optional(),
  pan_number: panSchema,
  gst_number: gstSchema,
});

const selectTabSchema = (tab: number) => {
  if (tab === 0) return donationSummarySchema;
  return z.object({});
};

const formatErrors = (error: z.ZodError<unknown>): Record<string, string> => {
  return error.issues.reduce(
    (errorMap, issue) => {
      if (issue.path.length) {
        const fieldKey = issue.path.map(String).join(".");
        errorMap[fieldKey] = issue.message;
      }
      return errorMap;
    },
    {} as Record<string, string>,
  );
};

export const validateDonationFormTab = (
  formData: DonationFormState,
  activeTab: number,
): { isValid: boolean; errors: Record<string, string> } => {
  const schema = selectTabSchema(activeTab);
  const result = schema.safeParse(formData);
  if (result.success) return { isValid: true, errors: {} };
  return { isValid: false, errors: formatErrors(result.error) };
};

export const validateDonationForm = (formData: DonationFormState) => {
  const mainSchema = z.object({
    donor_name: z.string().trim().min(1, "Donor Name is required"),
    donation_date: z.string().trim().min(1, "Donation Date is required"),
    donation_category: z
      .string()
      .trim()
      .min(1, "Donation Category is required"),
  });
  const result = mainSchema.safeParse(formData);
  if (result.success) return { isValid: true, errors: {} };
  return { isValid: false, errors: formatErrors(result.error) };
};

export const validateTab = (
  activeTab: number,
  donorId: number | string | null,
  formData: Donation,
): Record<string, string> => {
  const errs: Record<string, string> = {};
  if (activeTab === 0) {
    if (!donorId) {
      errs.donor_name = "Donor is required.";
    }

    // After clicking "+ Save", clearDonationTabFields resets donation_category to ""
    // so fall back to the saved rows to determine the category
    const savedCategory =
      formData.donation_category ||
      (formData.donations || [])[0]?.donation_category ||
      "";

    const hasInKindItems = (formData.donation_items || []).length > 0;
    const category = String(savedCategory).toLowerCase();
    const isInKind = category.includes("kind") || hasInKindItems;
    const hasMonetaryRows = (formData.donations || []).length > 0;
    const isMonetary = hasMonetaryRows || (Boolean(formData.donation_category) && !isInKind);

    // Only require donation_date / donation_category if nothing has been saved yet
    const hasSavedData = hasMonetaryRows || (formData.donation_items || []).length > 0;
    if (!hasSavedData) {
      if (!formData.donation_date) {
        errs.donation_date = "Donation Date is required.";
      } else {
        const today = new Date().toISOString().slice(0, 10);
        if (formData.donation_date > today) {
          errs.donation_date = "Donation Date cannot be in the future.";
        }
      }
      if (!formData.donation_category) {
        errs.donation_category = "Donation Category is required.";
      }
    }

    if (isInKind) {
      if (!(formData.donation_items || []).length) {
        errs.donation_items = "Please add at least one in-kind item before saving.";
      }
    } else if (!hasMonetaryRows) {
      if (!formData.payment_status) {
        errs.payment_status = "Payment Status is required.";
      }
      if (!formData.payment_mode) {
        errs.payment_mode = "Payment Method is required for monetary donations.";
      }
      if (!formData.amount || Number(formData.amount) <= 0) {
        errs.amount = "Amount must be greater than 0 for monetary donations.";
      }
      const hasOnlyDonorErr = Object.keys(errs).length === 1 && errs.donor_name;
      if (Object.keys(errs).length === 0 || hasOnlyDonorErr) {
        errs.donations = "Please click on Save to add the donation to the list before saving.";
      }
    }

    if (
      Boolean(formData.is_project_specific) &&
      !formData.restricted_project_id
    ) {
      errs.restricted_project_id = "Please select a project.";
    }
  }
  return errs;
};
