import path from "path";
import ejs from "ejs";
import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";
import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import type { ReportData } from "@src/interfaces/projectManagementInterface";

const logger = pino();

const TEMPLATES_DIR = path.join(__dirname, "../views/reports");

const renderTemplate = (templateName: string, data: Record<string, unknown>): Promise<string> =>
  ejs.renderFile(path.join(TEMPLATES_DIR, `${templateName}.ejs`), data);

const generateReport = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const { project_id, report_type, period_start, period_end, remarks, funding_type } =
      req.body as ReportData;

    if (!project_id || !report_type) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "project_id and report_type are required",
      });
      return;
    }

    connection = await pool.connect();

    const dataResult = await connection.query(
      "SELECT public.fn_get_project_report_data($1) AS data",
      [project_id],
    );

    if (!dataResult.rows[0]?.data) {
      res.status(HttpStatusCodes.NOT_FOUND).json({ success: false, message: "Project not found" });
      return;
    }

    const { project, budgets, expenses, stockIssued, milestones, tasks, team } =
      dataResult.rows[0].data;

    const generatedAt = new Date().toLocaleString("en-IN");

    const totalAllocated = Number(project.budget || 0);
    const totalUtilized = (expenses as any[]).reduce(
      (sum: number, e: any) => sum + Number(e.amount || 0), 0,
    );
    const utilizationPct =
      totalAllocated > 0 ? ((totalUtilized / totalAllocated) * 100).toFixed(2) : 0;
    const totalStockValue = (stockIssued as any[]).reduce(
      (sum: number, s: any) => sum + Number(s.qty || 0) * Number(s.unit_cost || 0), 0,
    );

    const completedMilestones = (milestones as any[]).filter((m: any) => m.status === "completed").length;
    const totalMilestones = (milestones as any[]).length;
    const milestonePct =
      totalMilestones > 0 ? ((completedMilestones / totalMilestones) * 100).toFixed(1) : 0;

    const completedTasks = (tasks as any[]).filter((t: any) => t.status === "completed").length;
    const totalTasks = (tasks as any[]).length;
    const taskPct = totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(1) : 0;

    const templateData = {
      project, budgets, expenses, stockIssued, milestones, tasks, team,
      fundingType: funding_type,
      periodStart: period_start,
      periodEnd: period_end,
      generatedAt,
      totalAllocated, totalUtilized, utilizationPct, totalStockValue,
      completedMilestones, totalMilestones, milestonePct,
      completedTasks, totalTasks, taskPct,
    };

    let htmlContent: string;
    if (report_type === "full") {
      const [financial, progress, stock] = await Promise.all([
        renderTemplate("financial", templateData),
        renderTemplate("progress", templateData),
        renderTemplate("stock", templateData),
      ]);
      htmlContent =
        financial +
        "<div style='page-break-after:always;'></div>" +
        progress +
        "<div style='page-break-after:always;'></div>" +
        stock;
    } else {
      htmlContent = await renderTemplate(report_type, templateData);
    }

    // Map frontend report types to values accepted by the project_reports_report_type_check
    // DB constraint: ('progress', 'financial', 'impact', 'closure', 'other').
    // 'stock' and 'full' are internal template names only; store them as 'other'.
    const DB_REPORT_TYPE_MAP: Record<string, string> = {
      financial: "financial",
      progress: "progress",
      stock: "other",
      full: "other",
      impact: "impact",
      closure: "closure",
    };
    const dbReportType = DB_REPORT_TYPE_MAP[report_type] ?? "other";

    const reportTypeLabel: Record<string, string> = {
      financial: "Financial",
      progress: "Progress",
      stock: "Stock Utilization",
      full: "Full Project",
    };
    const reportTitle = `${reportTypeLabel[report_type] ?? report_type.charAt(0).toUpperCase() + report_type.slice(1)} Report - ${new Date().toLocaleDateString("en-IN")}`;

    await connection.query(
      "SELECT public.fn_save_project_report($1, $2, $3, $4, $5, $6)",
      [
        project_id,
        reportTitle,
        dbReportType,
        period_start || project.start_date,
        period_end || project.end_date,
        remarks || "Auto-generated report",
      ],
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: { html: htmlContent, report_title: reportTitle, report_type },
      message: "Report generated successfully",
    });
  } catch (error) {
    logger.error({ error }, "Error generating report");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to generate report: " + (error as Error).message,
    });
  } finally {
    connection?.release();
  }
};

export default { generateReport };
