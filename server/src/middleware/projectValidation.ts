import type { Request, Response, NextFunction } from "express";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import {
  projectDetailsSchema,
  mapProjectSchemaErrors,
} from "@src/schemas/projectSchema";

type Errors = Record<string, string>;

const isValidDate = (v: unknown) =>
  typeof v === "string" && v.trim() !== "" && !isNaN(Date.parse(v));

const isPositiveNumber = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0;
};

const isMobile = (v: unknown) =>
  typeof v === "string" && /^\d{10}$/.test(v.trim());

// ── Tab 1: Project Details ──────────────────────────────────────
const validateDetails = (data: any): Errors => {
  const parseResult = projectDetailsSchema.safeParse(data);
  if (parseResult.success) {
    return {};
  }
  return mapProjectSchemaErrors(parseResult.error);
};

// ── Tab 2: Team ─────────────────────────────────────────────────
const validateTeam = (data: any): Errors => {
  const errors: Errors = {};
  const members: any[] = Array.isArray(data.team) ? data.team : [];

  members.forEach((m, i) => {
    if (!m.volunteer_id)
      errors[`team[${i}].volunteer_id`] =
        `Member ${i + 1}: Team member is required`;

    if (m.assigned_date && !isValidDate(m.assigned_date))
      errors[`team[${i}].assigned_date`] =
        `Member ${i + 1}: Invalid assigned date`;

    if (m.end_date && !isValidDate(m.end_date))
      errors[`team[${i}].end_date`] = `Member ${i + 1}: Invalid end date`;

    if (
      m.assigned_date &&
      m.end_date &&
      isValidDate(m.assigned_date) &&
      isValidDate(m.end_date)
    ) {
      if (new Date(m.end_date) < new Date(m.assigned_date))
        errors[`team[${i}].end_date`] =
          `Member ${i + 1}: End date must be after assigned date`;
    }

    if (
      m.hours_logged !== undefined &&
      m.hours_logged !== "" &&
      m.hours_logged !== null
    ) {
      const h = Number(m.hours_logged);
      if (isNaN(h) || h < 0)
        errors[`team[${i}].hours_logged`] =
          `Member ${i + 1}: Hours logged must be a positive number`;
    }

    if (m.role && m.role.trim().length > 100)
      errors[`team[${i}].role`] =
        `Member ${i + 1}: Role must not exceed 100 characters`;

    const validStatuses = ["active", "inactive", "completed"];
    if (m.status && !validStatuses.includes(m.status))
      errors[`team[${i}].status`] = `Member ${i + 1}: Invalid status`;
  });

  return errors;
};

// ── Tab 3: Budget / Expenses ────────────────────────────────────
const validateBudget = (data: any): Errors => {
  const errors: Errors = {};
  const expenses: any[] = Array.isArray(data.expenses) ? data.expenses : [];

  expenses.forEach((e, i) => {
    // Skip stock-issued rows (managed separately) and completely empty placeholder rows
    if (e.payment_mode === "Stock") return;
    if (!e.expense_category && (e.amount === undefined || e.amount === null || e.amount === "" || e.amount === 0)) return;

    if (!e.expense_category?.trim())
      errors[`expenses[${i}].expense_category`] =
        `Expense ${i + 1}: Category is required`;

    const amtVal = e.amount;
    if (amtVal === undefined || amtVal === null || amtVal === "")
      errors[`expenses[${i}].amount`] = `Expense ${i + 1}: Amount is required`;
    else if (!isPositiveNumber(amtVal))
      errors[`expenses[${i}].amount`] =
        `Expense ${i + 1}: Amount must be greater than 0`;
    else if (Number(amtVal) > 999999999)
      errors[`expenses[${i}].amount`] =
        `Expense ${i + 1}: Amount value is too large`;

    if (!e.expense_date?.trim())
      errors[`expenses[${i}].expense_date`] =
        `Expense ${i + 1}: Date is required`;
    else if (!isValidDate(e.expense_date))
      errors[`expenses[${i}].expense_date`] = `Expense ${i + 1}: Invalid date`;

    if (e.description && e.description.trim().length > 500)
      errors[`expenses[${i}].description`] =
        `Expense ${i + 1}: Description must not exceed 500 characters`;

    if (e.description && e.description.trim().length > 0 && !/^[a-zA-Z]/.test(e.description.trimStart()))
      errors[`expenses[${i}].description`] =
        `Expense ${i + 1}: Description must start with a letter (no leading space, number, or special character)`;
  });

  return errors;
};

// ── Tab 4: Milestones ───────────────────────────────────────────
const validateMilestonesTab = (data: any): Errors => {
  const errors: Errors = {};
  const milestones: any[] = Array.isArray(data.milestones)
    ? data.milestones
    : [];

  milestones.forEach((m, i) => {
    if (!m.milestone_title?.trim())
      errors[`milestones[${i}].milestone_title`] =
        `Milestone ${i + 1}: Title is required`;
    else if (m.milestone_title.trim().length > 300)
      errors[`milestones[${i}].milestone_title`] =
        `Milestone ${i + 1}: Title must not exceed 300 characters`;

    if (m.due_date && !isValidDate(m.due_date))
      errors[`milestones[${i}].due_date`] =
        `Milestone ${i + 1}: Invalid due date`;

    if (m.completion_date && !isValidDate(m.completion_date))
      errors[`milestones[${i}].completion_date`] =
        `Milestone ${i + 1}: Invalid completion date`;

    if (
      m.estimated_hours !== undefined &&
      m.estimated_hours !== "" &&
      m.estimated_hours !== null
    ) {
      const h = Number(m.estimated_hours);
      if (isNaN(h) || h < 0)
        errors[`milestones[${i}].estimated_hours`] =
          `Milestone ${i + 1}: Estimated hours must be a positive number`;
    }

    const validStatuses = ["pending", "in_progress", "completed", "delayed"];
    if (m.status && !validStatuses.includes(m.status))
      errors[`milestones[${i}].status`] = `Milestone ${i + 1}: Invalid status`;

    const validPriorities = ["low", "medium", "high", "critical"];
    if (m.priority && !validPriorities.includes(m.priority))
      errors[`milestones[${i}].priority`] =
        `Milestone ${i + 1}: Invalid priority`;
  });

  return errors;
};

// ── Tab 5: Beneficiaries ────────────────────────────────────────
const validateBeneficiaries = (data: any): Errors => {
  const errors: Errors = {};
  const beneficiaries: any[] = Array.isArray(data.beneficiaries)
    ? data.beneficiaries
    : [];

  beneficiaries.forEach((b, i) => {
    if (!b.beneficiary_id)
      errors[`beneficiaries[${i}].beneficiary_id`] =
        `Beneficiary ${i + 1}: Beneficiary is required`;

    if (b.enrollment_date && !isValidDate(b.enrollment_date))
      errors[`beneficiaries[${i}].enrollment_date`] =
        `Beneficiary ${i + 1}: Invalid enrollment date`;

    if (b.exit_date && !isValidDate(b.exit_date))
      errors[`beneficiaries[${i}].exit_date`] =
        `Beneficiary ${i + 1}: Invalid exit date`;

    if (
      b.enrollment_date &&
      b.exit_date &&
      isValidDate(b.enrollment_date) &&
      isValidDate(b.exit_date)
    ) {
      if (new Date(b.exit_date) < new Date(b.enrollment_date))
        errors[`beneficiaries[${i}].exit_date`] =
          `Beneficiary ${i + 1}: Exit date must be after enrollment date`;
    }

    if (b.notes && b.notes.trim().length > 1000)
      errors[`beneficiaries[${i}].notes`] =
        `Beneficiary ${i + 1}: Notes must not exceed 1000 characters`;
  });

  return errors;
};

// ── Tab 6: Documents ────────────────────────────────────────────
const validateDocumentsTab = (data: any): Errors => {
  const errors: Errors = {};
  const documents: any[] = Array.isArray(data.documents) ? data.documents : [];

  documents.forEach((d, i) => {
    if (d.is_deleted) return;

    if (!d.document_name?.trim())
      errors[`documents[${i}].document_name`] =
        `Document ${i + 1}: Name is required`;
    else if (d.document_name.trim().length > 200)
      errors[`documents[${i}].document_name`] =
        `Document ${i + 1}: Name must not exceed 200 characters`;

    if (!d.file_path?.trim())
      errors[`documents[${i}].file_path`] =
        `Document ${i + 1}: File is required`;
  });

  return errors;
};

// ── Generic middleware factory ──────────────────────────────────
const makeValidator =
  (validator: (data: any) => Errors) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const { data } = req.body;
    if (!data || typeof data !== "object") {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Invalid request data" });
      return;
    }
    const errors = validator(data);
    if (Object.keys(errors).length > 0) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Validation failed", errors });
      return;
    }
    next();
  };

export const validateProjectDetails = makeValidator(validateDetails);
export const validateProjectTeam = makeValidator(validateTeam);
export const validateProjectBudget = makeValidator(validateBudget);
export const validateProjectMilestonesTab = makeValidator(
  validateMilestonesTab,
);
export const validateProjectBeneficiaries = makeValidator(
  validateBeneficiaries,
);
export const validateProjectDocumentsTab = makeValidator(validateDocumentsTab);
