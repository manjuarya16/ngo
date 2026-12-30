import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import type {
  BeneficiaryTracking,
  TrackingReportFilter,
} from "@src/interfaces/beneficiarytrackingInterface";
import type { BeneficiaryTrackingListItem } from "@src/interfaces/beneficiaryTrackingListInterface";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";

const logger = pino();

const isUuid = (value: unknown): boolean => {
  return (
    typeof value === "string" &&
    /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(
      value as string,
    )
  );
};

const createTrackingRecord = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const {
      beneficiary_id,
      benefit_category_id,
      benefit_item_id,
      quantity,
      distribution_date,
      distributed_by,
      reference_no,
      remarks,
      status,
      unit,
      payment_mode,
      source,
    }: BeneficiaryTracking & { payment_mode?: string; source?: string } = req.body;

    if (
      !beneficiary_id ||
      !benefit_category_id ||
      !benefit_item_id ||
      quantity === undefined ||
      !distribution_date
    ) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message:
          "beneficiary_id, benefit_category_id, benefit_item_id, quantity and distribution_date are required",
      });
      return;
    }

    const query = `SELECT * FROM public.create_tracking_record(
      $1::BIGINT,
      $2::BIGINT,
      $3::BIGINT,
      $4::NUMERIC,
      $5::DATE,
      $6::BIGINT,
      $7::VARCHAR,
      $8::VARCHAR(200),
      $9::CHAR,
      $10::VARCHAR,
      $11::VARCHAR,
      $12::VARCHAR,
      $13::VARCHAR
    )`;

    // if beneficiary_id is UUID (happens if registered dynamically), we need to resolve it
    let resolvedBeneficiaryId: number | string = beneficiary_id as any;
    if (isUuid(beneficiary_id)) {
      const rr = await connection.query(
        `SELECT public.get_beneficiary_id_by_uuid($1::UUID) AS beneficiary_id`,
        [beneficiary_id],
      );
      if (rr.rowCount && rr.rows[0].beneficiary_id) {
        resolvedBeneficiaryId = rr.rows[0].beneficiary_id;
      }
    }

    const values = [
      Number(resolvedBeneficiaryId),
      Number(benefit_category_id),
      Number(benefit_item_id),
      Number(quantity),
      distribution_date,
      distributed_by ?? null,
      reference_no ?? null,
      remarks ?? null,
      status ?? "A",
      unit ?? null,
      payment_mode ?? null,
      source ?? null,
      (req.body as any).issued_by_name ?? null,
    ];

    if ((unit ?? "").toUpperCase() === "INR" && Number(quantity) > 0) {
      const orgId = getActiveOrganizationId(req);
      const fundSummaryRes = await connection.query(
        `SELECT * FROM public.fn_get_ngo_funds_summary($1::bigint)`,
        [orgId],
      );
      if (fundSummaryRes.rowCount && fundSummaryRes.rowCount > 0) {
        const summary = fundSummaryRes.rows[0];
        const availableBalance = Number(summary.total_received_all_time) - Number(summary.total_spent_all_time);
        if (Number(quantity) > availableBalance) {
          res.status(HttpStatusCodes.BAD_REQUEST).json({
            success: false,
            message: `Low fund. Available balance is ${availableBalance}.`,
          });
          return;
        }
      }
    }

    await connection.query("BEGIN");
    const result = await connection.query(query, values);
    const dbResult = result.rows[0];

    if (!dbResult || !dbResult.success) {
      await connection.query("ROLLBACK");
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: dbResult?.message || "Failed to create tracking record",
      });
      return;
    }

    const orgId = getActiveOrganizationId(req);
    const trackingId = dbResult.tracking_id || dbResult.id;
    if (trackingId && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('beneficiary_tracking', $1::bigint, $2::bigint, 'tracking_id')",
        [trackingId, orgId],
      );
    }

    // Auto-create fund expense entry for Financial Assistance (unit = INR)
    if ((unit ?? "").toUpperCase() === "INR" && Number(quantity) > 0) {
      const description = `Financial Assistance - Beneficiary ID ${Number(resolvedBeneficiaryId)}${remarks ? " (" + remarks + ")" : ""}`;
      const fundTxnRes = await connection.query(
        `SELECT * FROM public.fn_add_ngo_fund_transaction($1, $2, $3, $4, $5, $6, $7)`,
        [
          distribution_date,
          description,
          "Beneficiary - Financial Assistance",
          "Expense",
          Number(quantity),
          reference_no ?? null,
          payment_mode ?? null,
        ],
      );
      if (orgId !== null && fundTxnRes.rows[0]?.id) {
        await connection.query(
          "SELECT public.fn_assign_organization('ngo_fund_transactions', $1::bigint, $2::bigint)",
          [fundTxnRes.rows[0].id, orgId],
        );
      }
    }

    await connection.query("COMMIT");

    res.status(HttpStatusCodes.CREATED).json({
      success: true,
      data: dbResult,
    });
  } catch (error: any) {
    if (connection) {
      try {
        await connection.query("ROLLBACK");
      } catch (rollbackError) {
        logger.error(rollbackError, "Error rolling back transaction");
      }
    }

    logger.error(error, "Error creating beneficiary tracking record");

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const updateTrackingRecord = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const {
      tracking_id,
      beneficiary_id,
      benefit_category_id,
      benefit_item_id,
      quantity,
      distribution_date,
      distributed_by,
      reference_no,
      remarks,
      status,
      unit,
      payment_mode,
      source,
    }: BeneficiaryTracking & { payment_mode?: string; source?: string } = req.body;

    if (!tracking_id) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "tracking_id is required for update",
      });
      return;
    }

    const query = `SELECT * FROM public.update_tracking_record(
      $1::BIGINT,
      $2::BIGINT,
      $3::BIGINT,
      $4::BIGINT,
      $5::NUMERIC,
      $6::DATE,
      $7::BIGINT,
      $8::VARCHAR,
      $9::VARCHAR(200),
      $10::CHAR,
      $11::VARCHAR,
      $12::VARCHAR,
      $13::VARCHAR
    )`;

    // resolve beneficiary_id for update as well
    let resolvedBeneficiaryIdForUpdate: number | string = beneficiary_id as any;
    if (isUuid(beneficiary_id)) {
      const rr = await connection.query(
        `SELECT public.get_beneficiary_id_by_uuid($1::UUID) AS beneficiary_id`,
        [beneficiary_id],
      );
      if (rr.rowCount && rr.rows[0].beneficiary_id) {
        resolvedBeneficiaryIdForUpdate = rr.rows[0].beneficiary_id;
      }
    }

    const values = [
      Number(tracking_id),
      Number(resolvedBeneficiaryIdForUpdate),
      Number(benefit_category_id),
      Number(benefit_item_id),
      Number(quantity),
      distribution_date,
      distributed_by ?? null,
      reference_no ?? null,
      remarks ?? null,
      status ?? "A",
      unit ?? null,
      payment_mode ?? null,
      source ?? null,
    ];

    if ((unit ?? "").toUpperCase() === "INR" && Number(quantity) > 0) {
      const oldRecRes = await connection.query(`SELECT quantity FROM public.beneficiary_tracking WHERE tracking_id = $1`, [tracking_id]);
      const oldQty = oldRecRes.rowCount && oldRecRes.rowCount > 0 ? Number(oldRecRes.rows[0].quantity) : 0;
      const additionalRequired = Number(quantity) - oldQty;

      if (additionalRequired > 0) {
        const orgId = getActiveOrganizationId(req);
        const fundSummaryRes = await connection.query(
          `SELECT * FROM public.fn_get_ngo_funds_summary($1::bigint)`,
          [orgId],
        );
        if (fundSummaryRes.rowCount && fundSummaryRes.rowCount > 0) {
          const summary = fundSummaryRes.rows[0];
          const availableBalance = Number(summary.total_received_all_time) - Number(summary.total_spent_all_time);
          if (additionalRequired > availableBalance) {
            res.status(HttpStatusCodes.BAD_REQUEST).json({
              success: false,
              message: `Low fund. Cannot increase amount. Available balance is ${availableBalance}.`,
            });
            return;
          }
        }
      }
    }

    await connection.query("BEGIN");
    const result = await connection.query(query, values);
    const dbResult = result.rows[0];

    if (!dbResult || !dbResult.success) {
      await connection.query("ROLLBACK");
      res
        .status(
          dbResult ? HttpStatusCodes.BAD_REQUEST : HttpStatusCodes.NOT_FOUND,
        )
        .json({
          success: false,
          message: dbResult?.message || "Tracking record not found",
        });
      return;
    }

    // Update fund entry for Financial Assistance: reverse old, add new
    if ((unit ?? "").toUpperCase() === "INR" && Number(quantity) > 0) {
      const oldQty = Number(dbResult.old_quantity ?? 0);
      if (oldQty > 0) {
        const reverseDesc = `Financial Assistance Reversal - Beneficiary ID ${Number(beneficiary_id)}`;
        await connection.query(
          `SELECT * FROM public.fn_add_ngo_fund_transaction($1, $2, $3, $4, $5, $6, $7)`,
          [distribution_date, reverseDesc, "Beneficiary - Financial Assistance", "Income", oldQty, null, payment_mode ?? null],
        );
      }
      const newDesc = `Financial Assistance - Beneficiary ID ${Number(beneficiary_id)}${remarks ? " (" + remarks + ")" : ""}`;
      await connection.query(
        `SELECT * FROM public.fn_add_ngo_fund_transaction($1, $2, $3, $4, $5, $6, $7)`,
        [distribution_date, newDesc, "Beneficiary - Financial Assistance", "Expense", Number(quantity), reference_no ?? null, payment_mode ?? null],
      );
    }

    await connection.query("COMMIT");

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: dbResult,
    });
  } catch (error: any) {
    if (connection) {
      try {
        await connection.query("ROLLBACK");
      } catch (rollbackError) {
        logger.error(
          rollbackError,
          "Error rolling back beneficiary tracking update transaction",
        );
      }
    }

    logger.error(error, "Error updating beneficiary tracking record");

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const deleteTrackingRecord = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const trackingId = Number(req.params.id);

    if (!trackingId) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "tracking_id is required to delete a record",
      });
      return;
    }

    await connection.query("BEGIN");
    const query = `SELECT * FROM public.delete_tracking_record($1::BIGINT)`;
    const result = await connection.query(query, [trackingId]);
    const dbResult = result.rows[0];

    if (!dbResult || !dbResult.success) {
      await connection.query("ROLLBACK");
      res
        .status(
          dbResult ? HttpStatusCodes.BAD_REQUEST : HttpStatusCodes.NOT_FOUND,
        )
        .json({
          success: false,
          message: dbResult?.message || "Tracking record not found",
        });
      return;
    }

    await connection.query("COMMIT");

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: dbResult,
    });
  } catch (error: any) {
    if (connection) {
      try {
        await connection.query("ROLLBACK");
      } catch (rollbackError) {
        logger.error(
          rollbackError,
          "Error rolling back beneficiary tracking delete transaction",
        );
      }
    }

    logger.error(error, "Error deleting beneficiary tracking record");

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const deleteTrackingByBeneficiary = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const beneficiaryId = Number(req.params.beneficiaryId);

    if (!beneficiaryId) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "beneficiaryId is required to delete tracking records",
      });
      return;
    }

    const result = await connection.query(
      `SELECT *
         FROM public.fn_delete_tracking_by_beneficiary($1::BIGINT)`,
      [beneficiaryId],
    );

    if (!result.rows.length || Number(result.rows[0].deleted_count) === 0) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Tracking records not found for beneficiary",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error(error, "Error deleting beneficiary tracking records");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getBeneficiaryHistory = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const beneficiaryId = Number(req.params.beneficiaryId);
    const from_date = (req.query.from_date as string) ?? null;
    const to_date = (req.query.to_date as string) ?? null;

    if (!beneficiaryId) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "beneficiaryId parameter is required",
      });
      return;
    }

    const query = `SELECT * FROM public.get_tracking_history_by_beneficiary_with_names(
      $1::BIGINT,
      $2::DATE,
      $3::DATE
    )`;
    const result = await connection.query(query, [
      beneficiaryId,
      from_date ?? null,
      to_date ?? null,
    ]);

    const stockOutResult = await connection.query(
      `SELECT * FROM public.fn_get_untracked_stock_out_history_by_beneficiary(
        $1::BIGINT,
        $2::DATE,
        $3::DATE
      )`,
      [beneficiaryId, from_date ?? null, to_date ?? null],
    );

    const data = [...result.rows, ...stockOutResult.rows].sort(
      (a, b) =>
        new Date(b.distribution_date || 0).getTime() -
        new Date(a.distribution_date || 0).getTime(),
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data,
    });
  } catch (error: any) {
    logger.error(error, "Error fetching beneficiary tracking history");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getTrackingById = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const trackingId = Number(req.params.id);

    if (!trackingId) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "tracking id is required",
      });
      return;
    }

    const query = `SELECT * FROM public.get_tracking_record_by_id($1::BIGINT)`;
    const result = await connection.query(query, [trackingId]);

    if (!result.rows.length) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Tracking record not found",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error(error, "Error fetching tracking record by id");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getBeneficiaryTrackingList = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const orgId = getActiveOrganizationId(req);
    const query = `SELECT * FROM public.get_beneficiary_tracking_list($1)`;
    const result = await connection.query<BeneficiaryTrackingListItem>(query, [orgId]);
    let rows = result.rows;
    if (orgId !== null) {
      rows = rows.filter(
        (r: any) => r.organization_id === null || Number(r.organization_id) === orgId,
      );
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: rows,
    });
  } catch (error: any) {
    logger.error(error, "Error fetching beneficiary tracking list");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getCategoryReport = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const { from_date, to_date, category_id } =
      req.body as TrackingReportFilter;

    const query = `SELECT * FROM public.get_category_report(
      $1::DATE,
      $2::DATE,
      $3::BIGINT,
      $4::BIGINT
    )`;
    const result = await connection.query(query, [
      from_date ?? null,
      to_date ?? null,
      category_id ?? null,
      orgId,
    ]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows,
    });
  } catch (error: any) {
    logger.error(error, "Error fetching category report");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getItemReport = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const { from_date, to_date, item_id } = req.body as TrackingReportFilter;

    const query = `SELECT * FROM public.get_item_report(
      $1::DATE,
      $2::DATE,
      $3::BIGINT,
      $4::BIGINT
    )`;
    const result = await connection.query(query, [
      from_date ?? null,
      to_date ?? null,
      item_id ?? null,
      orgId,
    ]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows,
    });
  } catch (error: any) {
    logger.error(error, "Error fetching item report");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getDateReport = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const { from_date, to_date } = req.body as TrackingReportFilter;

    const query = `SELECT * FROM public.get_date_report(
      $1::DATE,
      $2::DATE,
      $3::BIGINT
    )`;
    const result = await connection.query(query, [
      from_date ?? null,
      to_date ?? null,
      orgId,
    ]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows,
    });
  } catch (error: any) {
    logger.error(error, "Error fetching date report");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getNGODistributionSummary = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const { from_date, to_date } = req.body as TrackingReportFilter;

    const query = `SELECT * FROM public.get_ngo_distribution_summary(
      $1::DATE,
      $2::DATE,
      $3::BIGINT
    )`;
    const result = await connection.query(query, [
      from_date ?? null,
      to_date ?? null,
      orgId,
    ]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0] ?? {},
    });
  } catch (error: any) {
    logger.error(error, "Error fetching NGO distribution summary");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};


const getTopItems = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    
    // Calculate the top 5 distributed items by total quantity from tracking table
    const query = `SELECT * FROM public.fn_get_top_distributed_items($1::BIGINT)`;
    const result = await connection.query(query, [orgId]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows,
    });
  } catch (error: any) {
    logger.error({ error: error.message, stack: error.stack }, "Error fetching top distributed items");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Internal Server Error",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

export default {
  getTopItems,
  createTrackingRecord,
  updateTrackingRecord,
  deleteTrackingRecord,
  deleteTrackingByBeneficiary,
  getTrackingById,
  getBeneficiaryTrackingList,
  getBeneficiaryHistory,
  getCategoryReport,
  getItemReport,
  getDateReport,
  getNGODistributionSummary,
};
