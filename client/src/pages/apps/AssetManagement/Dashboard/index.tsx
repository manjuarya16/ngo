import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import ReactApexChart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { PageBreadcrumb } from "@/components";
import { useAssetsDashboardStore } from "@/store/assetsDashboardStore";
import type {
  AssetsDashboardRecentItem,
  AssetsDashboardRecentMovement,
  AssetsDashboardTopAsset,
} from "@/interface/dashboardInterface";
import "./assetsDashboard.css";

const C = {
  primary: "#2457C5",
  success: "#1A9B5F",
  warning: "#D08A18",
  danger:  "#D14C45",
  teal:    "#0C8A87",
  violet:  "#6456D6",
  muted:   "#7C8CA5",
  line:    "#D9E3F0",
};

const toNumber = (value: unknown) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") { const p = Number.parseFloat(value); return Number.isFinite(p) ? p : 0; }
  return 0;
};

const fmtNumber = (value: unknown) => toNumber(value).toLocaleString("en-IN");
const fmtCurrency = (value: unknown) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(toNumber(value));
const fmtDate = (value?: string | null) => {
  if (!value) return "-";
  try { return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }); }
  catch { return value; }
};

const statusClass = (status?: string | null) => {
  const n = (status ?? "").toLowerCase();
  if (["a", "active", "good"].includes(n)) return "on";
  if (["i", "inactive", "disposed", "damaged"].includes(n)) return "off";
  if (n.includes("repair")) return "warn";
  return "neutral";
};

const baseChart = (extra?: ApexOptions): ApexOptions => ({
  chart: { fontFamily: "Inter, sans-serif", toolbar: { show: false }, foreColor: C.muted },
  dataLabels: { enabled: false },
  grid: { borderColor: C.line, strokeDashArray: 4 },
  legend: { labels: { colors: C.muted } },
  tooltip: { theme: "light", style: { fontSize: "12px" } },
  ...extra,
});

const Skel = ({ h = "h-[110px]" }: { h?: string }) => <div className={`dn-skeleton ${h} w-full`} />;

const Stamp = ({ children, tone = "neutral" }: { children: string; tone?: "on" | "warn" | "off" | "neutral" | "scenario" }) => (
  <span className={`dn-stamp ${tone}`}>{children}</span>
);

const Panel = ({ title, sub, badge, children }: { title: string; sub?: string; badge?: ReactNode; children: ReactNode }) => (
  <div className="dn-panel">
    <div className="dn-panel-header">
      <div>
        <h3 className="dn-panel-title">{title}</h3>
        {sub && <p className="dn-panel-sub">{sub}</p>}
      </div>
      {badge}
    </div>
    {children}
  </div>
);

const KpiCard = ({ label, value, note, accent = "ink", noteTone }: {
  label: string; value: string; note: string;
  accent?: "ink" | "gold" | "sage" | "brick" | "plum"; noteTone?: "good" | "warn";
}) => (
  <div className={`dn-kpi accent-${accent}`}>
    <p className="dn-kpi-label">{label}</p>
    <p className="dn-kpi-value">{value}</p>
    <p className={`dn-kpi-note ${noteTone ?? ""}`}>{note}</p>
  </div>
);

const SectionHead = ({ eyebrow, title, desc }: { eyebrow: string; title: string; desc: string }) => (
  <div className="mb-4">
    <p className="dn-section-eyebrow mb-1">{eyebrow}</p>
    <h2 className="dn-section-title mb-1">{title}</h2>
    <p className="dn-section-desc mb-4">{desc}</p>
  </div>
);

const AssetsDashboard = () => {
  const navigate = useNavigate();
  const { data, loading, error, getAssetsDashboard } = useAssetsDashboardStore();

  useEffect(() => { void getAssetsDashboard(); }, [getAssetsDashboard]);

  const kpi = data?.kpi;

  const categoryChart = useMemo<ApexOptions>(() => baseChart({
    colors: [C.primary, C.success],
    plotOptions: { bar: { borderRadius: 4, horizontal: true, barHeight: "65%", distributed: false } },
    xaxis: { categories: (data?.by_category ?? []).map(i => i.label), labels: { formatter: v => fmtNumber(v) } },
    yaxis: { labels: { maxWidth: 160 } },
    legend: { position: "top", labels: { colors: C.muted } },
    tooltip: { y: { formatter: (v, { seriesIndex }) => `${fmtNumber(v)} ${seriesIndex === 0 ? "types" : "units"}` } },
  }), [data?.by_category]);

  const conditionChart = useMemo<ApexOptions>(() => baseChart({
    labels: (data?.by_condition ?? []).map(i => i.label),
    colors: [C.success, C.warning, C.danger, C.violet, C.muted],
    plotOptions: { pie: { donut: { size: "62%", labels: { show: true, total: { show: true, label: "Total Items", formatter: () => fmtNumber(kpi?.total_items ?? 0) } } } } },
    legend: { position: "bottom", labels: { colors: C.muted } },
    tooltip: { y: { formatter: (v: number) => `${fmtNumber(v)} items` } },
  }), [data?.by_condition, kpi?.total_items]);

  const movementChart = useMemo<ApexOptions>(() => baseChart({
    colors: [C.success, C.danger],
    stroke: { curve: "smooth", width: 2 },
    fill: { type: "gradient", gradient: { shadeIntensity: 1, opacityFrom: 0.3, opacityTo: 0.05, stops: [0, 90, 100] } },
    xaxis: { categories: (data?.movement_by_month ?? []).map(i => i.month), axisBorder: { show: false }, axisTicks: { show: false } },
    yaxis: { labels: { formatter: v => fmtNumber(v) } },
    tooltip: { y: { formatter: v => `${fmtNumber(v)} units` } },
  }), [data?.movement_by_month]);

  const topAssetsChart = useMemo<ApexOptions>(() => {
    const list: AssetsDashboardTopAsset[] = data?.top_assets_movement ?? [];
    return baseChart({
      colors: [C.success, C.danger],
      plotOptions: { bar: { borderRadius: 4, horizontal: true, barHeight: "60%" } },
      xaxis: { categories: list.map(i => i.asset_name), labels: { formatter: v => fmtNumber(v) } },
      yaxis: { labels: { maxWidth: 160 } },
      legend: { position: "top", labels: { colors: C.muted } },
      tooltip: { y: { formatter: v => `${fmtNumber(v)} units` } },
    });
  }, [data?.top_assets_movement]);

  const recentAssetsList: AssetsDashboardRecentItem[] = data?.recent_items ?? (data as any)?.recent_assets ?? [];

  if (error) {
    return (
      <>
        <PageBreadcrumb title="Asset Dashboard" name="Asset Dashboard" breadCrumbItems={["Apps", "Assets", "Dashboard"]} />
        <div className="dn-page">
          <div className="dn-panel">
            <Stamp tone="off">Unable to load</Stamp>
            <p className="dn-error-title">Asset Management dashboard</p>
            <p className="dn-panel-sub">{error}</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageBreadcrumb title="Asset Dashboard" name="Asset Dashboard" breadCrumbItems={["Apps", "Assets", "Dashboard"]} />
      <div className="dn-page">

        {/* Page header */}
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "16px" }}>
          <button className="dn-btn-ghost" onClick={() => navigate("/apps/assets")}>Back to assets</button>
        </div>

        {/* KPI ROW */}
        <div className="dn-kpi-row">
          {loading ? Array.from({ length: 5 }).map((_, i) => <Skel key={i} h="h-[90px]" />) : (
            <>
              <KpiCard accent="ink"   label="Total Assets"       value={fmtNumber(kpi?.total_items)}       note="Unique asset types registered" />
              <KpiCard accent="sage"  label="Active Assets"      value={fmtNumber(kpi?.active_items)}      note="Currently active items"         noteTone="good" />
              <KpiCard accent="brick" label="Inactive Assets"    value={fmtNumber(kpi?.inactive_items)}    note="Retired or inactive items"      noteTone={toNumber(kpi?.inactive_items) > 0 ? "warn" : undefined} />
              <KpiCard accent="gold"  label="Total Asset Value"  value={fmtCurrency(kpi?.total_asset_value)} note="Cumulative purchase value" />
              <KpiCard accent="plum"  label="Total Categories"   value={fmtNumber(kpi?.total_categories)}  note="Asset master categories" />
            </>
          )}
        </div>

        {/* Category & Condition */}
        <SectionHead eyebrow="Inventory" title="Asset categories & condition" desc="Quantity breakdown by category and physical condition of registered assets." />
        <div className="dn-grid-2">
          <Panel title="Asset Breakdown by Category" sub="Registered asset items and current in-stock quantity by category" badge={<Stamp>actual</Stamp>}>
            {loading ? <Skel h="h-[300px]" /> : (data?.by_category ?? []).length ? (
              <ReactApexChart
                options={categoryChart}
                series={[
                  { name: "Item Types", data: (data?.by_category ?? []).map(i => toNumber(i.count)) },
                  { name: "Current Stock", data: (data?.by_category ?? []).map(i => toNumber(i.amount)) },
                ]}
                type="bar" height={320} />
            ) : <div className="dn-empty">No category data recorded.</div>}
          </Panel>

          <Panel title="Physical Condition Breakdown" sub="Condition health status of items in registry" badge={<Stamp>actual</Stamp>}>
            {loading ? <Skel h="h-[300px]" /> : (data?.by_condition ?? []).length ? (
              <ReactApexChart
                options={conditionChart}
                series={(data?.by_condition ?? []).map(i => toNumber(i.count))}
                type="donut" height={320} />
            ) : <div className="dn-empty">No condition metrics available.</div>}
          </Panel>
        </div>

        {/* Movement */}
        <SectionHead eyebrow="Movement" title="Asset inflow vs outflow" desc="Top assets by movement and monthly trend of quantities received vs distributed." />
        <Panel title="Top 10 Assets — Inflow vs Outflow" sub="Grouped comparison of total quantities received (IN) vs moved out (OUT) per asset item" badge={<Stamp>actual</Stamp>}>
          {loading ? <Skel h="h-[340px]" /> : (data?.top_assets_movement ?? []).length ? (
            <ReactApexChart
              series={[
                { name: "Inflow (IN)",  data: (data?.top_assets_movement ?? []).map(i => toNumber(i.in_qty)) },
                { name: "Outflow (OUT)", data: (data?.top_assets_movement ?? []).map(i => toNumber(i.out_qty)) },
              ]}
              options={topAssetsChart} type="bar" height={360} />
          ) : <div className="dn-empty">No movement data recorded yet.</div>}
        </Panel>

        <Panel title="Asset Inflow vs Outflow Trend" sub="Monthly trend of quantities received (IN) vs distributed/moved out (OUT) over the last 6 months" badge={<Stamp>actual</Stamp>}>
          {loading ? <Skel h="h-[260px]" /> : (data?.movement_by_month ?? []).length ? (
            <ReactApexChart
              series={[
                { name: "Inflow (IN)",  data: (data?.movement_by_month ?? []).map(i => toNumber(i.in_qty)) },
                { name: "Outflow (OUT)", data: (data?.movement_by_month ?? []).map(i => toNumber(i.out_qty)) },
              ]}
              options={movementChart} type="area" height={280} />
          ) : <div className="dn-empty">No transaction history recorded for trends.</div>}
        </Panel>

        {/* Register & Ledger */}
        <div className="dn-divider-label">Asset register &amp; ledger</div>
        <div className="dn-grid-2">
          <Panel title="Recent Asset Registrations" sub="Latest 10 additions to the NGO asset register" badge={<Stamp>{`${fmtNumber(recentAssetsList.length)} records`}</Stamp>}>
            <div className="dn-table-scroll">
              <table className="dn-reg-table">
                <thead><tr><th>Code</th><th>Asset Name</th><th>Category</th><th className="num">Qty</th><th>Condition</th><th>Status</th></tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan={6}><Skel /></td></tr>
                    : recentAssetsList.length ? recentAssetsList.map((row: AssetsDashboardRecentItem) => (
                      <tr key={row.id}>
                        <td className="mono">{row.code}</td>
                        <td>
                          <button className="dn-link" onClick={() => navigate("/apps/assets")}>{row.name}</button>
                        </td>
                        <td>{row.category_name || "Uncategorized"}</td>
                        <td className="num">{fmtNumber(row.current_qty)}</td>
                        <td>{row.condition || "Good"}</td>
                        <td><Stamp tone={statusClass(row.status)}>{row.status === "A" ? "Active" : "Inactive"}</Stamp></td>
                      </tr>
                    )) : <tr><td colSpan={6}>No recent assets found.</td></tr>}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Transaction Ledger History" sub="Recent movements (IN / OUT) within the asset tracking log" badge={<Stamp>{`${fmtNumber((data?.recent_movements ?? []).length)} records`}</Stamp>}>
            <div className="dn-table-scroll">
              <table className="dn-reg-table">
                <thead><tr><th>Date</th><th>Asset</th><th>Type</th><th className="num">Qty</th><th>Remarks</th></tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan={5}><Skel /></td></tr>
                    : (data?.recent_movements ?? []).length ? (data?.recent_movements ?? []).map((row: AssetsDashboardRecentMovement) => (
                      <tr key={row.txn_id}>
                        <td>{fmtDate(row.txn_datetime)}</td>
                        <td>{row.item_name} ({row.item_code})</td>
                        <td><Stamp tone={row.txn_type === "IN" ? "on" : "off"}>{row.txn_type}</Stamp></td>
                        <td className="num">{fmtNumber(row.qty)}</td>
                        <td>{row.remarks || "-"}</td>
                      </tr>
                    )) : <tr><td colSpan={5}>No asset movements recorded.</td></tr>}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

      </div>
    </>
  );
};

export default AssetsDashboard;
