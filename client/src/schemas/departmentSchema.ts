import { z } from "zod";

export const departmentSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .min(2, "Department name must be at least 2 characters")
    .max(100, "Department name must not exceed 100 characters"),
  organization_id: z.coerce.number().optional().nullable(),
});

export type DepartmentFormData = z.infer<typeof departmentSchema>;
