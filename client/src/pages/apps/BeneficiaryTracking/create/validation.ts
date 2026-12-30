import { z } from "zod";
import type { BeneficiaryTrackingFormState } from "@/interface/beneficiaryTrackingInterface";

const beneficiaryTrackingSchema = z.object({
  beneficiarySearch: z.string().trim().min(1, "Beneficiary is required"),
  stockEntryType: z.string().trim().min(1, "Stock entry type is required"),
  selectedCategory: z
    .number({ message: "Benefit type is required" })
    .int()
    .positive("Benefit type is required"),
  selectedItem: z
    .number({ message: "Item / Subtype is required" })
    .int()
    .positive("Item / Subtype is required"),
  quantity: z
    .number({ message: "Quantity must be a positive number" })
    .positive("Quantity must be a positive number"),
  unit: z.string().optional(),
  distributionDate: z.string().trim().min(1, "Distribution date is required"),
  remarks: z.string().optional(),
});

export const validateBeneficiaryTrackingForm = (
  formData: BeneficiaryTrackingFormState,
): { isValid: boolean; errors: Record<string, string> } => {
  const numVal = Number(formData.quantity);
  const quantityValue =
    formData.quantity === "" ||
    formData.quantity === undefined ||
    formData.quantity === null ||
    isNaN(numVal)
      ? undefined
      : numVal;

  const parsedData = {
    beneficiarySearch: (formData.beneficiarySearch || "").trim(),
    stockEntryType: (formData.stockEntryType || "").trim(),
    selectedCategory:
      formData.selectedCategory === null || formData.selectedCategory === undefined
        ? undefined
        : Number(formData.selectedCategory),
    selectedItem:
      formData.selectedItem === null || formData.selectedItem === undefined
        ? undefined
        : Number(formData.selectedItem),
    quantity: quantityValue,
    unit: formData.unit || "",
    distributionDate: formData.distributionDate || "",
    remarks: formData.remarks || "",
  };

  const result = beneficiaryTrackingSchema.safeParse(parsedData);
  if (result.success) return { isValid: true, errors: {} };

  const validationErrors: Record<string, string> = {};
  result.error.issues.forEach((issue) => {
    let field = (issue.path?.[0] as string) || "";

    if (!field) {
      // fallback mapping based on message
      if ((issue.message || "").toLowerCase().includes("beneficiary"))
        field = "beneficiarySearch";
      else if ((issue.message || "").toLowerCase().includes("stock entry type"))
        field = "stockEntryType";
      else if ((issue.message || "").toLowerCase().includes("benefit type"))
        field = "selectedCategory";
      else if ((issue.message || "").toLowerCase().includes("item"))
        field = "selectedItem";
      else if ((issue.message || "").toLowerCase().includes("quantity"))
        field = "quantity";
      else if ((issue.message || "").toLowerCase().includes("date"))
        field = "distributionDate";
      else field = "_";
    }

    if (!validationErrors[field]) validationErrors[field] = issue.message;
  });

  return { isValid: false, errors: validationErrors };
};
