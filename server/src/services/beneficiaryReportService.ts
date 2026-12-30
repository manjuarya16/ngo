import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";

const logger = pino();

export const getBeneficiaryReportData = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const { type, fromDate, toDate, entity_type, category, vulnerability, district, state, status } = req.query;
    
    // We append time for accurate timestamp comparison just like the original logic if needed,
    // but our new functions accept `date`.
    const fDate = fromDate ? String(fromDate) : null;
    const tDate = toDate ? String(toDate) : null;
    const pEntity = entity_type ? String(entity_type) : null;
    const pCategory = category ? String(category) : null;
    const pVulnerability = vulnerability ? String(vulnerability) : null;
    const pDistrict = district ? String(district) : null;
    const pState = state ? String(state) : null;
    const pStatus = status ? String(status) : null;

    connection = await pool.connect();

    switch (type) {
      case 'individual-report': {
        const dbRes = await connection.query(
          `SELECT * FROM public.fn_get_ben_individual_report($1, $2)`,
          [fDate, tDate]
        );
        res.status(HttpStatusCodes.OK).json({ success: true, data: dbRes.rows });
        break;
      }
      
      case 'organization-report': {
        const dbRes = await connection.query(
          `SELECT * FROM public.fn_get_ben_organization_report($1, $2)`,
          [fDate, tDate]
        );
        res.status(HttpStatusCodes.OK).json({ success: true, data: dbRes.rows });
        break;
      }

      case 'new-registration-report': {
        // fn_get_ben_new_registration_report now filters by created_at
        const dbRes = await connection.query(
          `SELECT * FROM public.fn_get_ben_new_registration_report($1, $2, $3, $4, $5, $6, $7, $8)`,
          [fDate, tDate, pEntity, pCategory, pVulnerability, pDistrict, pState, pStatus]
        );
        res.status(HttpStatusCodes.OK).json({ success: true, data: dbRes.rows });
        break;
      }

      case 'program-enrollment-report': {
        const dbRes = await connection.query(
          `SELECT * FROM public.fn_get_ben_program_enrollment_report($1, $2, $3, $4, $5, $6, $7, $8)`,
          [fDate, tDate, pEntity, pCategory, pVulnerability, pDistrict, pState, pStatus]
        );
        res.status(HttpStatusCodes.OK).json({ success: true, data: dbRes.rows });
        break;
      }

      case 'benefit-distribution-report': {
        const dbRes = await connection.query(
          `SELECT * FROM public.fn_get_ben_benefit_distribution_report($1::date, $2::date, $3::varchar, $4::varchar, $5::varchar, $6::varchar, $7::varchar, $8::varchar)`,
          [fDate, tDate, pEntity, pCategory, pVulnerability, pDistrict, pState, pStatus]
        );
        res.status(HttpStatusCodes.OK).json({ success: true, data: dbRes.rows });
        break;
      }

      case 'benefit-history-report': {
        const dbRes = await connection.query(
          `SELECT * FROM public.fn_get_ben_benefit_history_report($1, $2, $3, $4, $5, $6, $7, $8)`,
          [fDate, tDate, pEntity, pCategory, pVulnerability, pDistrict, pState, pStatus]
        );
        res.status(HttpStatusCodes.OK).json({ success: true, data: dbRes.rows });
        break;
      }

      case 'monthly-distribution-report': {
        const dbRes = await connection.query(
          `SELECT * FROM public.fn_get_ben_monthly_distribution_report($1, $2, $3, $4, $5, $6, $7, $8)`,
          [fDate, tDate, pEntity, pCategory, pVulnerability, pDistrict, pState, pStatus]
        );
        res.status(HttpStatusCodes.OK).json({ success: true, data: dbRes.rows });
        break;
      }

      case 'item-wise-distribution-report': {
        const dbRes = await connection.query(
          `SELECT * FROM public.fn_get_ben_item_wise_distribution_report($1, $2, $3, $4, $5, $6, $7, $8)`,
          [fDate, tDate, pEntity, pCategory, pVulnerability, pDistrict, pState, pStatus]
        );
        res.status(HttpStatusCodes.OK).json({ success: true, data: dbRes.rows });
        break;
      }

      default:
        res.status(HttpStatusCodes.BAD_REQUEST).json({ success: false, message: 'Invalid report type' });
        break;
    }

  } catch (error: any) {
    logger.error("Error fetching beneficiary report data:", error);
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

export default {
  getBeneficiaryReportData,
};
