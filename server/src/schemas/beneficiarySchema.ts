import { z } from "zod";

const beneficiaryIdSchema = z.union([
  z.coerce.number().int().positive(),
  z.string().uuid("Beneficiary ID must be a valid UUID"),
]);

const optionalText = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z.string().max(1000).optional(),
);

const validStatus = z.enum(
  ["active", "completed", "dropped"],
  "Status is required",
);

const requiredIdString = (message: string) =>
  z.preprocess(
    (value) =>
      value === null || value === undefined || value === "" ? "" : String(value),
    z.string({ message }).min(1, { message }),
  );

const optionalIdString = z.preprocess(
  (value) =>
    value === "" || value === null || value === undefined
      ? undefined
      : String(value),
  z.string().optional(),
);

const programEnrollmentBase = z.object({
  beneficiary_id: beneficiaryIdSchema,
  project_id: requiredIdString("Please select Project"),
  beneficiary_name: optionalText,
  program_id: optionalIdString,
  program_activity: optionalText,
  enrollment_date: z.preprocess(
    (value) =>
      value === "" || value === null || value === undefined ? undefined : value,
    z.string().optional(),
  ),
  assigned_worker: optionalText,
  village_group: optionalText,
  batch_cohort: optionalText,
  status: validStatus,
});

export const createProgramEnrollmentSchema = programEnrollmentBase;

export const updateProgramEnrollmentSchema = z.object({
  project_id: requiredIdString("Please select Project"),
  beneficiary_name: optionalText,
  program_id: optionalIdString,
  program_activity: optionalText,
  enrollment_date: z.string().optional(),
  assigned_worker: optionalText,
  village_group: optionalText,
  batch_cohort: optionalText,
  status: validStatus,
  beneficiary_id: beneficiaryIdSchema.optional(),
});
