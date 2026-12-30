import { z } from "zod";

export const donationIdParamSchema = z.object({
  id: z.coerce.number().int().min(1, "Valid donation ID is required"),
});

export const donorIdParamSchema = z.object({
  id: z.coerce.number().int().min(1, "Valid donor ID is required"),
});

export const saveTabSchema = z.object({
  tabIndex: z.coerce.number().int().min(0).max(11),
  donorId: z.coerce.number().int().min(1).optional().nullable(),
  donationId: z.coerce.number().int().min(1).optional().nullable(),
  data: z.unknown(),
});
