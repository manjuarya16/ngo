import type { Request, Response, NextFunction } from "express";
import type { ZodSchema } from "zod";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import {
  attendanceSaveSchema,
  leaveSaveSchema,
  leaveStatusSchema,
  compOdSaveSchema,
  compOdStatusSchema,
  shiftSaveSchema,
  shiftAssignSchema,
  holidaySaveSchema,
  overtimeSaveSchema,
  overtimeApprovalSchema,
  salarySettingsSchema,
  salaryCalculateSchema,
  salaryProcessSchema,
  salaryAssignmentSchema,
  settingsSaveSchema,
} from "@src/schemas/attendencevolunteerSchema";

const validate =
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

      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Validation failed",
        errors: fieldErrors,
      });
      return;
    }

    if (source === "params") {
      Object.assign(req.params, parsed.data);
    } else {
      req.body = parsed.data;
    }

    next();
  };

export const validateAttendanceSave = validate(attendanceSaveSchema);
export const validateLeaveSave = validate(leaveSaveSchema);
export const validateLeaveStatus = validate(leaveStatusSchema);
export const validateCompOdSave = validate(compOdSaveSchema);
export const validateCompOdStatus = validate(compOdStatusSchema);
export const validateShiftSave = validate(shiftSaveSchema);
export const validateShiftAssign = validate(shiftAssignSchema);
export const validateHolidaySave = validate(holidaySaveSchema);
export const validateSettingsSave = validate(settingsSaveSchema);
export const validateOvertimeSave = validate(overtimeSaveSchema);
export const validateOvertimeApproval = validate(overtimeApprovalSchema);
export const validateSalarySettings = validate(salarySettingsSchema);
export const validateSalaryCalculate = validate(salaryCalculateSchema);
export const validateSalaryProcess = validate(salaryProcessSchema);
export const validateSalaryAssignment = validate(salaryAssignmentSchema);

