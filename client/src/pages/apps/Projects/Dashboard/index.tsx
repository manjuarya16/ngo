import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import ReactApexChart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { PageBreadcrumb } from "@/components";
import { useProjectsDashboardStore } from "@/store/projectsDashboardStore";
import type {
  ProjectsDashboardBudgetCategory,
  ProjectsDashboardBudgetProject,
  ProjectsDashboardExpense,
  ProjectsDashboardItem,
  ProjectsDashboardMonthItem,
  ProjectsDashboardProgram,
  ProjectsDashboardRegisterItem,
} from "@/interface/dashboardInterface";
import "./projectsDashboard.css";

const CHART = {
  ink:   "#2457C5",
  gold:  "#D08A18",
  sage:  "#1A9B5F",
  brick: "#D14C45",
  plum:  "#6456D6",
  teal:  "#0C8A87",
  slate: "#7C8CA5",
  line:  "#D9E3F0",
};

const toNumber = (value: unknown) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const fmtNumber = (value: unknown) => toNumber(value).toLocaleString("en-IN");

const fmtCurrency = (value: unknown) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(toNumber(value));

const fmtDate = (value?: string | null) => {
  if (!value) return "-";
  try {
    return new Date(value).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return value;
  }
};

const displayLabel = (value?: string | null) =>
  (value || "-").replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

const statusClass = (status?: string | null) => {
  const normalized = (status ?? "").toLowerCase();
  if (["active", "completed", "open", "success"].includes(normalized)) return "on";
  if (normalized.includes("hold") || normalized.includes("progress") || normalized.includes("near")) return "warn";
  if (["closed", "cancelled", "inactive", "delayed"].includes(normalized)) return "off";
  return "neutral";
};

const baseChartOptions = (extra?: ApexOptions): ApexOptions => ({
  chart: {
    fontFamily: "Inter, sans-serif",
    toolbar: { show: false },
    foreColor: CHART.slate,
  },
  dataLabels: { enabled: false },
  grid: { borderColor: CHART.line, strokeDashArray: 4 },
  legend: { labels: { colors: CHART.slate } },
  tooltip: {
    theme: "light",
    style: { fontSize: "12px" },
  },
  ...extra,
});

const KpiCard = ({
  label,
  value,
  note,
  accent = "ink",
  noteTone,
}: {
  label: string;
  value: string;
  note: string;
  accent?: "ink" | "gold" | "sage" | "brick" | "plum";
  noteTone?: "good" | "warn";
}) => (
  <div className={`pr-kpi accent-${accent}`}>
    <p className="pr-kpi-label">{label}</p>
    <p className="pr-kpi-value">{value}</p>
    <p className={`pr-kpi-note ${noteTone ?? ""}`}>{note}</p>
  </div>
);

const Stamp = ({
  children,
  tone = "neutral",
}: {
  children: string;
  tone?: "on" | "warn" | "off" | "neutral" | "scenario";
}) => <span className={`pr-stamp ${tone}`}>{children}</span>;

const Panel = ({
  title,
  sub,
  stamp,
  children,
}: {
  title: string;
  sub?: string;
  stamp?: ReactNode;
  children: ReactNode;
}) => (
  <div className="pr-panel">
    <div className="pr-panel-header">
      <div>
        <h3 className="pr-panel-title">{title}</h3>
        {sub && <p className="pr-panel-sub">{sub}</p>}
      </div>
      {stamp}
    </div>
    {children}
  </div>
);

const SectionHead = ({ eyebrow, title, desc }: { eyebrow: string; title: string; desc: string }) => (
  <div className="mb-4">
    <p className="pr-section-eyebrow mb-1">{eyebrow}</p>
    <h2 className="pr-section-title mb-1">{title}</h2>
    <p className="pr-section-desc mb-4">{desc}</p>
  </div>
);

const LoadingBlock = () => <div className="pr-loading" />;

const ProjectsDashboard = () => {
  const navigate = useNavigate();
  const { data, loading, error, getProjectsDashboard } = useProjectsDashboardStore();

  useEffect(() => {
    void getProjectsDashboard();
  }, [getProjectsDashboard]);

  const kpi = data?.kpi;
  const byStatus: ProjectsDashboardItem[] = data?.by_status ?? [];
  const byType: ProjectsDashboardItem[] = data?.by_type ?? [];
  const byCategory: ProjectsDashboardItem[] = data?.by_category ?? [];
  const budgetByProject: ProjectsDashboardBudgetProject[] = data?.budget_by_project ?? [];
  const budgetByCategory: ProjectsDashboardBudgetCategory[] = data?.budget_by_category ?? [];
  const expenseByMonth: ProjectsDashboardMonthItem[] = data?.expense_by_month ?? [];
  const milestoneStatus: ProjectsDashboardItem[] = data?.milestone_status ?? [];
  const taskStatus: ProjectsDashboardItem[] = data?.task_status ?? [];
  const projectRegister: ProjectsDashboardRegisterItem[] = data?.project_register ?? [];
  const activePrograms: ProjectsDashboardProgram[] = data?.active_programs ?? [];
  const recentExpenses: ProjectsDashboardExpense[] = data?.recent_expenses ?? [];

  const budgetUtilizationPct =
    toNumber(kpi?.budget_allocated) > 0
      ? Math.round((toNumber(kpi?.budget_utilized) / toNumber(kpi?.budget_allocated)) * 100)
      : 0;

  const budgetProjectChart = useMemo<ApexOptions>(
    () => {
      const len = budgetByProject.length;
      return baseChartOptions({
        colors: [CHART.gold, CHART.brick],
        chart: { type: "bar" },
        plotOptions: {
          bar: {
            borderRadius: 4,
            horizontal: false, // ALWAYS vertical
            columnWidth: len <= 2 ? "20%" : len <= 4 ? "40%" : "60%",
            dataLabels: { position: "top" },
          },
        },
        dataLabels: {
          enabled: true,
          formatter: (val: number) => {
            if (!val) return "0";
            if (val >= 100000) return (val / 100000).toFixed(1) + "L";
            if (val >= 1000) return (val / 1000).toFixed(0) + "k";
            return val.toString();
          },
          style: { fontSize: "10px", colors: ["#334155"] },
          offsetY: -15,
        },
        xaxis: {
          categories: budgetByProject.map((item: any) => item.project_name || item.label || "Project"),
          labels: { rotate: -45, trim: true, hideOverlappingLabels: false, style: { fontSize: "11px" } },
        },
        yaxis: {
          labels: {
            formatter: (value) => fmtCurrency(value),
            style: { fontSize: "11px" },
          },
        },
        tooltip: { y: { formatter: (value) => fmtCurrency(value) } },
        legend: { position: "bottom" },
      });
    },
    [budgetByProject],
  );

  const statusChart = useMemo<ApexOptions>(
    () =>
      baseChartOptions({
        labels: byStatus.map((item) => displayLabel(item.label)),
        colors: [CHART.sage, CHART.gold, CHART.plum, CHART.brick, CHART.slate],
        plotOptions: { pie: { donut: { size: "62%" } } },
        legend: { position: "bottom", labels: { colors: CHART.slate } },
        tooltip: {
          y: {
            formatter: (_value: number, opts?: { seriesIndex?: number }) => {
              const item = byStatus[opts?.seriesIndex ?? 0];
              return `${fmtNumber(item?.count ?? 0)} projects (${fmtCurrency(item?.amount ?? 0)})`;
            },
          },
        },
      }),
    [byStatus],
  );

  const milestoneChart = useMemo<ApexOptions>(
    () =>
      baseChartOptions({
        labels: milestoneStatus.map((item) => displayLabel(item.label)),
        colors: [CHART.sage, CHART.gold, CHART.slate, CHART.brick, CHART.plum],
        plotOptions: { pie: { donut: { size: "62%" } } },
        legend: { position: "bottom", labels: { colors: CHART.slate } },
        tooltip: { y: { formatter: (value) => `${fmtNumber(value)} milestones` } },
      }),
    [milestoneStatus],
  );

  const typeChart = useMemo<ApexOptions>(
    () =>
      baseChartOptions({
        colors: [CHART.gold, CHART.sage, CHART.plum, CHART.brick, CHART.slate, CHART.ink],
        plotOptions: { bar: { borderRadius: 2, horizontal: true, distributed: true, barHeight: "56%" } },
        xaxis: {
          categories: byType.map((item) => item.label),
          labels: { formatter: (value) => fmtNumber(value) },
        },
        yaxis: { labels: { maxWidth: 170 } },
        legend: { show: false },
        tooltip: {
          y: {
            formatter: (value: number, opts?: { dataPointIndex?: number }) => {
              const item = byType[opts?.dataPointIndex ?? 0];
              return `${fmtNumber(value)} projects (${fmtCurrency(item?.amount ?? 0)})`;
            },
          },
        },
      }),
    [byType],
  );

  const categoryChart = useMemo<ApexOptions>(
    () =>
      baseChartOptions({
        labels: byCategory.map((item) => item.label),
        colors: [CHART.sage, CHART.gold, CHART.plum, CHART.brick, CHART.slate, CHART.ink],
        plotOptions: { pie: { donut: { size: "62%" } } },
        legend: { position: "bottom", labels: { colors: CHART.slate } },
        tooltip: {
          y: {
            formatter: (_value: number, opts?: { seriesIndex?: number }) => {
              const item = byCategory[opts?.seriesIndex ?? 0];
              return `${fmtNumber(item?.count ?? 0)} projects (${fmtCurrency(item?.amount ?? 0)})`;
            },
          },
        },
      }),
    [byCategory],
  );

  const budgetCategoryChartHeight = Math.max(280, budgetByCategory.length * 42);
  const budgetCategoryChart = useMemo<ApexOptions>(
    () =>
      baseChartOptions({
        colors: [CHART.brick],
        plotOptions: { bar: { borderRadius: 2, horizontal: true, barHeight: "54%" } },
        xaxis: {
          categories: budgetByCategory.map((item) => item.label),
          labels: { formatter: (value) => fmtCurrency(value) },
        },
        yaxis: { labels: { maxWidth: 180 } },
        tooltip: { y: { formatter: (value) => fmtCurrency(value) } },
      }),
    [budgetByCategory],
  );

  const expenseMonthChart = useMemo<ApexOptions>(
    () =>
      baseChartOptions({
        colors: [CHART.brick, CHART.plum],
        stroke: { curve: "smooth", width: [0, 3] },
        chart: {
          fontFamily: "Inter, sans-serif",
          toolbar: { show: false },
          foreColor: CHART.slate,
          type: "bar",
        },
        xaxis: {
          categories: expenseByMonth.map((row) => row.month),
          labels: {
            rotate: -45,
            rotateAlways: true,
            hideOverlappingLabels: false,
            style: {
              fontSize: "10px",
            },
          },
        },
        yaxis: [
          { seriesName: "Expense", title: { text: "Amount" }, labels: { formatter: (value) => fmtCurrency(value) } },
          { seriesName: "Entries", opposite: true, title: { text: "Entries" }, labels: { formatter: (value) => fmtNumber(value) } },
        ],
        tooltip: {
          shared: true,
          intersect: false,
          y: {
            formatter: (value: number, opts?: { seriesIndex?: number }) =>
              (opts?.seriesIndex ?? 0) === 0 ? fmtCurrency(value) : `${fmtNumber(value)} entries`,
          },
        },
      }),
    [expenseByMonth],
  );

  const taskChart = useMemo<ApexOptions>(
    () =>
      baseChartOptions({
        labels: taskStatus.map((item) => displayLabel(item.label)),
        colors: [CHART.sage, CHART.gold, CHART.plum, CHART.slate, CHART.brick],
        plotOptions: { pie: { donut: { size: "62%" } } },
        legend: { position: "bottom", labels: { colors: CHART.slate } },
        tooltip: { y: { formatter: (value) => `${fmtNumber(value)} tasks` } },
      }),
    [taskStatus],
  );

  if (error) {
    return (
      <>
        <PageBreadcrumb
          title="Projects Dashboard"
          name="Projects Dashboard"
          breadCrumbItems={["Apps", "Projects", "Dashboard"]}
        />
        <div className="pr-page">
          <div className="pr-panel">
            <Stamp tone="off">Unable to load</Stamp>
            <p className="pr-error-title">Projects &amp; Programs dashboard</p>
            <p className="pr-panel-sub">{error}</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageBreadcrumb
        title="Projects Dashboard"
        name="Projects Dashboard"
        breadCrumbItems={["Apps", "Projects", "Dashboard"]}
      />

      <div className="pr-page">

        {/* Page header */}
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "16px" }}>
          <button className="pr-btn-ghost" onClick={() => navigate("/apps/projects")}>Back to projects</button>
        </div>

        {/* KPI ROW */}
        <div className="pr-kpi-row">
          {loading ? Array.from({ length: 5 }).map((_, i) => <LoadingBlock key={i} />) : (
            <>
              <KpiCard accent="gold"  label="Total sanctioned"  value={fmtCurrency(kpi?.total_sanctioned ?? (kpi as any)?.sanctioned_budget ?? 0)}  note={`${fmtNumber(kpi?.total_projects)} projects – ${fmtNumber(kpi?.active_projects)} active`} />
              <KpiCard accent="brick" label="Expenses logged"   value={fmtCurrency(kpi?.expense_total ?? (kpi as any)?.total_expenses ?? 0)}     note={`${fmtNumber((kpi as any)?.expense_entries ?? kpi?.total_expenses ?? 0)} expense entries`} />
              <KpiCard accent="plum"  label="Milestone success" value={`${fmtNumber(kpi?.milestone_success_rate ?? 0)}%`} note={`${fmtNumber(kpi?.completed_milestones)} completed – ${fmtNumber(kpi?.total_milestones)} total`} />
            </>
          )}
        </div>

        {/* Budget by project */}
        <SectionHead eyebrow="Budget" title="Budget sanctioned vs utilized" desc="Top 10 projects, comparing sanctioned budget vs actual expenses." />
        <Panel
            title="Budget sanctioned vs utilized"
            sub="Top 10 projects comparing sanctioned budget and actual expenses."
            stamp={<Stamp>actual</Stamp>}
          >
            {loading ? (
              <LoadingBlock />
            ) : budgetByProject.length ? (
              <ReactApexChart
                options={budgetProjectChart}
                series={[
                  { name: "Sanctioned", data: budgetByProject.map((item: any) => toNumber(item.sanctioned_budget ?? item.sanctioned)) },
                  { name: "Utilized", data: budgetByProject.map((item: any) => toNumber(item.utilized ?? item.utilized_budget ?? item.expenses)) },
                ]}
                type="bar"
                height={330}
              />
            ) : (
              <div className="pr-empty">No project budget data recorded yet.</div>
            )}
          </Panel>

        {/* Status & Milestones */}
        <SectionHead eyebrow="Pipeline" title="Project status & milestones" desc="Status pipeline and milestone completion breakdown." />
        <div className="pr-grid-2">
            <Panel
              title="Project status pipeline"
              sub="Counts and sanctioned amount by live project status."
              stamp={<Stamp>actual</Stamp>}
            >
              {loading ? (
                <LoadingBlock />
              ) : byStatus.length ? (
                <ReactApexChart
                  key={`project-status-${byStatus.reduce((sum, item) => sum + item.count, 0)}`}
                  options={statusChart}
                  series={byStatus.map((item) => item.count)}
                  type="donut"
                  height={260}
                />
              ) : (
                <div className="pr-empty">No project status data recorded yet.</div>
              )}
            </Panel>

            <Panel
              title="Milestone status"
              sub={`${fmtNumber(kpi?.completed_milestones)} completed, ${fmtNumber(kpi?.in_progress_milestones)} in progress, ${fmtNumber(kpi?.pending_milestones)} pending.`}
              stamp={<Stamp>actual</Stamp>}
            >
              {loading ? (
                <LoadingBlock />
              ) : milestoneStatus.length ? (
                <ReactApexChart
                  options={milestoneChart}
                  series={milestoneStatus.map((item) => item.count)}
                  type="donut"
                  height={260}
                />
              ) : (
                <div className="pr-empty">No milestone data recorded yet.</div>
              )}
            </Panel>
          </div>

        {/* Type & Category */}
        <SectionHead eyebrow="Composition" title="Project type & category" desc="Breakdown by project type and category from master options." />
        <div className="pr-grid-2">
            <Panel
              title="Projects by type"
              sub="Seeded from active Project Master type values, including zero-count options."
              stamp={<Stamp>master driven</Stamp>}
            >
              {loading ? (
                <LoadingBlock />
              ) : byType.length ? (
                <ReactApexChart
                  options={typeChart}
                  series={[{ name: "Projects", data: byType.map((item) => item.count) }]}
                  type="bar"
                  height={Math.max(260, byType.length * 36)}
                />
              ) : (
                <div className="pr-empty">No project type options found.</div>
              )}
            </Panel>

            <Panel
              title="Projects by category"
              sub="Project count by Project Master category; hover to see sanctioned amount."
              stamp={<Stamp>master driven</Stamp>}
            >
              {loading ? (
                <LoadingBlock />
              ) : byCategory.length ? (
                <ReactApexChart
                  key={`project-category-${byCategory.reduce((sum, item) => sum + item.count, 0)}`}
                  options={categoryChart}
                  series={byCategory.map((item) => item.count)}
                  type="donut"
                  height={280}
                />
              ) : (
                <div className="pr-empty">No project category options found.</div>
              )}
            </Panel>
          </div>

        {/* Budget categories & Expense trend */}
        <SectionHead eyebrow="Financials" title="Budget categories & expense trend" desc="Category-level budget breakdown and monthly expense movement." />
        <div className="pr-grid-2">
            <Panel
              title="Expenses by category"
              sub="Actual expenses by Project Master category."
              stamp={<Stamp>master driven</Stamp>}
            >
              {loading ? (
                <LoadingBlock />
              ) : budgetByCategory.length ? (
                <div style={{ overflowY: "auto", maxHeight: 380 }}>
                  <ReactApexChart
                    options={budgetCategoryChart}
                    series={[
                      { name: "Expenses", data: budgetByCategory.map((item) => toNumber(item.expenses)) },
                    ]}
                    type="bar"
                    height={budgetCategoryChartHeight}
                  />
                </div>
              ) : (
                <div className="pr-empty">No budget category options found.</div>
              )}
            </Panel>

            <Panel
              title="Expense trend by month"
              sub="Last 12 months of project expenses."
              stamp={<Stamp>actual</Stamp>}
            >
              {loading ? (
                <LoadingBlock />
              ) : expenseByMonth.length ? (
                <ReactApexChart
                  options={expenseMonthChart}
                  series={[
                    { name: "Expense", type: "column", data: expenseByMonth.map((row) => toNumber(row.amount)) },
                    { name: "Entries", type: "line", data: expenseByMonth.map((row) => toNumber(row.count)) },
                  ]}
                  type="line"
                  height={300}
                />
              ) : (
                <div className="pr-empty">No monthly expense data recorded yet.</div>
              )}
            </Panel>
          </div>

        {/* Recent expenses */}
        <SectionHead eyebrow="Activity" title="Recent expenses" desc="Latest expenses linked to project budget lines." />
        <div className="pr-grid-2">
            <Panel
              title="Recent expenses"
              sub="Latest expenses linked to project budget lines."
              stamp={<Stamp>{`${fmtNumber(recentExpenses.length)} rows`}</Stamp>}
            >
              <div className="pr-table-scroll">
                <table className="pr-reg-table">
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th>Category</th>
                      <th>Date</th>
                      <th className="num">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan={4}><LoadingBlock /></td></tr>
                    ) : recentExpenses.length ? (
                      recentExpenses.slice(0, 7).map((expense) => (
                        <tr key={expense.expense_id}>
                          <td>{expense.project_name || "-"}</td>
                          <td>{expense.budget_category || expense.expense_category || "-"}</td>
                          <td>{fmtDate(expense.expense_date)}</td>
                          <td className="num">{fmtCurrency(expense.amount)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={4}>No expenses found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>


        <div className="pr-divider-label">Programs and utilization</div>
        <div className="pr-grid-2">
            <Panel
              title="Active sub-programs and batches"
              sub="Programs attached to project records."
              stamp={<Stamp>{`${fmtNumber(activePrograms.length)} rows`}</Stamp>}
            >
              <div className="pr-table-scroll">
                <table className="pr-reg-table">
                  <thead>
                    <tr>
                      <th>Program</th>
                      <th>Project</th>
                      <th>Status</th>
                      <th className="num">Capacity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan={4}><LoadingBlock /></td></tr>
                    ) : activePrograms.length ? (
                      activePrograms.map((program) => (
                        <tr key={program.program_id}>
                          <td>{program.program_name}</td>
                          <td>{program.project_name || "-"}</td>
                          <td><Stamp tone={statusClass(program.status)}>{program.status || "-"}</Stamp></td>
                          <td className="num">{fmtNumber(program.capacity)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={4}>No programs found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Panel>

            <Panel
              title="Project utilization certificate"
              sub="Category-level allocated, utilized, balance and usage percentage."
              stamp={<Stamp>actual</Stamp>}
            >
              <div className="pr-table-scroll">
                <table className="pr-reg-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th className="num">Allocated</th>
                      <th className="num">Utilized</th>
                      <th className="num">Balance</th>
                      <th>% Used</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan={5}><LoadingBlock /></td></tr>
                    ) : budgetByCategory.length ? (
                      budgetByCategory.map((row) => {
                        const allocated = toNumber(row.allocated);
                        const utilized = toNumber(row.utilized);
                        const pct = allocated > 0 ? Math.min(100, Math.round((utilized / allocated) * 100)) : 0;
                        return (
                          <tr key={row.label}>
                            <td>{row.label}</td>
                            <td className="num">{fmtCurrency(allocated)}</td>
                            <td className="num">{fmtCurrency(utilized)}</td>
                            <td className="num">{fmtCurrency(allocated - utilized)}</td>
                            <td>
                              <div className="pr-bar-mini">
                                <span style={{ width: `${pct}%` }} />
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr><td colSpan={5}>No budget category data found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
      </div>
    </>
  );
};

export default ProjectsDashboard;
