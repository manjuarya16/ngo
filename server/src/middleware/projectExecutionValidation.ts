import type { Request, Response, NextFunction } from "express";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import type { ValidationError } from "@src/interfaces/projectManagementInterface";


const validateMilestone = (
  milestone: any,
  index: number,
): ValidationError[] => {
  const errors: ValidationError[] = [];

  if (
    !milestone.milestone_title ||
    String(milestone.milestone_title).trim() === ""
  ) {
    errors.push({
      field: `milestones[${index}].milestone_title`,
      message: `Milestone ${index + 1}: Title is required`,
    });
  }

  if (milestone.target_date && isNaN(Date.parse(milestone.target_date))) {
    errors.push({
      field: `milestones[${index}].target_date`,
      message: `Milestone ${index + 1}: Invalid target date`,
    });
  }

  if (
    milestone.completion_date &&
    isNaN(Date.parse(milestone.completion_date))
  ) {
    errors.push({
      field: `milestones[${index}].completion_date`,
      message: `Milestone ${index + 1}: Invalid completion date`,
    });
  }

  const validStatuses = ["pending", "in_progress", "completed", "delayed"];
  if (milestone.status && !validStatuses.includes(milestone.status)) {
    errors.push({
      field: `milestones[${index}].status`,
      message: `Milestone ${index + 1}: Invalid status`,
    });
  }

  return errors;
};

const validateTask = (task: any, index: number): ValidationError[] => {
  const errors: ValidationError[] = [];

  if (!task.task_title || String(task.task_title).trim() === "") {
    errors.push({
      field: `tasks[${index}].task_title`,
      message: `Task ${index + 1}: Title is required`,
    });
  }

  if (!task.due_date || String(task.due_date).trim() === "") {
    errors.push({
      field: `tasks[${index}].due_date`,
      message: `Task ${index + 1}: Due date is required`,
    });
  } else if (isNaN(Date.parse(task.due_date))) {
    errors.push({
      field: `tasks[${index}].due_date`,
      message: `Task ${index + 1}: Invalid due date`,
    });
  }

  const validPriorities = ["low", "medium", "high"];
  if (task.priority && !validPriorities.includes(task.priority)) {
    errors.push({
      field: `tasks[${index}].priority`,
      message: `Task ${index + 1}: Invalid priority`,
    });
  }

  const validStatuses = [
    "todo",
    "in_progress",
    "on_hold",
    "completed",
    "cancelled",
  ];
  if (task.status && !validStatuses.includes(task.status)) {
    errors.push({
      field: `tasks[${index}].status`,
      message: `Task ${index + 1}: Invalid status`,
    });
  }

  if (task.estimated_hours !== undefined && task.estimated_hours !== null) {
    const hours = Number(task.estimated_hours);
    if (isNaN(hours) || hours < 0) {
      errors.push({
        field: `tasks[${index}].estimated_hours`,
        message: `Task ${index + 1}: Estimated hours must be a positive number`,
      });
    }
  }

  if (task.actual_hours !== undefined && task.actual_hours !== null) {
    const hours = Number(task.actual_hours);
    if (isNaN(hours) || hours < 0) {
      errors.push({
        field: `tasks[${index}].actual_hours`,
        message: `Task ${index + 1}: Actual hours must be a positive number`,
      });
    }
  }

  return errors;
};

const validateDocument = (document: any, index: number): ValidationError[] => {
  const errors: ValidationError[] = [];

  if (document.is_deleted) {
    return errors;
  }

  if (!document.document_name || String(document.document_name).trim() === "") {
    errors.push({
      field: `documents[${index}].document_name`,
      message: `Document ${index + 1}: Name is required`,
    });
  }

  if (!document.file_path || String(document.file_path).trim() === "") {
    errors.push({
      field: `documents[${index}].file_path`,
      message: `Document ${index + 1}: File is required`,
    });
  }

  return errors;
};

const validateStockIssue = (stockIssue: any): ValidationError[] => {
  const errors: ValidationError[] = [];

  if (!stockIssue.item_id) {
    errors.push({
      field: "item_id",
      message: "Stock item is required",
    });
  }

  const qty = Number(stockIssue.qty);
  if (!stockIssue.qty || isNaN(qty) || qty <= 0) {
    errors.push({
      field: "qty",
      message: "Quantity must be greater than 0",
    });
  }

  const unitCost = Number(stockIssue.unit_cost);
  if (!stockIssue.unit_cost || isNaN(unitCost) || unitCost <= 0) {
    errors.push({
      field: "unit_cost",
      message: "Unit cost must be greater than 0",
    });
  }

  if (!stockIssue.issue_date || String(stockIssue.issue_date).trim() === "") {
    errors.push({
      field: "issue_date",
      message: "Issue date is required",
    });
  } else if (isNaN(Date.parse(stockIssue.issue_date))) {
    errors.push({
      field: "issue_date",
      message: "Invalid issue date",
    });
  }

  return errors;
};

export const validateProjectMilestones = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const { data } = req.body;

  if (!data || typeof data !== "object") {
    res.status(HttpStatusCodes.BAD_REQUEST).json({
      success: false,
      message: "Invalid request data",
    });
    return;
  }

  const { milestones } = data;

  if (!Array.isArray(milestones)) {
    res.status(HttpStatusCodes.BAD_REQUEST).json({
      success: false,
      message: "Milestones must be an array",
    });
    return;
  }

  const errors: ValidationError[] = [];
  milestones.forEach((milestone, index) => {
    errors.push(...validateMilestone(milestone, index));
  });

  if (errors.length > 0) {
    res.status(HttpStatusCodes.BAD_REQUEST).json({
      success: false,
      message: "Validation failed",
      errors: errors.reduce(
        (acc, err) => {
          acc[err.field] = err.message;
          return acc;
        },
        {} as Record<string, string>,
      ),
    });
    return;
  }

  next();
};

export const validateProjectTasks = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const { data } = req.body;

  if (!data || typeof data !== "object") {
    res.status(HttpStatusCodes.BAD_REQUEST).json({
      success: false,
      message: "Invalid request data",
    });
    return;
  }

  const { tasks } = data;

  if (!Array.isArray(tasks)) {
    res.status(HttpStatusCodes.BAD_REQUEST).json({
      success: false,
      message: "Tasks must be an array",
    });
    return;
  }

  const errors: ValidationError[] = [];
  tasks.forEach((task, index) => {
    errors.push(...validateTask(task, index));
  });

  if (errors.length > 0) {
    res.status(HttpStatusCodes.BAD_REQUEST).json({
      success: false,
      message: "Validation failed",
      errors: errors.reduce(
        (acc, err) => {
          acc[err.field] = err.message;
          return acc;
        },
        {} as Record<string, string>,
      ),
    });
    return;
  }

  next();
};

export const validateProjectDocuments = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const { data } = req.body;

  if (!data || typeof data !== "object") {
    res.status(HttpStatusCodes.BAD_REQUEST).json({
      success: false,
      message: "Invalid request data",
    });
    return;
  }

  const { documents } = data;

  if (!Array.isArray(documents)) {
    res.status(HttpStatusCodes.BAD_REQUEST).json({
      success: false,
      message: "Documents must be an array",
    });
    return;
  }

  const errors: ValidationError[] = [];
  documents.forEach((document, index) => {
    errors.push(...validateDocument(document, index));
  });

  if (errors.length > 0) {
    res.status(HttpStatusCodes.BAD_REQUEST).json({
      success: false,
      message: "Validation failed",
      errors: errors.reduce(
        (acc, err) => {
          acc[err.field] = err.message;
          return acc;
        },
        {} as Record<string, string>,
      ),
    });
    return;
  }

  next();
};

export const validateStockIssueRequest = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const errors = validateStockIssue(req.body);

  if (errors.length > 0) {
    res.status(HttpStatusCodes.BAD_REQUEST).json({
      success: false,
      message: "Validation failed",
      errors: errors.reduce(
        (acc, err) => {
          acc[err.field] = err.message;
          return acc;
        },
        {} as Record<string, string>,
      ),
    });
    return;
  }

  next();
};
