import { z } from "zod";

export const roleSchema = z.object({
  id: z.string(),
  name: z
    .string()
    .min(2, "Role name must be at least 2 characters")
    .max(100, "Role name must not exceed 100 characters"),
  description: z
    .string()
    .max(500, "Description must not exceed 500 characters")
    .nullable()
    .optional(),
  organization_id: z.coerce.number().optional().nullable(),
  parent_role_id: z.coerce.number().optional().nullable(),
});

export type RoleFormData = z.infer<typeof roleSchema>;
