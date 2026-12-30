import { useEffect, useState } from "react";
import type {
  ProjectManagement,
  ReportsTabProps,
  ReportType,
} from "@/interface/projectManagementInterface";
import { formatCurrency, numberValue } from "../shared/ProjectFormComponents";
import { useProjectManagementStore } from "@/store/projectManagementStore";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import type { StockOut } from "@/interface/stockInterface";

const REPORT_TYPES = [
  { value: "financial", label: "Financial Report", icon: "mgc_bill_line" },
  { value: "progress", label: "Progress Report", icon: "mgc_chart_line" },
  { value: "stock", label: "Stock Utilization Report", icon: "mgc_box_3_line" },
  { value: "full", label: "Full Project Report", icon: "mgc_document_line" },
] as const;

const ReportsTab = ({ project }: ReportsTabProps) => {
  const [reportType, setReportType] = useState<ReportType>("");
  const [periodStart, setPeriodStart] = useState(
    project.start_date?.slice(0, 10) || "",
  );
  const [periodEnd, setPeriodEnd] = useState(
    project.end_date?.slice(0, 10) || "",
  );
  const [remarks, setRemarks] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [projectStockOut, setProjectStockOut] = useState<StockOut[]>([]);
  const [projectAssetOut, setProjectAssetOut] = useState<StockOut[]>([]);

  const { getProjectStockOut, getProjectAssetOut, generateReport, getProjectById } =
    useProjectManagementStore();

  // Fetch stock (consumable) and asset (non-consumable) issued to this project
  useEffect(() => {
    if (project.project_id) {
      getProjectStockOut(project.project_id).then(setProjectStockOut);
      getProjectAssetOut(project.project_id).then(setProjectAssetOut);
    }
  }, [project.project_id]);

  // Compute live stats from project data.
  // Use actual expenses sum as the authoritative "utilized" figure;
  // budget.utilized_amount only updates when an expense has a budget_id linked,
  // so expenses without a budget_id would otherwise never reduce the stat.
  const totalBudget = numberValue(project.budget);
  const utilized = (project.expenses || []).reduce(
    (s, e) => s + numberValue(e.amount),
    0,
  );
  const remaining = totalBudget - utilized;
  const budgetPct =
    totalBudget > 0 ? Math.round((utilized / totalBudget) * 100) : 0;

  const totalMilestones = (project.milestones || []).length;
  const completedMilestones = (project.milestones || []).filter(
    (m) => m.status === "completed",
  ).length;
  const milestonePct =
    totalMilestones > 0
      ? Math.round((completedMilestones / totalMilestones) * 100)
      : 0;

  const totalTasks = (project.tasks || []).length;
  const completedTasks = (project.tasks || []).filter(
    (t) => t.status === "completed",
  ).length;

  const totalStockValue = projectStockOut.reduce(
    (sum, s) => sum + numberValue(s.qty) * numberValue(s.unit_cost),
    0,
  );
  const totalAssetValue = projectAssetOut.reduce(
    (sum, s) => sum + numberValue(s.qty) * numberValue(s.unit_cost),
    0,
  );
  const totalStockAndAssetValue = totalStockValue + totalAssetValue;

  // Determine funding type from budgets
  const fundingType = (project.budgets || [])[0]?.fund_source_type || "General";

  const handleGenerate = async () => {
    if (!reportType || !project.project_id) return;
    setIsGenerating(true);
    try {
      const payload = {
        project_id: project.project_id,
        report_type: reportType,
        period_start: periodStart,
        period_end: periodEnd,
        remarks,
        funding_type: fundingType,
      };

      const result = await generateReport(payload);

      if (result) {
        const reportWindow = window.open("", "_blank");
        if (reportWindow) {
          const sanitizedHtml = result.html
            .replace(/<script[\s\S]*?<\/script>/gi, "")
            .replace(/on\w+\s*=/gi, "");
          reportWindow.document.write(sanitizedHtml);
          reportWindow.document.close();
          setTimeout(() => reportWindow.print(), 500);
        }

        if (project.project_id) {
          await getProjectById(project.project_id);
        }

        handleSuccessResponse("Report", "generated", null);
      }
    } catch (error) {
      handleErrorResponse("Report", "generate", error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-semibold">Reports</h3>
          <p className="text-sm text-slate-500 mt-1">
            Auto-generated from project data
          </p>
        </div>
      </div>

      {/* Live metric cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 rounded-lg p-4 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
              Total Allocated
            </p>
            <i className="mgc_wallet_line text-slate-400 text-lg" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {formatCurrency(totalBudget)}
          </p>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-300 uppercase tracking-wide">
              Utilized
            </p>
            <i className="mgc_pie_chart_line text-blue-500 text-lg" />
          </div>
          <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">
            {formatCurrency(utilized)}
          </p>
          <div className="mt-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                {budgetPct}% used
              </span>
            </div>
            <div className="w-full bg-blue-200 dark:bg-blue-900/40 rounded-full h-2">
              <div
                className="h-2 rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-300"
                style={{ width: `${budgetPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-lg p-4 border border-green-200 dark:border-green-800">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-medium text-green-700 dark:text-green-300 uppercase tracking-wide">
              Remaining
            </p>
            <i className="mgc_safe_line text-green-500 text-lg" />
          </div>
          <p className="text-2xl font-bold text-green-900 dark:text-green-100">
            {formatCurrency(remaining)}
          </p>
          <p className="text-xs text-green-600 dark:text-green-400 mt-2">
            {100 - budgetPct}% available
          </p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-medium text-purple-700 dark:text-purple-300 uppercase tracking-wide">
              Milestones
            </p>
            <i className="mgc_flag_4_line text-purple-500 text-lg" />
          </div>
          <p className="text-2xl font-bold text-purple-900 dark:text-purple-100">
            {completedMilestones} / {totalMilestones}
          </p>
          <div className="mt-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-purple-600 dark:text-purple-400 font-medium">
                {milestonePct}% complete
              </span>
            </div>
            <div className="w-full bg-purple-200 dark:bg-purple-900/40 rounded-full h-2">
              <div
                className="h-2 rounded-full bg-purple-600 dark:bg-purple-500 transition-all duration-300"
                style={{ width: `${milestonePct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Additional Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-slate-50 dark:bg-slate-800 rounded-lg px-4 py-3 border border-slate-200 dark:border-slate-700 flex items-center gap-3">
          <i className="mgc_task_2_line text-amber-500 text-xl" />
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tasks Completed
            </p>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {completedTasks} / {totalTasks}
              {totalTasks > 0 && (
                <span className="text-xs text-slate-500 ml-2">
                  ({Math.round((completedTasks / totalTasks) * 100)}%)
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800 rounded-lg px-4 py-3 border border-slate-200 dark:border-slate-700 flex items-center gap-3">
          <i className="mgc_group_line text-indigo-500 text-xl" />
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Team Members
            </p>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {(project.team || []).length} volunteers
            </p>
          </div>
        </div>

      </div>

      {/* Generate report card */}
      <div className="border dark:border-gray-700 rounded-lg p-5">
        <p className="font-medium text-sm mb-4 flex items-center gap-2">
          <i className="mgc_lightning_line text-primary" />
          Generate Report
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-xs font-medium mb-1">
              Report Type <span className="text-danger">*</span>
            </label>
            <select
              className="form-select w-full"
              value={reportType}
              onChange={(e) => setReportType(e.target.value as ReportType)}
            >
              <option value="">Select report type</option>
              {REPORT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            {reportType && (
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                <i
                  className={`${REPORT_TYPES.find((t) => t.value === reportType)?.icon} text-primary`}
                />
                {fundingType !== "General" && fundingType !== "FCRA" && (
                  <span className="text-primary font-medium">
                    ({fundingType} format)
                  </span>
                )}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Period Start
            </label>
            <input
              type="date"
              className="form-input w-full"
              value={periodStart}
              onChange={(e) => setPeriodStart(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Period End</label>
            <input
              type="date"
              className="form-input w-full"
              value={periodEnd}
              min={periodStart || undefined}
              onChange={(e) => setPeriodEnd(e.target.value)}
            />
            {periodStart && periodEnd && periodEnd < periodStart && (
              <p className="text-red-500 text-xs mt-1">Period end date cannot be before start date</p>
            )}
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-xs font-medium mb-1">
            Remarks (optional)
          </label>
          <textarea
            className="form-input w-full"
            rows={2}
            placeholder="Any additional notes..."
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
          />
        </div>

        {/* Live preview of what will be included */}
        {reportType && (
          <div className="space-y-4 mb-4">
            {/* Financial Report Preview */}
            {(reportType === "financial" || reportType === "full") && (
              <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4 border-l-4 border-primary">
                <div className="flex items-center gap-2 mb-3">
                  <i className="mgc_bill_line text-primary text-lg" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Financial Report Content
                  </p>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white dark:bg-slate-900 rounded p-2">
                      <p className="text-slate-500 mb-1">Total Budget</p>
                      <p className="font-semibold">
                        {formatCurrency(totalBudget)}
                      </p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 rounded p-2">
                      <p className="text-slate-500 mb-1">Utilized</p>
                      <p className="font-semibold text-primary">
                        {formatCurrency(utilized)} ({budgetPct}%)
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-slate-600 dark:text-slate-400 font-medium mb-1">
                      Budget Breakdown ({(project.budgets || []).length} lines):
                    </p>
                    <div className="space-y-1">
                      {(project.budgets || []).slice(0, 3).map((budgetLine, index) => (
                        <div
                          key={index}
                          className="flex justify-between text-xs bg-white dark:bg-slate-900 rounded px-2 py-1"
                        >
                          <span>{budgetLine.budget_category}</span>
                          <span className="font-medium">
                            {formatCurrency(budgetLine.allocated_amount)} (
                            {formatCurrency(budgetLine.utilized_amount)} used)
                          </span>
                        </div>
                      ))}
                      {(project.budgets || []).length > 3 && (
                        <p className="text-slate-400 text-xs">
                          + {(project.budgets || []).length - 3} more...
                        </p>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-slate-600 dark:text-slate-400 font-medium mb-1">
                      All Expenses ({(project.expenses || []).length} entries):
                    </p>
                    <p className="text-slate-500">
                      Date, Category, Amount, Payment Mode
                    </p>
                  </div>
                  {fundingType === "CSR" && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded p-2 border border-blue-200 dark:border-blue-800">
                      <p className="text-blue-800 dark:text-blue-300 font-medium">
                        CSR Report includes:
                      </p>
                      <ul className="text-blue-700 dark:text-blue-400 mt-1 space-y-0.5">
                        <li>✓ CSR Company Name</li>
                        <li>✓ CSR Approval Number</li>
                        <li>✓ Beneficiaries Count</li>
                      </ul>
                    </div>
                  )}
                  {fundingType === "Government" && (
                    <div className="bg-green-50 dark:bg-green-900/20 rounded p-2 border border-green-200 dark:border-green-800">
                      <p className="text-green-800 dark:text-green-300 font-medium">
                        Government Report includes:
                      </p>
                      <ul className="text-green-700 dark:text-green-400 mt-1 space-y-0.5">
                        <li>✓ Scheme Name</li>
                        <li>✓ Sanction Order Number</li>
                        <li>✓ UC (Utilization Certificate) Number</li>
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Stock Report Preview */}
            {(reportType === "stock" || reportType === "full") && (
              <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4 border-l-4 border-warning">
                <div className="flex items-center gap-2 mb-3">
                  <i className="mgc_box_3_line text-warning text-lg" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Stock Utilization Report Content
                  </p>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white dark:bg-slate-900 rounded p-2">
                      <p className="text-slate-500 mb-1">Consumable Items</p>
                      <p className="font-semibold">{projectStockOut.length}</p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 rounded p-2">
                      <p className="text-slate-500 mb-1">Non-Consumable Items</p>
                      <p className="font-semibold">{projectAssetOut.length}</p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 rounded p-2">
                      <p className="text-slate-500 mb-1">Consumable Value</p>
                      <p className="font-semibold text-warning">{formatCurrency(totalStockValue)}</p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 rounded p-2">
                      <p className="text-slate-500 mb-1">Non-Consumable Value</p>
                      <p className="font-semibold text-warning">{formatCurrency(totalAssetValue)}</p>
                    </div>
                  </div>
                  {(projectStockOut.length > 0 || projectAssetOut.length > 0) ? (
                    <div>
                      <p className="text-slate-600 dark:text-slate-400 font-medium mb-1">Sample Items:</p>
                      <div className="space-y-1">
                        {[...projectStockOut, ...projectAssetOut].slice(0, 3).map((stockItem, index) => (
                          <div
                            key={index}
                            className="flex justify-between text-xs bg-white dark:bg-slate-900 rounded px-2 py-1"
                          >
                            <span>{stockItem.item_name} × {stockItem.qty}</span>
                            <span className="font-medium">
                              {formatCurrency(
                                numberValue(stockItem.qty) * numberValue(stockItem.unit_cost),
                              )}
                            </span>
                          </div>
                        ))}
                        {(projectStockOut.length + projectAssetOut.length) > 3 && (
                          <p className="text-slate-400 text-xs">
                            + {projectStockOut.length + projectAssetOut.length - 3} more items...
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-slate-500 text-center py-2">
                      No stock issued to this project yet
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Progress Report Preview */}
            {(reportType === "progress" || reportType === "full") && (
              <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4 border-l-4 border-success">
                <div className="flex items-center gap-2 mb-3">
                  <i className="mgc_chart_line text-success text-lg" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Progress Report Content
                  </p>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-white dark:bg-slate-900 rounded p-2">
                      <p className="text-slate-500 mb-1">Milestones</p>
                      <p className="font-semibold">
                        {completedMilestones}/{totalMilestones} ({milestonePct}
                        %)
                      </p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 rounded p-2">
                      <p className="text-slate-500 mb-1">Tasks</p>
                      <p className="font-semibold">
                        {completedTasks}/{totalTasks}
                      </p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 rounded p-2">
                      <p className="text-slate-500 mb-1">Team Size</p>
                      <p className="font-semibold">
                        {(project.team || []).length}
                      </p>
                    </div>
                  </div>
                  <p className="text-slate-500">
                    Includes milestone status, task completion dates, and
                    overall progress %
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowPreview(!showPreview)}
              className="text-xs text-primary hover:underline flex items-center gap-1"
            >
              <i className={showPreview ? "mgc_up_line" : "mgc_down_line"} />
              {showPreview ? "Hide" : "Show"} detailed preview
            </button>

            {showPreview && (
              <div className="border dark:border-gray-700 rounded-lg overflow-hidden">
                <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2 border-b dark:border-gray-700">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Full Data Preview</p>
                </div>

                {/* All Expenses */}
                {(reportType === "financial" || reportType === "full") && (
                  <div className="p-4 border-b dark:border-gray-700">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2 flex items-center gap-1">
                      <i className="mgc_bill_line text-primary" /> All Expenses ({(project.expenses || []).length})
                    </p>
                    {(project.expenses || []).length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No expenses recorded</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800">
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">#</th>
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">Date</th>
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">Category</th>
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">Payment Mode</th>
                              <th className="text-right px-2 py-1.5 text-slate-500 font-medium">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {(project.expenses || []).map((exp, i) => (
                              <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                                <td className="px-2 py-1.5 text-slate-400">{i + 1}</td>
                                <td className="px-2 py-1.5">{exp.expense_date || "—"}</td>
                                <td className="px-2 py-1.5">{exp.expense_category || "—"}</td>
                                <td className="px-2 py-1.5">{exp.payment_mode || "—"}</td>
                                <td className="px-2 py-1.5 text-right font-medium">{formatCurrency(exp.amount)}</td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr className="bg-slate-50 dark:bg-slate-800 font-semibold">
                              <td colSpan={4} className="px-2 py-1.5 text-right text-slate-600 dark:text-slate-300">Total</td>
                              <td className="px-2 py-1.5 text-right text-primary">{formatCurrency(utilized)}</td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* All Milestones */}
                {(reportType === "progress" || reportType === "full") && (
                  <div className="p-4 border-b dark:border-gray-700">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2 flex items-center gap-1">
                      <i className="mgc_flag_4_line text-purple-500" /> All Milestones ({totalMilestones})
                    </p>
                    {totalMilestones === 0 ? (
                      <p className="text-xs text-slate-400 italic">No milestones defined</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800">
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">#</th>
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">Title</th>
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">Due Date</th>
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {(project.milestones || []).map((m, i) => (
                              <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                                <td className="px-2 py-1.5 text-slate-400">{i + 1}</td>
                                <td className="px-2 py-1.5">{m.milestone_title || "—"}</td>
                                <td className="px-2 py-1.5">{m.due_date || "—"}</td>
                                <td className="px-2 py-1.5">
                                  <span className={`inline-block px-2 py-0.5 rounded-full font-medium ${
                                    m.status === "completed" ? "bg-green-100 text-green-700" :
                                    m.status === "in_progress" ? "bg-blue-100 text-blue-700" :
                                    "bg-slate-100 text-slate-600"
                                  }`}>
                                    {m.status || "pending"}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* All Tasks */}
                {(reportType === "progress" || reportType === "full") && (
                  <div className="p-4 border-b dark:border-gray-700">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2 flex items-center gap-1">
                      <i className="mgc_task_2_line text-amber-500" /> All Tasks ({totalTasks})
                    </p>
                    {totalTasks === 0 ? (
                      <p className="text-xs text-slate-400 italic">No tasks defined</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800">
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">#</th>
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">Title</th>
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">Assigned To</th>
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">Due Date</th>
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">Priority</th>
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {(project.tasks || []).map((t, i) => (
                              <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                                <td className="px-2 py-1.5 text-slate-400">{i + 1}</td>
                                <td className="px-2 py-1.5">{t.task_title || "—"}</td>
                                <td className="px-2 py-1.5">{t.assignee_name || "—"}</td>
                                <td className="px-2 py-1.5">{t.due_date || "—"}</td>
                                <td className="px-2 py-1.5">
                                  <span className={`inline-block px-2 py-0.5 rounded-full font-medium ${
                                    t.priority === "high" ? "bg-red-100 text-red-700" :
                                    t.priority === "medium" ? "bg-yellow-100 text-yellow-700" :
                                    "bg-slate-100 text-slate-600"
                                  }`}>
                                    {t.priority || "low"}
                                  </span>
                                </td>
                                <td className="px-2 py-1.5">
                                  <span className={`inline-block px-2 py-0.5 rounded-full font-medium ${
                                    t.status === "completed" ? "bg-green-100 text-green-700" :
                                    t.status === "in_progress" ? "bg-blue-100 text-blue-700" :
                                    "bg-slate-100 text-slate-600"
                                  }`}>
                                    {t.status || "pending"}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* All Stock Items */}
                {(reportType === "stock" || reportType === "full") && (
                  <div className="p-4">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2 flex items-center gap-1">
                      <i className="mgc_box_3_line text-orange-500" /> All Stock Issued ({projectStockOut.length + projectAssetOut.length})
                    </p>
                    {(projectStockOut.length === 0 && projectAssetOut.length === 0) ? (
                      <p className="text-xs text-slate-400 italic">No stock issued to this project</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800">
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">#</th>
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">Item</th>
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">Type</th>
                              <th className="text-left px-2 py-1.5 text-slate-500 font-medium">Issue Date</th>
                              <th className="text-right px-2 py-1.5 text-slate-500 font-medium">Qty</th>
                              <th className="text-right px-2 py-1.5 text-slate-500 font-medium">Unit Cost</th>
                              <th className="text-right px-2 py-1.5 text-slate-500 font-medium">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {projectStockOut.map((s, i) => (
                              <tr key={`stock-${i}`} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                                <td className="px-2 py-1.5 text-slate-400">{i + 1}</td>
                                <td className="px-2 py-1.5">{s.item_name || "—"}</td>
                                <td className="px-2 py-1.5">
                                  <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">Consumable</span>
                                </td>
                                <td className="px-2 py-1.5">{s.issue_date || "—"}</td>
                                <td className="px-2 py-1.5 text-right">{s.qty}</td>
                                <td className="px-2 py-1.5 text-right">{formatCurrency(s.unit_cost)}</td>
                                <td className="px-2 py-1.5 text-right font-medium">{formatCurrency(numberValue(s.qty) * numberValue(s.unit_cost))}</td>
                              </tr>
                            ))}
                            {projectAssetOut.map((s, i) => (
                              <tr key={`asset-${i}`} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                                <td className="px-2 py-1.5 text-slate-400">{projectStockOut.length + i + 1}</td>
                                <td className="px-2 py-1.5">{s.item_name || "—"}</td>
                                <td className="px-2 py-1.5">
                                  <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700">Non-Consumable</span>
                                </td>
                                <td className="px-2 py-1.5">{s.issue_date || "—"}</td>
                                <td className="px-2 py-1.5 text-right">{s.qty}</td>
                                <td className="px-2 py-1.5 text-right">{formatCurrency(s.unit_cost)}</td>
                                <td className="px-2 py-1.5 text-right font-medium">{formatCurrency(numberValue(s.qty) * numberValue(s.unit_cost))}</td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr className="bg-slate-50 dark:bg-slate-800 font-semibold">
                              <td colSpan={6} className="px-2 py-1.5 text-right text-slate-600 dark:text-slate-300">Total Stock Value</td>
                              <td className="px-2 py-1.5 text-right text-warning">{formatCurrency(totalStockAndAssetValue)}</td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleGenerate}
            disabled={!reportType || isGenerating}
            className="btn bg-primary/20 text-sm font-medium text-primary hover:text-white hover:bg-primary disabled:opacity-40"
          >
            <i className="mgc_download_2_line me-2" />
            {isGenerating ? "Generating..." : "Generate & Download PDF"}
          </button>
        </div>
      </div>


    </div>
  );
};

export default ReportsTab;
