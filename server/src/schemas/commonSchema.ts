import { z } from "zod";

export const uploadSchema = z.object({
  tableName: z.string().min(1),
  columnName: z.string().min(1),
  // Allow either a numeric id or a string identifier (UUID or slug).
  recordId: z.union([z.number().int().nonnegative(), z.string().min(1)]),
});
