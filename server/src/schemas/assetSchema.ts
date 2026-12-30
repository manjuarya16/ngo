import type { Request, Response, NextFunction } from "express";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";

const LETTERS_ONLY = /^[a-zA-Z\s]+$/;
const VALID_SOURCES = ["Manual", "Project", "Donation_Out", "Transfer", "Other"];

export const validateAssetOut = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const { item_id, qty, issue_date, issued_to, source } = req.body;
  const errors: Record<string, string> = {};

  if (!item_id || Number(item_id) <= 0) {
    errors.item_id = "Asset item is required";
  }

  const qtyNum = Number(qty);
  if (!qty || isNaN(qtyNum) || qtyNum <= 0) {
    errors.qty = "Quantity must be greater than 0";
  }

  if (!issue_date || String(issue_date).trim() === "") {
    errors.issue_date = "Issue date is required";
  }

  const issuedToStr = String(issued_to || "").trim();
  if (!issuedToStr) {
    errors.issued_to = "Issued To is required";
  } else if (!LETTERS_ONLY.test(issuedToStr)) {
    errors.issued_to = "Issued To must contain only letters";
  } else if (issuedToStr.length > 150) {
    errors.issued_to = "Issued To must be at most 150 characters";
  }

  if (source && !VALID_SOURCES.includes(source)) {
    errors.source = "Invalid source type";
  }

  if (Object.keys(errors).length > 0) {
    res.status(HttpStatusCodes.BAD_REQUEST).json({
      success: false,
      message: Object.values(errors)[0],
      errors,
    });
    return;
  }

  next();
};
