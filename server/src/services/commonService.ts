import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";

import type {
  State,
  City,
  StateCitiesResponse,
  UploadFileRequest,
} from "@src/interfaces/commonInterface";

import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";

import fs from "fs";
import path from "path";
import { fileTypeFromBuffer } from "file-type";

import {
  allowedTables,
  allowedColumns,
  generateFileName,
} from "@src/common/util/uploadUtil";
import { uploadSchema } from "@src/schemas/commonSchema";

const updateFileColumn = async (
  connection: PoolClient,
  tableName: string,
  columnName: string,
  fileUrl: string,
  recordId: number | string,
) => {
  // Use a direct update instead of the broken fn_update_file_column
  const query = `UPDATE ${tableName} SET ${columnName} = $1 WHERE id = $2 RETURNING *`;
  return connection.query(query, [fileUrl, recordId]);
};

const logger = pino();

const getStates = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const query = `
      SELECT * FROM public.get_states()
    `;

    const result = await connection.query(query);

    const states: State[] = result.rows;
    // Dedupe states by normalized name (case-insensitive) in case DB returns duplicates
    const dedupedStates = Array.from(
      new Map(
        states.map((s: any) => [s.name?.toString().trim().toLowerCase(), s]),
      ).values(),
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "States fetched successfully",
      data: dedupedStates,
    });
  } catch (error: unknown) {
    logger.error(error);

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch states",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getCities = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const stateId = Number(req.query.state_id);

    if (!stateId || Number.isNaN(stateId)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Valid state_id is required",
      });

      return;
    }

    connection = await pool.connect();

    const query = `
      SELECT * FROM public.get_cities($1::integer)
    `;

    const result = await connection.query(query, [stateId]);

    const cities: City[] = result.rows;
    // Normalize city name field (supporting different column names) and filter out blank names
    const normalized = cities
      .map((c: any) => ({
        ...c,
        name: (c.name || c.city || c.city_name || c.value || "")
          .toString()
          .trim(),
      }))
      .filter((c: any) => c && c.name && c.name !== "");
    // Dedupe by normalized name
    const filteredCities = Array.from(
      new Map(normalized.map((c: any) => [c.name.toLowerCase(), c])).values(),
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Cities fetched successfully",
      data: filteredCities,
    });
  } catch (error: unknown) {
    logger.error(error);

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch cities",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getStateCities = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const query = `
      SELECT public.get_state_cities()
    `;

    const result = await connection.query(query);

    let data: StateCitiesResponse = result.rows[0].get_state_cities;

    // Normalize and dedupe states and their cities
    if (data && Array.isArray((data as any).states)) {
      const rawStates: any[] = (data as any).states || [];

      const normalizedStates = rawStates.map((s: any) => {
        const cities = Array.isArray(s.cities) ? s.cities : [];
        const normalizedCities = cities
          .map((c: any) => ({
            ...c,
            name: (c.name || c.city || c.city_name || c.value || "")
              .toString()
              .trim(),
          }))
          .filter((c: any) => c && c.name && c.name !== "");
        // dedupe cities by name
        const dedupedCities = Array.from(
          new Map(
            normalizedCities.map((c: any) => [c.name.toLowerCase(), c]),
          ).values(),
        );

        return {
          ...s,
          name: s.name ? s.name.toString().trim() : "",
          cities: dedupedCities,
        };
      });

      // dedupe states by normalized name
      const dedupedStates = Array.from(
        new Map(
          normalizedStates.map((s: any) => [s.name.toLowerCase(), s]),
        ).values(),
      );

      data = { ...(data as any), states: dedupedStates } as StateCitiesResponse;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "States and cities fetched successfully",
      data,
    });
  } catch (error: unknown) {
    logger.error(error);

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch states and cities",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const uploadFile = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  const file = (req as Request & { file?: Express.Multer.File }).file;

  try {
    if (!file) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        status: "error",
        message: "File is required",
      });
      return;
    }

    const parsed = uploadSchema.safeParse(req.body);

    if (!parsed.success) {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);

      res.status(HttpStatusCodes.BAD_REQUEST).json({
        status: "error",
        message: "Invalid request body",
        errors: parsed.error.flatten(),
      });

      return;
    }

    const { tableName, columnName, recordId } = parsed.data;

    if (!allowedTables.includes(tableName)) {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);

      res.status(HttpStatusCodes.BAD_REQUEST).json({
        status: "error",
        message: "Invalid table name",
      });

      return;
    }

    if (!allowedColumns.includes(columnName)) {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);

      res.status(HttpStatusCodes.BAD_REQUEST).json({
        status: "error",
        message: "Invalid column name",
      });

      return;
    }

    const fileUrl = `/uploads/${file.filename}`;
    connection = await pool.connect();

    const result = await updateFileColumn(
      connection,
      tableName,
      columnName,
      fileUrl,
      recordId,
    );

    if (!result.rows.length) {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);

      res.status(HttpStatusCodes.NOT_FOUND).json({
        status: "error",
        message: `No record found with id ${recordId} in ${tableName}`,
      });

      return;
    }

    res.status(HttpStatusCodes.OK).json({
      status: "success",
      message: "File uploaded successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    if (file?.path && fs.existsSync(file.path)) {
      fs.unlinkSync(file.path); //CLEANUP FILE ON ERROR
    }

    logger.error("UPLOAD ERROR:", error);

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      status: "error",
      message: error.message || "Internal server error",
      detail: error.detail,
      hint: error.hint,
      code: error.code,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const uploadBase64File = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    logger.info(
      { route: "uploadBase64File", keys: Object.keys(req.body || {}) },
      "Incoming base64 file upload",
    );
    const parsed = uploadSchema.safeParse(req.body);

    console.log("Parsed uploadBase64File request:", parsed);

    if (!parsed.success) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        status: "error",
        message: "Invalid request body",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const { tableName, columnName, recordId } = parsed.data;
    logger.info(
      { tableName, columnName, recordId },
      "Parsed uploadBase64File payload",
    );

    if (!allowedTables.includes(tableName)) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ status: "error", message: "Invalid table name" });
      return;
    }

    if (!allowedColumns.includes(columnName)) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ status: "error", message: "Invalid column name" });
      return;
    }

    const { filename, content } = req.body as any;
    if (!filename || !content) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        status: "error",
        message: "filename and content (base64) are required",
      });
      return;
    }

    // decode base64
    let buffer: Buffer;
    if (content.startsWith("data:")) {
      const parts = content.split(",");
      if (parts.length > 1) {
        buffer = Buffer.from(parts[1], "base64");
      } else {
        buffer = Buffer.from(content, "base64");
      }
    } else {
      buffer = Buffer.from(content, "base64");
    }

    // validate mime type using magic bytes with fallback to data URL header or extension
    let mime = "";
    try {
      const ft = await fileTypeFromBuffer(buffer);
      mime = ft?.mime || "";
    } catch (e) {
      // ignore buffer parsing errors, fallback below
    }

    if (!mime && content.startsWith("data:")) {
      const match = content.match(/^data:([^;]+);/);
      if (match) mime = match[1];
    }

    if (!mime && filename) {
      const ext = path.extname(filename).toLowerCase();
      if ([".jpg", ".jpeg"].includes(ext)) mime = "image/jpeg";
      else if (ext === ".png") mime = "image/png";
      else if (ext === ".gif") mime = "image/gif";
      else if (ext === ".webp") mime = "image/webp";
      else if (ext === ".svg") mime = "image/svg+xml";
      else if (ext === ".pdf") mime = "application/pdf";
      else if (ext === ".doc") mime = "application/msword";
      else if (ext === ".docx") mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    }

    const allowedMimes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ];
    if (!(mime.startsWith("image/") || allowedMimes.includes(mime))) {
      res
        .status(HttpStatusCodes.UNSUPPORTED_MEDIA_TYPE)
        .json({ status: "error", message: "Only image files, PDFs, and Word documents are allowed" });
      return;
    }

    const outName = generateFileName(filename);
    const uploadsDir = path.join(process.cwd(), "uploads");
    const outPath = path.join(uploadsDir, outName);
    const fileUrl = `/uploads/${outName}`;

    logger.info({ outPath, fileUrl }, "Prepared output path for decoded file");

    if (!fs.existsSync(uploadsDir))
      fs.mkdirSync(uploadsDir, { recursive: true });
    fs.writeFileSync(outPath, buffer);

    connection = await pool.connect();
    logger.info(
      { tableName, columnName, recordId, fileUrl },
      "Updating DB file column",
    );
    const result = await updateFileColumn(
      connection,
      tableName,
      columnName,
      fileUrl,
      recordId,
    );

    if (!result.rows.length) {
      if (fs.existsSync(outPath)) fs.unlinkSync(outPath);
      res.status(HttpStatusCodes.NOT_FOUND).json({
        status: "error",
        message: `No record found with id ${recordId} in ${tableName}`,
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      status: "success",
      message: "File uploaded successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error({ err: error }, "BASE64 UPLOAD ERROR:");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      status: "error",
      message: error.message || "Internal server error",
    });
  } finally {
    if (connection) connection.release();
  }
};

const uploadBase64ToDb = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    logger.info(
      { route: "uploadBase64ToDb", keys: Object.keys(req.body || {}) },
      "Incoming base64 store-to-db request",
    );
    const parsed = uploadSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        status: "error",
        message: "Invalid request body",
        errors: parsed.error.flatten(),
      });

      return;
    }

    const { tableName, columnName, recordId } = parsed.data;
    logger.info(
      { tableName, columnName, recordId },
      "Parsed uploadBase64ToDb payload",
    );

    if (!allowedTables.includes(tableName)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        status: "error",
        message: "Invalid table name",
      });

      return;
    }

    if (!allowedColumns.includes(columnName)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        status: "error",
        message: "Invalid column name",
      });

      return;
    }

    const { filename, content } = req.body as any;
    if (!filename || !content) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        status: "error",
        message: "filename and content (base64) are required",
      });
      return;
    }

    // Optional size guard (base64 length -> approx bytes)
    const maxBytes = 5 * 1024 * 1024; // 5MB
    const approxBytes = Math.ceil((content.length * 3) / 4);
    if (approxBytes > maxBytes) {
      res.status(HttpStatusCodes.PAYLOAD_TOO_LARGE).json({
        status: "error",
        message: "File too large",
      });
      return;
    }

    // decode base64 and validate mime before storing
    let buffer: Buffer;
    if (content.startsWith("data:")) {
      const parts = content.split(",");
      if (parts.length > 1) {
        buffer = Buffer.from(parts[1], "base64");
      } else {
        buffer = Buffer.from(content, "base64");
      }
    } else {
      buffer = Buffer.from(content, "base64");
    }

    let mime = "";
    try {
      const ft = await fileTypeFromBuffer(buffer);
      mime = ft?.mime || "";
    } catch (e) {
      // ignore buffer parsing errors, fallback below
    }

    if (!mime && content.startsWith("data:")) {
      const match = content.match(/^data:([^;]+);/);
      if (match) mime = match[1];
    }

    if (!mime && filename) {
      const ext = path.extname(filename).toLowerCase();
      if ([".jpg", ".jpeg"].includes(ext)) mime = "image/jpeg";
      else if (ext === ".png") mime = "image/png";
      else if (ext === ".gif") mime = "image/gif";
      else if (ext === ".webp") mime = "image/webp";
      else if (ext === ".svg") mime = "image/svg+xml";
      else if (ext === ".pdf") mime = "application/pdf";
      else if (ext === ".doc") mime = "application/msword";
      else if (ext === ".docx") mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    }

    const allowedMimes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ];
    if (!(mime.startsWith("image/") || allowedMimes.includes(mime))) {
      res.status(HttpStatusCodes.UNSUPPORTED_MEDIA_TYPE).json({
        status: "error",
        message: "Only image files, PDFs, and Word documents are allowed",
      });
      return;
    }

    // Store the provided content (prefer the full data URL if provided)
    const valueToStore = content;

    connection = await pool.connect();
    logger.info(
      { tableName, columnName, recordId },
      "Storing base64 content to DB via updateFileColumn",
    );
    // Use the shared helper which calls the DB wrapper (fn_update_file_column)
    const result = await updateFileColumn(
      connection,
      tableName,
      columnName,
      valueToStore,
      recordId,
    );

    if (!result.rows.length) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        status: "error",
        message: `No record found with id ${recordId} in ${tableName}`,
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      status: "success",
      message: "File stored in DB successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error({ err: error }, "BASE64 DB STORE ERROR:");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      status: "error",
      message: error.message || "Internal server error",
      detail: error.detail,
      hint: error.hint,
      code: error.code,
    });
  } finally {
    if (connection) connection.release();
  }
};

export default {
  getStates,
  getCities,
  getStateCities,
  uploadFile,
  uploadBase64File,
  uploadBase64ToDb,
};
