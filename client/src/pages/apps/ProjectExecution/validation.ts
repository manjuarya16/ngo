import { z } from "zod";
import type {
  ProjectMilestone,
  ProjectTask,
  ProjectDocument,
  ProjectStockIssue,
  ValidationResult,
} from "@/interface/projectManagementInterface";

export type { ValidationResult };

const requiredString = (message: string) => z.string().trim().min(1, message);

const requiredDate = (message: string) =>
  z
    .string()
    .trim()
    .min(1, message)
    .refine((val) => !isNaN(Date.parse(val)), {
      message: "Invalid date format",
    });

const requiredNumber = (message: string) =>
  z.number({ message }).positive(message);

const mapZodErrors = (error: z.ZodError): ValidationResult => {
  const errors: Record<string, string> = {};
  error.issues.forEach((issue) => {
    const field = String(issue.path[0] || "form");
    if (!errors[field]) {
      errors[field] = issue.message;
    }
  });
  return { isValid: false, errors };
};

const parseValidation = <T>(schema: z.ZodType<T>, data: unknown) => {
  const result = schema.safeParse(data);
  if (result.success) {
    return { isValid: true, errors: {} };
  }
  return mapZodErrors(result.error);
};

// Milestone validation schema
const milestoneSchema = z.object({
  milestone_title: requiredString("Milestone title is required"),
  target_date: z.string().optional(),
  status: z.enum(["pending", "in_progress", "completed", "delayed"]).optional(),
});

// Task validation schema
const taskSchema = z.object({
  task_title: requiredString("Task title is required"),
  due_date: requiredDate("Due date is required"),
  priority: z.enum(["low", "medium", "high"]).optional(),
  status: z
    .enum(["todo", "in_progress", "on_hold", "completed", "cancelled"])
    .optional(),
});

// Document validation schema
const documentSchema = z.object({
  document_name: requiredString("Document name is required"),
  file_path: requiredString("Please upload a file"),
});

// Stock Issue validation schema
const stockIssueSchema = z.object({
  item_id: z.union([
    z.string().trim().min(1, "Stock item is required"),
    z.number().positive("Stock item is required"),
  ]),
  qty: z.union([
    z.number().positive("Quantity must be greater than 0"),
    z
      .string()
      .trim()
      .min(1, "Quantity is required")
      .transform((val) => {
        const num = Number(val);
        if (isNaN(num) || num <= 0) {
          throw new Error("Quantity must be greater than 0");
        }
        return num;
      }),
  ]),
  unit_cost: z.union([
    z.number().positive("Unit cost must be greater than 0"),
    z
      .string()
      .trim()
      .min(1, "Unit cost is required")
      .transform((val) => {
        const num = Number(val);
        if (isNaN(num) || num <= 0) {
          throw new Error("Unit cost must be greater than 0");
        }
        return num;
      }),
  ]),
  issue_date: requiredDate("Issue date is required"),
});

export const getFirstValidationMessage = (
  errors: Record<string, string>,
  fallback = "Please fill all required fields",
) => Object.values(errors)[0] || fallback;

export const validateMilestone = (
  formData: ProjectMilestone,
): ValidationResult =>
  parseValidation(milestoneSchema, {
    milestone_title: formData.milestone_title || "",
    target_date: formData.target_date,
    status: formData.status || "pending",
  });

export const validateTask = (formData: ProjectTask): ValidationResult =>
  parseValidation(taskSchema, {
    task_title: formData.task_title || "",
    due_date: formData.due_date || "",
    priority: formData.priority || "medium",
    status: formData.status || "todo",
  });

export const validateDocument = (formData: ProjectDocument): ValidationResult =>
  parseValidation(documentSchema, {
    document_name: formData.document_name || "",
    file_path: formData.file_path || "",
  });

export const validateStockIssue = (
  formData: ProjectStockIssue,
): ValidationResult =>
  parseValidation(stockIssueSchema, {
    item_id: formData.item_id || "",
    qty: formData.qty || "",
    unit_cost: formData.unit_cost || "",
    issue_date: formData.issue_date || "",
  });

// Validate arrays
export const validateMilestones = (
  milestones: ProjectMilestone[],
): ValidationResult => {
  const errors: Record<string, string> = {};

  milestones.forEach((milestone, index) => {
    const result = validateMilestone(milestone);
    if (!result.isValid) {
      Object.entries(result.errors).forEach(([field, message]) => {
        errors[`milestone_${index}_${field}`] =
          `Milestone ${index + 1}: ${message}`;
      });
    }
  });

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const validateTasks = (tasks: ProjectTask[]): ValidationResult => {
  const errors: Record<string, string> = {};

  tasks.forEach((task, index) => {
    const result = validateTask(task);
    if (!result.isValid) {
      Object.entries(result.errors).forEach(([field, message]) => {
        errors[`task_${index}_${field}`] = `Task ${index + 1}: ${message}`;
      });
    }
  });

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const validateDocuments = (
  documents: ProjectDocument[],
): ValidationResult => {
  const errors: Record<string, string> = {};

  const activeDocuments = documents.filter((doc) => !doc.is_deleted);

  activeDocuments.forEach((document, index) => {
    const result = validateDocument(document);
    if (!result.isValid) {
      Object.entries(result.errors).forEach(([field, message]) => {
        errors[`document_${index}_${field}`] =
          `Document ${index + 1}: ${message}`;
      });
    }
  });

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};
