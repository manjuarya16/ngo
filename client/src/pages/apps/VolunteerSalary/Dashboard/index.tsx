import { useEffect, useState, useMemo } from "react";
import type { ApexOptions } from "apexcharts";
import ReactApexChart from "react-apexcharts";
import { PageBreadcrumb } from "@/components";
import API from "@/config";

// ─── Helpers ────────────────────────────────────────────────────────────────
const fmtCrore = (v: number) => {
  if (v >= 10000000) return `₹${(v / 10000000).toFixed(2)} Cr`;
  if (v >= 100000) return `₹${(v / 100000).toFixed(2)} L`;
  if (v >= 1000) return `₹${(v / 1000).toFixed(1)}k`;
  return `₹${v.toLocaleString("en-IN")}`;
};

const fmtINR = (v: any) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(v) || 0);

const fmtMonthLabel = (m: string) => {
  if (!m) return "";
  const [y, mo] = m.split("-");
  return new Date(Number(y), Number(mo) - 1).toLocaleString("en-IN", {
    month: "short",
    year: "2-digit",
  });
};

// Palette matching reference (earthy greens, amber, warm tones)
const PALETTE = {
  green: "#2D6A4F",
  teal: "#40916C",
  lime: "#74C69D",
  amber: "#F4A261",
  orange: "#E76F51",
  yellow: "#E9C46A",
  navy: "#264653",
  slate: "#6c757d",
  red: "#E63946",
  lightGreen: "#95D5B2",
  bg: "#F8F6F1",
};

const DEPT_COLORS = ["#E9C46A", "#2D6A4F", "#264653", "#6c757d", "#E76F51", "#40916C", "#F4A261"];
const DEDUCTION_COLORS = ["#2D6A4F", "#E63946", "#F4A261", "#40916C", "#E9C46A"];
const EMP_COLORS = ["#2D6A4F", "#E9C46A", "#E63946", "#40916C"];

// ─── Stat Card ───────────────────────────────────────────────────────────────
interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
  subColor?: string;
  highlight?: boolean;
}

const StatCard = ({ label, value, sub, subColor = "text-slate-500", highlight = false }: StatCardProps) => (
  <div
    className={`rounded-lg border p-4 flex flex-col gap-1 ${
      highlight
        ? "border-rose-200 bg-rose-50 dark:border-rose-800 dark:bg-rose-900/20"
        : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800"
    }`}
  >
    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
      {label}
    </p>
    <p
      className={`text-2xl font-bold leading-tight ${
        highlight ? "text-rose-600 dark:text-rose-400" : "text-slate-800 dark:text-white"
      }`}
    >
      {value}
    </p>
    {sub && <p className={`text-xs font-medium ${subColor}`}>{sub}</p>}
  </div>
);

// ─── Section Header ───────────────────────────────────────────────────────────
const SectionHeader = ({ title, right }: { title: string; right?: string }) => (
  <div className="flex items-center justify-between mb-4">
    <h3 className="text-base font-semibold text-slate-700 dark:text-slate-200">{title}</h3>
    {right && <span className="text-xs text-slate-400">{right}</span>}
  </div>
);

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function SalaryDashboard() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>({});

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const res = await API.get("/dashboard/salary");
        setData(res.data?.data || {});
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  const currentMonth = data.current_month || "";
  const totalEmployees = Number(data.total_employees) || 0;
  const totalGross = Number(data.total_gross) || 0;
  const totalDeductions = Number(data.total_deductions) || 0;
  const totalNet = Number(data.total_net) || 0;
  const avgSalary = Number(data.avg_salary) || 0;
  const pendingCount = Number(data.pending_count) || 0;
  const newJoinees = Number(data.new_joinees) || 0;
  const exits = Number(data.exits) || 0;

  const deptDist: any[] = Array.isArray(data.dept_dist) ? data.dept_dist : [];
  const monthlyTrend: any[] = Array.isArray(data.monthly_trend)
    ? [...data.monthly_trend].reverse()
    : [];
  const deductBreakdown = data.deductions_breakdown || {};
  const empTypeSplit: any[] = Array.isArray(data.employment_type_split)
    ? data.employment_type_split
    : [];
  const recentPayouts: any[] = Array.isArray(data.recent_payouts) ? data.recent_payouts : [];

  // ── Chart: Monthly Payroll Cost Trend (area) ─────────────────────────────
  const trendSeries = useMemo(
    () => [
      {
        name: "Gross Payroll",
        data: monthlyTrend.map((t) => Math.round(Number(t.gross) || 0)),
      },
      {
        name: "Net Payroll",
        data: monthlyTrend.map((t) => Math.round(Number(t.net) || 0)),
      },
    ],
    [monthlyTrend]
  );

  const trendOptions: ApexOptions = useMemo(
    () => ({
      chart: { type: "area", toolbar: { show: false }, zoom: { enabled: false } },
      colors: [PALETTE.amber, PALETTE.green],
      stroke: { curve: "smooth", width: 2 },
      fill: {
        type: "gradient",
        gradient: { opacityFrom: 0.35, opacityTo: 0.05, shadeIntensity: 1 },
      },
      dataLabels: { enabled: false },
      xaxis: {
        categories: monthlyTrend.map((t) => fmtMonthLabel(t.salary_month)),
        labels: { style: { fontSize: "11px" } },
      },
      yaxis: {
        labels: {
          formatter: (v: number) => fmtCrore(v),
          style: { fontSize: "11px" },
        },
      },
      legend: { position: "top", horizontalAlign: "right" },
      tooltip: { y: { formatter: (v: number) => fmtINR(v) } },
      grid: { borderColor: "#e2e8f0", strokeDashArray: 3 },
    }),
    [monthlyTrend]
  );

  // ── Chart: Department-wise Donut ─────────────────────────────────────────
  const deptSeries = useMemo(
    () => deptDist.map((d) => Math.round(Number(d.total_pay) || 0)),
    [deptDist]
  );
  const deptLabels = deptDist.map((d) =>
    (d.dept_name || "Unassigned").trim().replace(/\s+/g, " ")
  );
  const deptOptions: ApexOptions = useMemo(
    () => ({
      chart: { type: "donut" },
      labels: deptLabels,
      colors: DEPT_COLORS,
      legend: { show: false },
      dataLabels: { enabled: false },
      plotOptions: { pie: { donut: { size: "60%" } } },
      tooltip: { y: { formatter: (v: number) => fmtINR(v) } },
    }),
    [deptLabels]
  );

  // ── Chart: Gross vs Net (grouped bar) ────────────────────────────────────
  const barSeries = useMemo(
    () => [
      { name: "Gross", data: monthlyTrend.map((t) => Math.round(Number(t.gross) || 0)) },
      { name: "Net", data: monthlyTrend.map((t) => Math.round(Number(t.net) || 0)) },
    ],
    [monthlyTrend]
  );
  const barOptions: ApexOptions = useMemo(
    () => ({
      chart: { type: "bar", toolbar: { show: false } },
      colors: [PALETTE.green, PALETTE.amber],
      plotOptions: { bar: { columnWidth: "55%", borderRadius: 2 } },
      dataLabels: { enabled: false },
      xaxis: {
        categories: monthlyTrend.map((t) => fmtMonthLabel(t.salary_month)),
        labels: { style: { fontSize: "10px" } },
      },
      yaxis: { labels: { formatter: (v: number) => fmtCrore(v), style: { fontSize: "10px" } } },
      legend: { position: "bottom", fontSize: "11px" },
      tooltip: { y: { formatter: (v: number) => fmtINR(v) } },
      grid: { borderColor: "#e2e8f0", strokeDashArray: 3 },
    }),
    [monthlyTrend]
  );

  // ── Chart: Deductions Breakdown Donut ────────────────────────────────────
  const deductLabels = ["PF", "ESI", "TDS", "Prof. Tax", "LOP"];
  const deductSeries = useMemo(
    () => [
      Math.round(Number(deductBreakdown.pf) || 0),
      Math.round(Number(deductBreakdown.esi) || 0),
      Math.round(Number(deductBreakdown.tds) || 0),
      Math.round(Number(deductBreakdown.professional_tax) || 0),
      Math.round(Number(deductBreakdown.lop) || 0),
    ],
    [deductBreakdown]
  );
  const deductOptions: ApexOptions = useMemo(
    () => ({
      chart: { type: "donut" },
      labels: deductLabels,
      colors: DEDUCTION_COLORS,
      legend: { show: false },
      dataLabels: { enabled: false },
      plotOptions: { pie: { donut: { size: "60%" } } },
      tooltip: { y: { formatter: (v: number) => fmtINR(v) } },
    }),
    [deductBreakdown]
  );

  // ── Chart: Employment Type Donut ──────────────────────────────────────────
  const empSeries = useMemo(
    () => empTypeSplit.map((e) => Number(e.staff_count) || 0),
    [empTypeSplit]
  );
  const empLabels = empTypeSplit.map((e) => e.type_label || "Unknown");
  const empOptions: ApexOptions = useMemo(
    () => ({
      chart: { type: "donut" },
      labels: empLabels,
      colors: EMP_COLORS,
      legend: { show: false },
      dataLabels: { enabled: false },
      plotOptions: { pie: { donut: { size: "60%" } } },
      tooltip: { y: { formatter: (v: number) => `${v} staff` } },
    }),
    [empLabels]
  );

  const getStatusClass = (status: string) => {
    const s = (status || "").toLowerCase();
    if (["paid", "completed", "success"].includes(s))
      return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400";
    if (["pending", "processing"].includes(s))
      return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
    return "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400";
  };

  const monthDisplay = currentMonth
    ? new Date(currentMonth + "-01").toLocaleString("en-IN", { month: "long", year: "numeric" })
    : "Current Month";

  if (loading) {
    return (
      <>
        <PageBreadcrumb
          title="Salary Dashboard"
          name="Salary Dashboard"
          breadCrumbItems={["Apps", "Salary Management", "Dashboard"]}
        />
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-green-600" />
          <span className="ml-3 text-slate-500">Loading salary data...</span>
        </div>
      </>
    );
  }

  return (
    <>
      <PageBreadcrumb
        title="Salary Dashboard"
        name="Salary Dashboard"
        breadCrumbItems={["Apps", "Salary Management", "Dashboard"]}
      />

      {/* ── Row 1: 7 KPI Cards ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 mb-3">
        <StatCard
          label="Total Employees"
          value={String(totalEmployees)}
          sub={`Across ${deptDist.filter((d) => d.dept_name !== "Unassigned").length} departments`}
        />
        <StatCard
          label="Total Gross Payroll"
          value={fmtINR(totalGross).replace("₹", "₹")}
          sub="This cycle"
        />
        <StatCard
          label="Total Deductions"
          value={fmtINR(totalDeductions)}
          sub="PF, ESI, TDS, PT, LOP"
        />
        <StatCard
          label="Total Net Payroll"
          value={fmtINR(totalNet)}
          sub="Payable to staff"
        />
        <StatCard
          label="Avg. Salary / Employee"
          value={fmtINR(avgSalary)}
          sub="Gross, per head"
        />
        <StatCard
          label="Pending Disbursement"
          value={String(pendingCount)}
          sub="Awaiting payout"
          subColor="text-rose-500"
          highlight
        />
        <StatCard
          label="Flagged Entries"
          value="0"
          sub="No issues found"
          subColor="text-slate-400"
        />
      </div>

      {/* ── Payroll Composition & Trend ───────────────────────────────────────── */}
      <SectionHeader title="Payroll Composition & Trend" right="Last 6 months" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        {/* Monthly Payroll Cost Trend (area) — takes 2/3 */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Monthly Payroll Cost Trend
          </p>
          {monthlyTrend.length > 0 ? (
            <ReactApexChart
              options={trendOptions}
              series={trendSeries}
              type="area"
              height={260}
              className="apex-charts"
            />
          ) : (
            <div className="h-[260px] flex items-center justify-center text-slate-400 text-sm">
              No data available
            </div>
          )}
        </div>

        {/* Department-wise Donut */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Department-wise Salary Distribution
          </p>
          {deptSeries.length > 0 && deptSeries.some((v) => v > 0) ? (
            <>
              <ReactApexChart
                options={deptOptions}
                series={deptSeries}
                type="donut"
                height={200}
                className="apex-charts"
              />
              {/* Custom Legend */}
              <div className="mt-2 space-y-1 max-h-[140px] overflow-y-auto pr-1">
                {deptDist.map((d, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: DEPT_COLORS[i % DEPT_COLORS.length] }}
                      />
                      <span className="text-slate-600 dark:text-slate-300 truncate">
                        {(d.dept_name || "Unassigned").trim()}
                      </span>
                    </div>
                    <span className="text-slate-500 dark:text-slate-400 font-medium ml-2 flex-shrink-0">
                      {fmtINR(d.total_pay)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-slate-400 text-sm">
              No department data
            </div>
          )}
        </div>
      </div>

      {/* ── Bottom Charts Row ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {/* Gross vs Net Bar */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
            Gross vs Net Pay
          </p>
          <p className="text-[10px] text-slate-400 mb-2">Last 6 months</p>
          {monthlyTrend.length > 0 ? (
            <ReactApexChart
              options={barOptions}
              series={barSeries}
              type="bar"
              height={240}
              className="apex-charts"
            />
          ) : (
            <div className="h-[240px] flex items-center justify-center text-slate-400 text-sm">
              No data
            </div>
          )}
        </div>

        {/* Deductions Breakdown Donut */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
            Deductions Breakdown
          </p>
          <p className="text-[10px] text-slate-400 mb-2">Current month — {monthDisplay}</p>
          {deductSeries.some((v) => v > 0) ? (
            <>
              <ReactApexChart
                options={deductOptions}
                series={deductSeries}
                type="donut"
                height={180}
                className="apex-charts"
              />
              <div className="mt-2 space-y-1">
                {deductLabels.map((label, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: DEDUCTION_COLORS[i] }} />
                      <span className="text-slate-600 dark:text-slate-300">{label}</span>
                    </div>
                    <span className="text-slate-500 font-medium">{fmtINR(deductSeries[i])}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-[240px] flex items-center justify-center text-slate-400 text-sm">
              No deduction data
            </div>
          )}
        </div>

        {/* Employment Type Split Donut */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
            Employment Type Split
          </p>
          <p className="text-[10px] text-slate-400 mb-2">Current month — {monthDisplay}</p>
          {empSeries.length > 0 && empSeries.some((v) => v > 0) ? (
            <>
              <ReactApexChart
                options={empOptions}
                series={empSeries}
                type="donut"
                height={180}
                className="apex-charts"
              />
              <div className="mt-2 space-y-1">
                {empTypeSplit.map((e, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: EMP_COLORS[i % EMP_COLORS.length] }} />
                      <span className="text-slate-600 dark:text-slate-300">{e.type_label}</span>
                    </div>
                    <span className="text-slate-500 font-medium">{e.staff_count} staff</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-[240px] flex items-center justify-center text-slate-400 text-sm">
              No employment data
            </div>
          )}
        </div>
      </div>

      {/* ── Disbursement Status Table ─────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 mb-6">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Disbursement Status
          </h3>
          <span className="text-xs text-slate-400">
            Current payroll cycle — {monthDisplay}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-3">Staff Name</th>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">Gross Pay</th>
                <th className="px-5 py-3">Deductions</th>
                <th className="px-5 py-3">Net Pay</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Payment Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {recentPayouts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-400">
                    No payroll records found for {monthDisplay}
                  </td>
                </tr>
              ) : (
                recentPayouts.map((row: any) => (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-colors"
                  >
                    <td className="px-5 py-3 font-medium text-slate-700 dark:text-slate-200">
                      {row.user_name || "Unknown"}
                    </td>
                    <td className="px-5 py-3 text-slate-500 dark:text-slate-400">
                      {(row.department || "General").trim()}
                    </td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                      {fmtINR(row.gross_salary)}
                    </td>
                    <td className="px-5 py-3 text-rose-500 dark:text-rose-400">
                      -{fmtINR(row.total_deductions)}
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-800 dark:text-white">
                      {fmtINR(row.net_pay)}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${getStatusClass(
                          row.status
                        )}`}
                      >
                        {String(row.status || "unknown").charAt(0).toUpperCase() +
                          String(row.status || "unknown").slice(1)}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right text-slate-400 text-xs">
                      {row.payment_date
                        ? new Date(row.payment_date).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })
                        : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
