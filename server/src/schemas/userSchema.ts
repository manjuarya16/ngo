import { z } from "zod";

/**
 * Schema for creating a new user — POST /add
 */
export const createUserSchema = z.object({
  name: z
    .string({ error: "Name is required" })
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must not exceed 100 characters"),

  email: z
    .string({ error: "Email is required" })
    .trim()
    .email("Invalid email address"),

  password_hash: z
    .string({ error: "Password is required" })
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password must not exceed 100 characters"),

  phone: z
    .string({ error: "Phone number is required" })
    .min(7, "Phone number is required")
    .max(20, "Phone must not exceed 20 characters")
    .regex(
      /^(?!\+?[\d\s\-()]*0[\d\s\-()]*$)\+?[\d\s\-()]{7,20}$/,
      "Invalid phone number format",
    ),

  role_id: z.coerce
    .number()
    .int("Role ID must be an integer")
    .positive("Role ID must be a positive number")
    .nullable()
    .optional(),

  branch_id: z.coerce
    .number()
    .int("Branch ID must be an integer")
    .positive("Branch ID must be a positive number")
    .nullable()
    .optional(),

  department_id: z.coerce
    .number()
    .int("Department ID must be an integer")
    .positive("Department ID must be a positive number")
    .nullable()
    .optional(),

  organization_id: z.coerce.number().int().positive().nullable().optional(),

  user_id: z.any().optional(),
  user_type_id: z.any().optional(),
  address_id: z.any().optional(),
  profile_img: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  created_by: z.any().optional(),

  // Address fields
  street: z
    .string()
    .max(255, "Street must not exceed 255 characters")
    .optional()
    .nullable(),

  city: z
    .union([
      z.string().min(2, "City must be at least 2 characters"),
      z.literal(""),
    ])
    .optional()
    .nullable(),

  state: z
    .union([
      z.string().min(2, "State must be at least 2 characters"),
      z.literal(""),
    ])
    .optional()
    .nullable(),

  postal_code: z
    .string()
    .max(20, "Postal code must not exceed 20 characters")
    .optional()
    .nullable(),

  country: z
    .string()
    .max(100, "Country must not exceed 100 characters")
    .optional()
    .nullable(),

  address_type: z
    .enum(["home", "work", "other"], {
      error: "Address type must be home, work, or other",
    })
    .optional()
    .default("home"),

  // Allow extra fields to pass through (and validate ids)
  module_name: z.string().optional(),
  address_line1: z.string().optional().nullable(),
  address_line2: z.string().optional().nullable(),
  landmark: z.string().optional().nullable(),
  district: z.string().optional().nullable(),
  pincode: z.string().optional().nullable(),
  state_id: z.coerce.number().optional().nullable(),
  city_id: z.coerce.number().optional().nullable(),
});

/**
 * Schema for updating an existing user — PUT /update
 */
export const updateUserSchema = z.object({
  id: z.coerce
    .number({ error: "User ID is required" })
    .int("User ID must be an integer")
    .positive("User ID must be a positive number"),

  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must not exceed 100 characters")
    .optional(),

  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .optional()
    .nullable(),

  phone: z
    .string()
    .max(20, "Phone must not exceed 20 characters")
    .regex(
      /^(?!\+?(?:[\s\-()]*0){7,20}[\s\-()]*$)\+?[\d\s\-()]{7,20}$/,
      "Invalid phone number format",
    )
    .nullable()
    .optional(),

  role_id: z.coerce
    .number()
    .int("Role ID must be an integer")
    .positive("Role ID must be a positive number")
    .nullable()
    .optional(),

  department_id: z.coerce
    .number()
    .int("Department ID must be an integer")
    .positive("Department ID must be a positive number")
    .nullable()
    .optional(),

  profile_img: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  status: z.any().optional(),
  updated_by: z.any().optional(),
  address_id: z.any().optional().nullable(),
  branch_id: z.any().optional().nullable(),

  // Address fields
  street: z
    .string()
    .max(255, "Street must not exceed 255 characters")
    .optional()
    .nullable(),

  city: z
    .union([
      z.string().min(2, "City must be at least 2 characters"),
      z.literal(""),
    ])
    .optional()
    .nullable(),

  state: z
    .union([
      z.string().min(2, "State must be at least 2 characters"),
      z.literal(""),
    ])
    .optional()
    .nullable(),

  postal_code: z
    .string()
    .max(20, "Postal code must not exceed 20 characters")
    .optional()
    .nullable(),

  country: z
    .string()
    .max(100, "Country must not exceed 100 characters")
    .optional()
    .nullable(),

  address_type: z
    .enum(["home", "work", "other"], {
      error: "Address type must be home, work, or other",
    })
    .optional()
    .default("home"),

  // Allow extra fields to pass through (and validate ids)
  module_name: z.string().optional(),
  address_line1: z.string().optional().nullable(),
  pincode: z.string().optional().nullable(),
  state_id: z.coerce.number().optional().nullable(),
  city_id: z.coerce.number().optional().nullable(),
});

/**
 * Schema for login — POST /login
 */
export const loginSchema = z.object({
  username: z
    .string({ error: "Email is required" })
    .trim()
    .email("Please enter a valid email address"),

  password: z
    .string({ error: "Password is required" })
    .trim()
    .min(6, "Password must be at least 6 characters")
    .max(50, "Password must not exceed 50 characters"),

  slug: z.string().optional().nullable(),
});

/**
 * Schema for forgot password — POST /forgot-password
 */
export const forgotPasswordSchema = z.object({
  email: z
    .string({ error: "Email is required" })
    .trim()
    .email("Please enter a valid email address"),
});

/**
 * Schema for reset password — POST /reset-password
 */
export const resetPasswordSchema = z.object({
  email: z
    .string({ error: "Email is required" })
    .trim()
    .email("Please enter a valid email address"),

  new_password: z
    .string({ error: "New password is required" })
    .min(6, "Password must be at least 6 characters")
    .max(50, "Password must not exceed 50 characters"),
});

/**
 * Schema for email verification — POST /verify-email
 */
export const verifyEmailSchema = z.object({
  email: z
    .string({ error: "Email is required" })
    .email("Please enter a valid email address"),

  verification_code: z
    .string({ error: "Verification code is required" })
    .min(1, "Verification code is required"),
});

/**
 * Schema for deleting a user — DELETE /delete/:id
 */
export const deleteUserSchema = z.object({
  id: z.coerce
    .number({ error: "User ID is required" })
    .int("User ID must be an integer")
    .positive("User ID must be a positive number"),

  deleted_by: z.coerce.number().int().positive().nullable().optional(),
});

/**
 * Schema for route ID parameters — GET /:id
 */
export const idParamSchema = z.object({
  id: z.coerce
    .number({ error: "ID is required" })
    .int("ID must be an integer")
    .positive("ID must be a positive number"),
});
