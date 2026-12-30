import { z } from "zod";

const optionalString = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z.string().optional(),
);

const optionalDateString = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      message: "Invalid date format",
    })
    .optional(),
);

const optionalBudgetNumber = z.preprocess(
  (value) => {
    if (value === "" || value === null || value === undefined) return undefined;
    if (typeof value === "string") return Number(value);
    return value;
  },
  z
    .number()
    .nonnegative({ message: "Budget must be a valid positive number" })
    .max(999999999, { message: "Budget value is too large" })
    .optional(),
);

export const projectDetailsSchema = z
  .object({
    id: z.any().optional(),
    project_id: z.any().optional(),
    project_name: z
      .string()
      .min(3, "Project name must be at least 3 characters")
      .max(200, "Project name must not exceed 200 characters")
      .refine((v) => v.trim().length > 0, "Project name cannot be only spaces")
      .refine((v) => /[a-zA-Z]/.test(v), "Project name must contain at least one letter")
      .regex(/^[a-zA-Z][a-zA-Z0-9\s\-_&()']*$/, "Project name must start with a letter (no leading number, space, or special character)"),
    project_code: optionalString,
    project_type_id: optionalString,
    project_master_id: optionalString,
    project_category_id: optionalString,
    project_manager_id: optionalString,
    project_status: z
      .enum(["draft", "active", "on_hold", "completed", "closed"] as const)
      .optional(),
    location: z
      .string()
      .max(300, "Location must not exceed 300 characters")
      .optional(),
    description: z
      .string()
      .max(2000, "Description must not exceed 2000 characters")
      .optional(),
    state_id: z.preprocess((value) => {
      if (value === "" || value === null || value === undefined)
        return undefined;
      return Number(value);
    }, z.number().int().positive().optional()),
    city_id: z.preprocess((value) => {
      if (value === "" || value === null || value === undefined)
        return undefined;
      return Number(value);
    }, z.number().int().positive().optional()),
    start_date: optionalDateString,
    end_date: optionalDateString,
    budget: optionalBudgetNumber,
    organization_id: optionalString,
    address_id: z.preprocess((value) => {
      if (value === "" || value === null || value === undefined)
        return undefined;
      return Number(value);
    }, z.number().int().positive().optional()),
  })
  .superRefine((data, ctx) => {
    const today = new Date().toISOString().slice(0, 10);
    const isUpdate = !!data.id || !!data.project_id;

    if (!isUpdate && data.start_date && data.start_date < today) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["start_date"],
        message: "Start date cannot be earlier than today",
      });
    }

    if (!isUpdate && data.end_date && data.end_date < today) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["end_date"],
        message: "End date must be today or in the future",
      });
    }

    if (
      data.start_date &&
      data.end_date &&
      Date.parse(data.start_date) > Date.parse(data.end_date)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["end_date"],
        message: "End date cannot be before the start date",
      });
    }
  });

const mapZodErrors = (error: z.ZodError): Record<string, string> => {
  const result: Record<string, string> = {};
  error.issues.forEach((issue) => {
    const key = String(
      issue.path[issue.path.length - 1] ?? issue.path.join("."),
    );
    if (key && !result[key]) result[key] = issue.message;
  });
  return result;
};

export const validateProjectDetailsForm = (data: unknown) => {
  const result = projectDetailsSchema.safeParse(data);
  if (result.success) {
    return { valid: true, errors: {} as Record<string, string> };
  }
  return { valid: false, errors: mapZodErrors(result.error) };
};

export type ProjectDetailsFormData = z.infer<typeof projectDetailsSchema>;
