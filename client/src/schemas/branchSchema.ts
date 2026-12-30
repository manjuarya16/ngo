import { z } from "zod";

export const branchSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .min(2, "Branch name must be at least 2 characters")
    .max(100, "Branch name must not exceed 100 characters"),
  city: z
    .string()
    .max(50, "City must not exceed 50 characters")
    .nullable()
    .optional(),
  state: z
    .string()
    .max(50, "State must not exceed 50 characters")
    .nullable()
    .optional(),
  pincode: z.preprocess(
    (v) => {
      if (v === null || v === undefined) return undefined;
      if (typeof v === "string") return v.trim();
      return String(v);
    },
    z
      .string()
      .refine((val) => !val || /^\d{6}$/.test(val), "Pincode must be 6 digits")
      .optional(),
  ),
  phone: z
    .string()
    .max(20, "Phone must not exceed 20 characters")
    .nullable()
    .optional(),
  address_id: z.string().nullable().optional(),
  is_main: z.boolean().optional(),
  status: z.boolean().optional(),
  updated_by: z.number().optional(),
});

export type BranchFormData = z.infer<typeof branchSchema>;
