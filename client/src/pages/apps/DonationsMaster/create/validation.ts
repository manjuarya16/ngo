import { z } from "zod";
import type { DonationMasterFormState } from "@/interface/donationMasterInterface";

export type { DonationMasterFormState };

const donationMasterSchema = z
  .object({
    parent_id: z.union([z.number(), z.null()]).nullable(),
    categoryName: z.string().optional(),
    type_names: z
      .array(z.string())
      .refine(
        (arr) => arr.some((name) => String(name || "").trim().length > 0),
        { message: "At least one Type / Item Name is required" },
      ),
    type_name: z.string().optional(),
    code: z.string().optional(),
    sort_order: z.number().optional(),
    description: z.string().optional(),
    status: z.enum(["A", "I"]).default("A"),
  })
  .superRefine((data, ctx) => {
    if (data.parent_id === null && !data.categoryName?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["categoryName"],
        message: "Category Name is required",
      });
    }
  });

export const validateDonationMasterForm = (
  formData: DonationMasterFormState,
): { isValid: boolean; errors: Record<string, string> } => {
  const parsedData = {
    parent_id: formData.parent_id ?? null,
    categoryName: formData.categoryName?.trim(),
    type_names: (formData.type_names || []).map((name) =>
      String(name || "").trim(),
    ),
    type_name: formData.type_name || "",
    code: formData.code || "",
    sort_order: formData.sort_order,
    description: formData.description || "",
    status: (formData.status || "A").toString().toUpperCase() as "A" | "I",
  };

  const result = donationMasterSchema.safeParse(parsedData);
  if (result.success) return { isValid: true, errors: {} };

  const validationErrors: Record<string, string> = {};
  result.error.issues.forEach((issue) => {
    const fieldKey = (issue.path[0] as string | undefined) ||
      (issue.message.includes("Type / Item") ? "type_names" : "categoryName");
    if (!validationErrors[fieldKey]) {
      validationErrors[fieldKey] = issue.message;
    }
  });

  return { isValid: false, errors: validationErrors };
};
