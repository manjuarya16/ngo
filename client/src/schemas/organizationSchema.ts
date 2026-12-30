import { z } from "zod";

const orgEditSchema = z.object({
  name: z
    .string()
    .min(2, "Organization name must be at least 2 characters")
    .regex(/^[a-zA-Z0-9\s]+$/, "Special characters are not allowed")
    .max(150, "Maximum 150 characters"),
  ngo_type: z.string().min(1, "Organization type is required"),
  registration_no: z
    .string()
    .min(1, "Registration number is required")
    .max(100, "Maximum 100 characters")
    .regex(/^[a-zA-Z0-9\s]+$/, "Special characters are not allowed"),

  registration_date: z
    .string()
    .refine(
      (v) => !v || (Date.parse(v) > 0 && new Date(v).getFullYear() >= 1900),
      {
        message: "Registration date must be a valid date (year ≥ 1900)",
      },
    )
    .optional()
    .or(z.literal("")),

  date_of_establishment: z
    .string()
    .refine(
      (v) => !v || (Date.parse(v) > 0 && new Date(v).getFullYear() >= 1900),
      {
        message: "Establishment date must be a valid date (year ≥ 1900)",
      },
    )
    .optional()
    .or(z.literal("")),

  registered_under_act: z
    .string()
    .max(100, "Maximum 100 characters")
    .refine(
      (val) => !val || /^[a-zA-Z0-9\s]*$/.test(val),
      "Special characters are not allowed",
    )
    .optional()
    .or(z.literal("")),

  email: z.string().email("Invalid email").optional().or(z.literal("")),

  phone: z
    .string()
    .regex(/^(?!0{10})\d{10}$/, "Phone must be exactly 10 digits")
    .optional()
    .or(z.literal("")),

  website_url: z
    .string()
    .url("Invalid URL (include https://)")
    .optional()
    .or(z.literal("")),

  social_media_links: z.string().optional().or(z.literal("")),
  ngo_objective: z
    .string()
    .max(400, "Maximum 400 characters")
    .optional()
    .or(z.literal("")),

  ceo_name: z
    .string()
    .max(100, "Maximum 100 characters")
    .refine((val) => !val || /^[a-zA-Z\s]*$/.test(val), "Only text is allowed")
    .optional()
    .or(z.literal("")),

  ceo_contact: z
    .string()
    .regex(/^(?!0{10})\d{10}$/, "CEO contact must be 10 digits")
    .optional()
    .or(z.literal("")),

  chairperson_name: z
    .string()
    .max(100, "Maximum 100 characters")
    .refine((val) => !val || /^[a-zA-Z\s]*$/.test(val), "Only text is allowed")
    .optional()
    .or(z.literal("")),

  chairperson_contact: z
    .string()
    .regex(/^(?!0{10})\d{10}$/, "Chairperson contact must be 10 digits")
    .optional()
    .or(z.literal("")),

  branch_id: z.coerce.number().nullable().optional(),

  id: z.preprocess((value) => {
    if (value === undefined || value === null) return undefined;
    return String(value);
  }, z.string().optional()),
  logo: z.string().optional().or(z.literal("")),
  country: z.string().optional().or(z.literal("")),
  address_type: z.enum(["home", "office"]).optional().or(z.literal("")),
  updated_by: z.number().int().positive().optional(),
  primary_branch_id: z.coerce.number().nullable().optional(),

  street: z
    .string()
    .max(100, "Maximum 100 characters")
    .refine(
      (val) => !val || val.length >= 4,
      "Address must be at least 4 characters",
    )
    .optional()
    .or(z.literal("")),

  state_id: z.coerce.number().nullable().optional(),
  city_id: z.coerce.number().nullable().optional(),

  postal_code: z
    .string()
    .regex(/^\d{6}$/, "Postal code must be exactly 6 digits")
    .optional()
    .or(z.literal("")),
});

export default orgEditSchema;
