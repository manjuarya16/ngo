import { z } from "zod";

const optionalString = z.preprocess(
  (value) => (value === "" || value === null || value === undefined ? undefined : String(value)),
  z.string().optional(),
);

const optionalDateString = z.preprocess(
  (value) => {
    if (value === "" || value === null || value === undefined) return undefined;
    const str = String(value).slice(0, 10);
    return str === "" ? undefined : str;
  },
  z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      message: "Invalid date",
    })
    .optional(),
);

const optionalCoercedNumber = z.preprocess((value) => {
  if (value === "" || value === null || value === undefined) return undefined;
  const num = Number(value);
  return Number.isNaN(num) || num <= 0 ? undefined : Math.floor(num);
}, z.number().int().positive().optional());

export const projectDetailsSchema = z
  .object({
    id: z.any().optional(),
    project_id: z.any().optional(),
    project_name: z
      .string()
      .min(1, "Project name is required")
      .min(3, "Project name must be at least 3 characters")
      .max(200, "Project name must not exceed 200 characters")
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
    state_id: optionalCoercedNumber,
    city_id: optionalCoercedNumber,
    address_id: optionalCoercedNumber,
    start_date: optionalDateString,
    end_date: optionalDateString,
    budget: z.preprocess(
      (value) => {
        if (value === "" || value === null || value === undefined)
          return undefined;
        return Number(value);
      },
      z
        .number()
        .nonnegative({ message: "Budget must be a valid positive number" })
        .max(999999999, { message: "Budget value is too large" })
        .optional(),
    ),
    organization_id: optionalString,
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
      Date.parse(data.start_date) >= Date.parse(data.end_date)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["end_date"],
        message: "End date must be later than the start date",
      });
    }
  });

export type ProjectDetailsServerPayload = z.infer<typeof projectDetailsSchema>;

export const mapProjectSchemaErrors = (
  error: z.ZodError,
): Record<string, string> => {
  const result: Record<string, string> = {};
  error.issues.forEach((issue) => {
    const key = String(
      issue.path[issue.path.length - 1] ?? issue.path.join("."),
    );
    if (key && !result[key]) result[key] = issue.message;
  });
  return result;
};
