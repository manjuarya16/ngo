import pool from "@src/db/db";
import { Request, Response } from "express";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";

const filterByOrg = (rows: any[], req: Request) => {
  const orgId = getActiveOrganizationId(req);
  if (orgId === null) return rows;
  return rows.filter(
    (r: any) =>
      r.organization_id === undefined ||
      r.organization_id === null ||
      Number(r.organization_id) === orgId,
  );
};

export class ReportService {
  async getProjectReports(req: Request, res: Response) {
    try {
      const { report_type, fy_start, fy_end, sub_type } = req.query;

      if (!report_type || !fy_start || !fy_end) {
        return res.status(400).json({ error: "Missing required parameters" });
      }

      const params: any[] = [fy_start, fy_end];
      const subTypeStr = Array.isArray(sub_type) ? sub_type[0] : (sub_type ? String(sub_type) : "All");
      let fnName = "";
      const reportTypeStr = Array.isArray(report_type)
        ? report_type[0]
        : String(report_type);

      switch (reportTypeStr) {
        case "project_register":
          fnName = "rpt_project_register";
          break;
        case "projects_status":
          fnName = "rpt_projects_status";
          break;
        case "projects_type":
          fnName = "rpt_projects_type";
          break;
        case "projects_category":
          fnName = "rpt_projects_category";
          break;
        case "active_projects":
          fnName = "rpt_active_projects";
          break;
        case "project_team_allocation":
          fnName = "rpt_project_team_allocation";
          break;
        case "project_expense":
          fnName = "rpt_project_expense";
          break;
        case "expense_category":
          fnName = "rpt_expense_category";
          break;
        case "milestone_progress":
          fnName = "rpt_milestone_progress";
          break;
        case "project_beneficiary":
          fnName = "rpt_project_beneficiary";
          break;
        case "project_stock_issue":
          fnName = "rpt_project_stock_issue";
          break;
        case "stock_consumption":
          fnName = "rpt_stock_consumption";
          break;
        case "project_document":
          fnName = "rpt_project_document";
          break;
        case "project_monetary_utilization":
          fnName = "rpt_project_monetary_utilization";
          params.push(subTypeStr);
          break;
        case "project_stock_utilization":
          fnName = "rpt_project_stock_utilization";
          params.push(subTypeStr);
          break;
        default:
          return res.status(400).json({ error: "Invalid report_type" });
      }

      const hasSubType = reportTypeStr === "project_monetary_utilization" || reportTypeStr === "project_stock_utilization";
      const orgId = getActiveOrganizationId(req);
      params.push(orgId);
      const result = await pool.query(
        hasSubType
          ? `SELECT * FROM public.${fnName}($1::date, $2::date, $3::varchar, $4::bigint)`
          : `SELECT * FROM public.${fnName}($1::date, $2::date, $3::bigint)`,
        params,
      );
      return res.status(200).json(filterByOrg(result.rows, req));
    } catch (error: any) {
      if (error.code === "42P01" || error.code === "42883") {
        return res.status(200).json([]);
      }
      console.error("Error generating project report:", error);
      return res.status(500).json({ error: "Internal Server Error" });
    }
  }

  async getDonationReports(req: Request, res: Response) {
    try {
      const { report_type, fy_start, fy_end } = req.query;

      if (!report_type || !fy_start || !fy_end) {
        return res.status(400).json({ error: "Missing required parameters" });
      }

      const params: any[] = [fy_start, fy_end];
      let fnName = "";
      const reportTypeStr = Array.isArray(report_type)
        ? report_type[0]
        : String(report_type);

      switch (reportTypeStr) {
        case "donor_register":
          fnName = "rpt_donor_register";
          break;
        case "donation_collection":
          fnName = "rpt_donation_collection";
          break;
        case "latest_payments":
          fnName = "rpt_latest_payments";
          break;
        case "donation_type_summary":
          fnName = "rpt_donation_type_summary";
          break;
        case "in_kind_donations":
          fnName = "rpt_in_kind_donations";
          break;
        case "donation_category":
          fnName = "rpt_donation_category";
          break;
        case "bank_collection":
          fnName = "rpt_bank_collection";
          break;
        case "cash_book":
          fnName = "rpt_cash_book";
          break;
        case "donation_ledger":
          fnName = "rpt_donation_ledger";
          break;
        case "payment_status":
          fnName = "rpt_payment_status";
          break;
        case "donor_contribution":
          fnName = "rpt_donor_contribution";
          break;
        case "top_donors":
          fnName = "rpt_top_donors";
          break;
        case "repeat_donors":
          fnName = "rpt_repeat_donors";
          break;
        case "80g_tax":
          fnName = "rpt_80g_tax";
          break;
        case "fcra_donation":
          fnName = "rpt_fcra_donation";
          break;
        default:
          return res.status(400).json({ error: "Invalid report_type" });
      }

      const orgId = getActiveOrganizationId(req);
      params.push(orgId);
      const result = await pool.query(
        `SELECT * FROM public.${fnName}($1::date, $2::date, $3::bigint)`,
        params,
      );
      return res.status(200).json(filterByOrg(result.rows, req));
    } catch (error: any) {
      if (error.code === "42P01" || error.code === "42883") {
        return res.status(200).json([]);
      }
      console.error("Error generating donation report:", error);
      return res.status(500).json({ error: "Internal Server Error" });
    }
  }

  async getAssetReports(req: Request, res: Response) {
    try {
      const { report_type, fy_start, fy_end } = req.query;

      if (!report_type || !fy_start || !fy_end) {
        return res.status(400).json({ error: "Missing required parameters" });
      }

      const params: any[] = [fy_start, fy_end];
      let fnName = "";
      const reportTypeStr = Array.isArray(report_type)
        ? report_type[0]
        : String(report_type);

      switch (reportTypeStr) {
        case "asset_register":
          fnName = "rpt_asset_register";
          break;
        case "asset_category":
          fnName = "rpt_asset_category";
          break;
        case "asset_movement":
          fnName = "rpt_asset_movement";
          break;
        case "asset_purchase":
          fnName = "rpt_asset_purchase";
          break;
        case "asset_maintenance":
          fnName = "rpt_asset_maintenance";
          break;
        case "asset_disposal":
          fnName = "rpt_asset_disposal";
          break;
        default:
          return res.status(400).json({ error: "Invalid report_type" });
      }

      const orgId = getActiveOrganizationId(req);
      params.push(orgId);
      const result = await pool.query(
        `SELECT * FROM public.${fnName}($1::date, $2::date, $3::bigint)`,
        params,
      );
      return res.status(200).json(filterByOrg(result.rows, req));
    } catch (error: any) {
      if (error.code === "42P01" || error.code === "42883") {
        return res.status(200).json([]);
      }
      console.error("Error generating asset report:", error);
      return res.status(500).json({ error: "Internal Server Error" });
    }
  }

  async getAttendanceReports(req: Request, res: Response) {
    try {
      const { report_type, fy_start, fy_end, user_id } = req.query;
      const orgId = getActiveOrganizationId(req);

      if (!report_type || !fy_start || !fy_end) {
        return res.status(400).json({ error: "Missing required parameters" });
      }

      const userId = user_id ? Number(user_id) : null;
      const params: any[] = [fy_start, fy_end, userId, orgId];
      let fnName = "";
      const reportTypeStr = Array.isArray(report_type)
        ? report_type[0]
        : String(report_type);

      switch (reportTypeStr) {
        case "attendance_daily":
          fnName = "rpt_attendance_daily";
          break;
        case "attendance_monthly_summary":
          fnName = "rpt_attendance_monthly_summary";
          break;
        case "attendance_late_early":
          fnName = "rpt_attendance_late_early";
          break;
        case "attendance_leave_balance":
          fnName = "rpt_attendance_leave_balance";
          break;
        default:
          return res.status(400).json({ error: "Invalid report_type" });
      }

      // Auto-fill absent days for the current month so that the reports are accurate up to today
      const now = new Date();
      await pool.query(`SELECT public.fn_autofill_absent_days($1, $2, $3)`, [
        orgId,
        now.getMonth() + 1,
        now.getFullYear(),
      ]);

      const result = await pool.query(
        `SELECT * FROM public.${fnName}($1::date, $2::date, $3::bigint, $4::bigint)`,
        params,
      );
      return res.status(200).json(result.rows);
    } catch (error: any) {
      if (error.code === "42P01" || error.code === "42883") {
        return res.status(200).json([]);
      }
      console.error("Error generating attendance report:", error);
      return res.status(500).json({ error: "Internal Server Error" });
    }
  }

  async getVolunteerReports(req: Request, res: Response) {
    try {
      const { from, to } = req.query;
      const orgId = getActiveOrganizationId(req);
      if (!from || !to) return res.status(400).json({ error: "Missing from/to" });
      const params: any[] = [from, to, orgId];
      const result = await pool.query(`SELECT * FROM public.rpt_volunteer_report($1::date, $2::date, $3::bigint)`, params);
      return res.status(200).json(result.rows);
    } catch (error: any) {
      if (error.code === '42P01' || error.code === '42883') {
        return res.status(200).json([]);
      }
      console.error("Error generating volunteer report:", error);
      return res.status(500).json({ error: "Internal Server Error" });
    }
  }

  async getSalaryReports(req: Request, res: Response) {
    try {
      const { report_type, salary_month, user_id } = req.query;
      const orgId = getActiveOrganizationId(req);

      if (!report_type) {
        return res.status(400).json({ error: "Missing report_type parameter" });
      }

      const userId = user_id ? Number(user_id) : null;
      const salaryMonthStr = salary_month ? String(salary_month) : null;
      const params: any[] = [salaryMonthStr, userId, orgId];

      let fnName = "";
      const reportTypeStr = Array.isArray(report_type)
        ? report_type[0]
        : String(report_type);

      switch (reportTypeStr) {
        case "salary_disbursement":
          fnName = "rpt_salary_disbursement";
          break;
        case "salary_monthly_summary":
          fnName = "rpt_salary_monthly_summary";
          break;
        case "salary_deductions":
          fnName = "rpt_salary_deductions";
          break;
        default:
          return res.status(400).json({ error: "Invalid report_type" });
      }

      const result = await pool.query(
        `SELECT * FROM public.${fnName}($1::varchar, $2::bigint, $3::bigint)`,
        params,
      );
      return res.status(200).json(result.rows);
    } catch (error: any) {
      if (error.code === "42P01" || error.code === "42883") {
        return res.status(200).json([]);
      }
      console.error("Error generating salary report:", error);
      return res.status(500).json({ error: "Internal Server Error" });
    }
  }
}

export default new ReportService();
