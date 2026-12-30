import type { Request, Response, NextFunction } from "express";
import type { ZodSchema } from "zod";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import {
  createUserSchema,
  updateUserSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  deleteUserSchema,
  idParamSchema,
} from "@src/schemas/userSchema";

/**
 * Generic Zod validation middleware factory.
 *
 * Validates `req.body` (or `req.params` when `source` is "params") against the
 * provided schema. On failure, responds with 400 and a field-level error map.
 * On success, replaces `req.body` (or `req.params`) with the parsed/coerced
 * data and calls `next()`.
 */
export const validate =
  (schema: ZodSchema, source: "body" | "params" = "body") =>
  (req: Request, res: Response, next: NextFunction): void => {
    const data = source === "params" ? req.params : req.body;
    const parsed = schema.safeParse(data);

    if (!parsed.success) {
      const fieldErrors: Record<string, string[]> = {};
      parsed.error.issues.forEach((issue) => {
        const path = issue.path.join(".");
        if (!fieldErrors[path]) fieldErrors[path] = [];
        fieldErrors[path].push(issue.message);
      });

      const firstIssueMessage =
        parsed.error.issues[0]?.message || "Validation failed";

      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: firstIssueMessage,
        errors: fieldErrors,
      });
      return;
    }

    // Replace with validated + coerced data
    if (source === "params") {
      Object.assign(req.params, parsed.data);
    } else {
      req.body = parsed.data;
    }

    next();
  };

// ── User CRUD middleware ──────────────────────────────────────────────
export const validateCreateUser = validate(createUserSchema);
export const validateUpdateUser = validate(updateUserSchema);
export const validateDeleteUser = validate(deleteUserSchema);
export const validateIdParam = validate(idParamSchema, "params");

// ── Auth middleware ───────────────────────────────────────────────────
export const validateLogin = validate(loginSchema);
export const validateForgotPassword = validate(forgotPasswordSchema);
export const validateResetPassword = validate(resetPasswordSchema);
export const validateVerifyEmail = validate(verifyEmailSchema);
