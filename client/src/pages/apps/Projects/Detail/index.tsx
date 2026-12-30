import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../../components";
import { useProjectManagementStore } from "@/store/projectManagementStore";
import {
  formatCurrency,
  numberValue,
  statusBadgeClass,
  InfoCard,
  StatBadge,
  BudgetBar,
  EmptyState,
  statusLabel,
  memberStatusBadge,
} from "../components/shared/ProjectFormComponents";
import type {
  ProjectBudget,
  ProjectExpense,
  ProjectTeamMember,
  ProjectMilestone,
  ProjectTask,
} from "@/interface/projectManagementInterface";

import useModuleAccess from "@/hooks/useModuleAccess";

const tabs = [
  { id: 0, label: "Overview", icon: "mgc_file_info_line" },
  { id: 1, label: "Team", icon: "mgc_group_line" },
  { id: 3, label: "Expenses", icon: "mgc_bill_line" },
  { id: 4, label: "Tasks", icon: "mgc_task_line" },
];

/* ── tiny read-only helpers ── */
const Field = ({ label, value }: { label: string; value?: any }) => (
  <div>
    <p className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-0.5">
      {label}
    </p>
    <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
      {value || "—"}
    </p>
  </div>
);

const milestoneStatusColor = (s?: string) => {
  switch (s) {
    case "completed":
      return "bg-success/15 text-success";
    case "in_progress":
      return "bg-info/15 text-info";
    case "delayed":
      return "bg-danger/15 text-danger";
    default:
      return "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300";
  }
};

const taskPriorityColor = (p?: string) => {
  switch (p) {
    case "high":
      return "bg-danger/15 text-danger";
    case "medium":
      return "bg-warning/15 text-warning";
    default:
      return "bg-success/15 text-success";
  }
};

const ProjectsDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { selectedProject, loading, getProjectById } =
    useProjectManagementStore();
  const [currentTab, setCurrentTab] = useState(0);

  useEffect(() => {
    if (id) getProjectById(id);
  }, [id]);

  if (loading || !selectedProject) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Preloader />
      </div>
    );
  }

  const project = selectedProject;
  const budgets = project.budgets || [];
  const expenses = project.expenses || [];
  const team = project.team || [];
  const milestones = project.milestones || [];
  const tasks = project.tasks || [];

  const totalBudget = budgets.length > 0 
    ? budgets.reduce((s, b) => s + numberValue(b.allocated_amount), 0)
    : numberValue(project.budget);
  // Use actual expenses sum as the authoritative "utilized" figure.
  // budget.utilized_amount only updates when an expense has a budget_id set;
  // using expenses directly ensures the stat is always accurate.
  const totalExpenses = expenses.reduce((s, e) => s + numberValue(e.amount), 0);
  const totalUtilized = totalExpenses;
  const utilizationPct =
    totalBudget > 0 ? Math.round((totalUtilized / totalBudget) * 100) : 0;
  const pid = project.id || project.project_id;

  const completedMilestones = milestones.filter(
    (m) => m.status === "completed",
  ).length;
  const completedTasks = tasks.filter((t) => t.status === "completed").length;

  return (
    <>
      <PageBreadcrumb
        title="Project Detail"
        name="Project Detail"
        breadCrumbItems={["Apps", "Projects", "Detail"]}
      />

      {/* ── Hero Header ── */}
      <div className="mt-6 rounded-2xl bg-gradient-to-br from-primary/90 to-primary/60 p-6 text-white shadow-lg mb-6">
        <div className="flex flex-wrap justify-between items-start gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <span className="inline-flex rounded-full px-3 py-1 text-xs font-semibold bg-white/20 text-white">
                {statusLabel(project.project_status)}
              </span>
              {project.project_code && (
                <span className="text-xs text-white/70 font-mono">
                  {project.project_code}
                </span>
              )}
            </div>
            <h2 className="text-2xl font-bold truncate">
              {project.project_name}
            </h2>
            {project.description && (
              <p className="text-sm text-white/75 mt-2 line-clamp-2">
                {project.description}
              </p>
            )}
            <div className="flex flex-wrap gap-4 mt-4 text-sm text-white/80">
              {project.location && (
                <span className="flex items-center gap-1.5">
                  <i className="mgc_location_line" />
                  {[project.location, project.district, project.state]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              )}
              {project.start_date && (
                <span className="flex items-center gap-1.5">
                  <i className="mgc_calendar_line" />
                  {project.start_date} → {project.end_date || "Ongoing"}
                </span>
              )}
              {project.manager_name && (
                <span className="flex items-center gap-1.5">
                  <i className="mgc_user_2_line" />
                  {project.manager_name}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate("/apps/projects")}
              className="btn bg-white/20 hover:bg-white/30 text-white text-sm font-medium border border-white/30"
            >
              <i className="mgc_arrow_left_line me-2" /> Back
            </button>
          </div>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
        <StatBadge
          label="Total Budget"
          value={formatCurrency(totalBudget)}
          color="bg-primary/10 text-primary"
        />
        <StatBadge
          label="Utilized"
          value={formatCurrency(totalUtilized)}
          color="bg-warning/10 text-warning"
        />
        <StatBadge
          label="Total Expenses"
          value={formatCurrency(totalExpenses)}
          color="bg-danger/10 text-danger"
        />
        <StatBadge
          label="Team Members"
          value={team.length}
          color="bg-success/10 text-success"
        />
        <StatBadge
          label="Milestones"
          value={`${completedMilestones}/${milestones.length}`}
          color="bg-info/10 text-info"
        />
        <StatBadge
          label="Budget Used"
          value={`${utilizationPct}%`}
          color="bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
        />
      </div>

      {/* ── Tabbed Card ── */}
      <div className="card">
        {/* Tab Bar */}
        <div className="flex flex-wrap border-b dark:border-slate-700 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCurrentTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-4 text-sm font-medium transition relative whitespace-nowrap ${
                currentTab === tab.id
                  ? "text-primary border-b-2 border-primary"
                  : "text-slate-500 hover:text-primary"
              }`}
            >
              <i className={`${tab.icon} text-base`} />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {/* ── Tab 0: Overview ── */}
          {currentTab === 0 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <InfoCard
                  icon="mgc_folder_line"
                  label="Project Type"
                  value={project.type_name}
                  color="text-primary"
                  bg="bg-primary/10"
                />
                <InfoCard
                  icon="mgc_folder_star_line"
                  label="Category"
                  value={project.category_name}
                  color="text-info"
                  bg="bg-info/10"
                />
                <InfoCard
                  icon="mgc_user_2_line"
                  label="Project Manager"
                  value={project.manager_name}
                  color="text-success"
                  bg="bg-success/10"
                />
                <InfoCard
                  icon="mgc_calendar_line"
                  label="Start Date"
                  value={project.start_date}
                  color="text-warning"
                  bg="bg-warning/10"
                />
                <InfoCard
                  icon="mgc_calendar_2_line"
                  label="End Date"
                  value={project.end_date}
                  color="text-danger"
                  bg="bg-danger/10"
                />
                <InfoCard
                  icon="mgc_wallet_4_line"
                  label="Total Budget"
                  value={formatCurrency(project.budget)}
                  color="text-primary"
                  bg="bg-primary/10"
                />
                <InfoCard
                  icon="mgc_location_line"
                  label="Location"
                  value={project.location}
                  color="text-info"
                  bg="bg-info/10"
                />
                <InfoCard
                  icon="mgc_map_pin_2_line"
                  label="District / State"
                  value={[project.district, project.state]
                    .filter(Boolean)
                    .join(", ")}
                  color="text-success"
                  bg="bg-success/10"
                />
                <div className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                    <i className="mgc_check_circle_line text-xl text-slate-500" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">
                      Status
                    </p>
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusBadgeClass(project.project_status)}`}
                    >
                      {statusLabel(project.project_status)}
                    </span>
                  </div>
                </div>
              </div>

              {project.description && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-5 bg-slate-50 dark:bg-slate-800/50">
                  <p className="text-xs uppercase text-slate-500 tracking-wide mb-2 flex items-center gap-2">
                    <i className="mgc_document_line" /> Description
                  </p>
                  <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed">
                    {project.description}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ── Tab 1: Team ── */}
          {currentTab === 1 && (
            <>
              {team.length === 0 ? (
                <EmptyState
                  icon="mgc_group_line"
                  text="No team members assigned yet"
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {team.map((member: ProjectTeamMember, index: number) => (
                    <div
                      key={member.id || member.project_volunteer_id || index}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-white dark:bg-slate-800 flex items-start gap-4"
                    >
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-primary font-bold text-sm">
                        {(member.member_name || "V").charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                          {member.member_name || member.volunteer_id || "—"}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {member.role || "Volunteer"}
                        </p>
                        <div className="flex flex-wrap gap-2 mt-2">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${memberStatusBadge(member.status)}`}
                          >
                            {member.status || "active"}
                          </span>
                          {member.hours_logged && (
                            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                              <i className="mgc_time_line" />
                              {member.hours_logged}h
                            </span>
                          )}
                        </div>
                        {member.assigned_date && (
                          <p className="text-xs text-slate-400 mt-1">
                            <i className="mgc_calendar_line me-1" />
                            From {member.assigned_date}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ── Tab 2: Budget (Removed) ── */}

          {/* ── Tab 3: Expenses ── */}
          {currentTab === 3 && (
            <>
              {expenses.length === 0 ? (
                <EmptyState
                  icon="mgc_bill_line"
                  text="No expenses recorded yet"
                />
              ) : (
                <div className="space-y-4">
                  {/* Summary header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20 border border-red-100 dark:border-red-800/30 px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-danger/10 flex items-center justify-center">
                        <i className="mgc_bill_line text-danger text-lg" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Total Expenses</p>
                        <p className="text-xl font-bold text-danger">{formatCurrency(totalExpenses)}</p>
                      </div>
                    </div>
                    <span className="text-xs text-slate-500 bg-white dark:bg-slate-800 rounded-full px-3 py-1 border border-slate-200 dark:border-slate-700">
                      {expenses.length} {expenses.length === 1 ? "record" : "records"}
                    </span>
                  </div>

                  {expenses.map((expense: ProjectExpense, index: number) => (
                    <div
                      key={expense.id || expense.expense_id || index}
                      className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden shadow-sm hover:shadow-md transition-shadow"
                    >
                      {/* Card header */}
                      <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-slate-700/60">
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            expense.payment_mode === "Stock" ? "bg-warning/10" : "bg-danger/10"
                          }`}>
                            <i className={`text-base ${
                              expense.payment_mode === "Stock" ? "mgc_box_3_line text-warning" : "mgc_bill_line text-danger"
                            }`} />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800 dark:text-slate-100 text-sm">
                              {expense.expense_category || "Expense"}
                            </p>
                            {expense.description && (
                              <p className="text-xs text-slate-500 mt-0.5 max-w-md">
                                {expense.description}
                              </p>
                            )}
                            <div className="flex flex-wrap gap-2 mt-2">
                              <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                expense.fund_source === "General Fund"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                                  : "bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800"
                              }`}>
                                <i className={`text-xs ${expense.fund_source === "General Fund" ? "mgc_bank_card_line" : "mgc_projector_2_line"}`} />
                                {expense.fund_source || "Project Reserved Fund"}
                              </span>
                              {expense.payment_mode && (
                                <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                                  expense.payment_mode === "Stock"
                                    ? "bg-warning/10 text-warning"
                                    : expense.payment_mode === "Online"
                                    ? "bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400"
                                    : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                                }`}>
                                  <i className="mgc_transfer_3_line text-xs" />
                                  {expense.payment_mode}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-danger">{formatCurrency(expense.amount)}</p>
                          {expense.expense_date && (
                            <p className="text-xs text-slate-400 mt-0.5">
                              <i className="mgc_calendar_line me-1" />
                              {expense.expense_date}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Card detail grid */}
                      <div className="px-5 py-4">
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-3">
                          {expense.paid_to && (
                            <div>
                              <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-0.5 flex items-center gap-1">
                                <i className="mgc_user_3_line" /> Vendor / Paid To
                              </p>
                              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{expense.paid_to}</p>
                            </div>
                          )}
                          {expense.invoice_no && (
                            <div>
                              <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-0.5 flex items-center gap-1">
                                <i className="mgc_bill_line" /> Invoice No.
                              </p>
                              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{expense.invoice_no}</p>
                            </div>
                          )}
                          {expense.budget_category && (
                            <div>
                              <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-0.5 flex items-center gap-1">
                                <i className="mgc_wallet_4_line" /> Budget Line
                              </p>
                              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{expense.budget_category}</p>
                            </div>
                          )}
                          {expense.approved_by && (
                            <div>
                              <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-0.5 flex items-center gap-1">
                                <i className="mgc_check_circle_line" /> Approved By
                              </p>
                              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{expense.approved_by}</p>
                            </div>
                          )}
                        </div>
                        {expense.notes && (
                          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/60">
                            <p className="text-xs text-slate-400 uppercase tracking-wide mb-1 flex items-center gap-1">
                              <i className="mgc_document_line" /> Notes
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{expense.notes}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ── Tab 4: Tasks (formerly Milestones) ── */}
          {currentTab === 4 && (
            <>
              {milestones.length === 0 ? (
                <EmptyState
                  icon="mgc_task_line"
                  text="No tasks added yet"
                />
              ) : (
                <div className="space-y-3">
                  {/* progress summary */}
                  <div className="flex items-center gap-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 mb-2">
                    <i className="mgc_task_line text-2xl text-primary" />
                    <div className="flex-1">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-500">Completed</span>
                        <span className="font-medium">
                          {completedMilestones} / {milestones.length}
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5">
                        <div
                          className="h-1.5 rounded-full bg-success"
                          style={{
                            width:
                              milestones.length > 0
                                ? `${Math.round((completedMilestones / milestones.length) * 100)}%`
                                : "0%",
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {milestones.map((m: ProjectMilestone, index: number) => (
                    <div
                      key={m.id || m.milestone_id || index}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-white dark:bg-slate-800"
                    >
                      <div className="flex flex-wrap justify-between items-start gap-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0 text-xs font-bold text-slate-600 dark:text-slate-300 mt-0.5">
                            {m.sequence_no || index + 1}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800 dark:text-slate-100">
                              {m.milestone_title || "Task"}
                            </p>
                            {m.milestone_description && (
                              <p className="text-xs text-slate-500 mt-0.5">
                                {m.milestone_description}
                              </p>
                            )}
                            <div className="flex flex-wrap gap-4 mt-2">
                              {m.target_date && (
                                <Field
                                  label="Target Date"
                                  value={m.target_date}
                                />
                              )}
                              {m.completion_date && (
                                <Field
                                  label="Completed On"
                                  value={m.completion_date}
                                />
                              )}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold shrink-0 ${milestoneStatusColor(m.status)}`}
                        >
                          {statusLabel(m.status || "pending")}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ── Tab 5: Old Tasks (Removed) ── */}
        </div>
      </div>
    </>
  );
};

export default ProjectsDetail;
