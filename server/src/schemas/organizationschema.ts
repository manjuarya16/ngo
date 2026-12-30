import { z } from "zod";

const optionalPositiveInt = z.preprocess((value) => {
  if (value === "" || value === null || value === undefined) return undefined;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? value : parsed;
}, z.number().int().positive().optional());

const optionalDateString = z.preprocess(
  (value) => {
    if (value === "" || value === null || value === undefined) return undefined;
    return String(value);
  },
  z
    .string()
    .optional()
    .refine(
      (value) => {
        if (value === undefined) return true;
        const date = new Date(value);
        return !Number.isNaN(date.getTime());
      },
      {
        message: "Invalid date format",
      },
    ),
);

const optionalUrlString = z.preprocess((value) => {
  if (value === "" || value === null || value === undefined) return undefined;
  return String(value);
}, z.string().url("Invalid URL (include https://)").optional());

const optionalPhoneString = z.preprocess(
  (value) => {
    if (value === "" || value === null || value === undefined) return undefined;
    return String(value);
  },
  z
    .string()
    .regex(/^[0-9+\-\s()]{7,20}$/, "Invalid phone number format")
    .optional(),
);

const optionalExactDigits = (length: number, fieldName: string) =>
  z.preprocess(
    (value) => {
      if (value === "" || value === null || value === undefined)
        return undefined;
      return String(value);
    },
    z
      .string()
      .regex(
        new RegExp(`^\\d{${length}}$`),
        `${fieldName} must be exactly ${length} digits`,
      )
      .optional(),
  );

export const updateOrganizationSchema = z
  .object({
    name: z
      .string()
      .min(1, "name cannot be empty")
      .max(100, "Maximum 100 characters")
      .optional(),
    ngo_type: z.string().min(1, "ngo_type cannot be empty").optional(),
    category_id: optionalPositiveInt,
    registration_no: z
      .string()
      .min(1, "registration_no cannot be empty")
      .optional(),
    registration_date: optionalDateString,
    date_of_establishment: optionalDateString,
    registered_under_act: z
      .string()
      .max(100, "Maximum 100 characters")
      .optional()
      .nullable()
      .or(z.literal("")),
    ngo_objective: z
      .string()
      .max(400, "Maximum 400 characters")
      .optional()
      .nullable()
      .or(z.literal("")),
    email: z
      .string()
      .email("Invalid email address")
      .optional()
      .nullable()
      .or(z.literal("")),
    phone: z
      .string()
      .regex(/^(?!0{10})\d{10}$/, "Phone must be exactly 10 digits")
      .optional()
      .nullable()
      .or(z.literal("")),
    website_url: z
      .string()
      .url("Invalid URL (include https://)")
      .optional()
      .nullable()
      .or(z.literal("")),
    social_media_links: z.any().optional().nullable(),
    logo: z.string().optional().nullable(),
    branch_id: optionalPositiveInt,
    primary_branch_id: optionalPositiveInt,
    updated_by: optionalPositiveInt,
    ceo_name: z
      .string()
      .max(100, "Maximum 100 characters")
      .optional()
      .nullable()
      .or(z.literal("")),
    ceo_contact: z
      .string()
      .regex(/^(?!0{10})\d{10}$/, "CEO contact must be 10 digits")
      .optional()
      .nullable()
      .or(z.literal("")),
    chairperson_name: z
      .string()
      .max(100, "Maximum 100 characters")
      .optional()
      .nullable()
      .or(z.literal("")),
    chairperson_contact: z
      .string()
      .regex(/^(?!0{10})\d{10}$/, "Chairperson contact must be 10 digits")
      .optional()
      .nullable()
      .or(z.literal("")),
    street: z
      .string()
      .max(100, "Maximum 100 characters")
      .optional()
      .nullable()
      .or(z.literal(""))
      .refine((value) => !value || value.length >= 4, {
        message: "Address must be at least 4 characters",
      }),
    address_line1: z
      .string()
      .max(100, "Maximum 100 characters")
      .optional()
      .nullable()
      .or(z.literal("")),
    address: z
      .string()
      .max(100, "Maximum 100 characters")
      .optional()
      .nullable()
      .or(z.literal("")),
    district: z
      .string()
      .max(100, "Maximum 100 characters")
      .optional()
      .nullable()
      .or(z.literal("")),
    registration_state: z
      .string()
      .max(100, "Maximum 100 characters")
      .optional()
      .nullable()
      .or(z.literal("")),

    city_id: optionalPositiveInt,
    state_id: optionalPositiveInt,
    postal_code: optionalExactDigits(6, "Postal code"),
    pincode: optionalExactDigits(6, "Postal code"),
    country: z
      .string()
      .max(100, "Maximum 100 characters")
      .optional()
      .nullable()
      .or(z.literal("")),
    address_type: z
      .enum(["home", "office", "work", "other"], {
        error: "Address type must be home, office, work, or other",
      })
      .optional()
      .nullable()
      .or(z.literal("")),
  })
  .passthrough();
