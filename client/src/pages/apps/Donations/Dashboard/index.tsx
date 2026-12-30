import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import ReactApexChart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { PageBreadcrumb } from "@/components";
import { useDonationsDashboardStore } from "@/store/donationsDashboardStore";
import type {
  DonationsDashboardItem,
  DonationsDashboardMonthItem,
  DonationsDashboardPaymentTransaction,
  DonationsDashboardRecentDonation,
  DonationsDashboardTopDonor,
  DonationsDashboardInKindItem,
  DonationsDashboardInKindTypeItem,
} from "@/interface/dashboardInterface";
import "./donationsDashboard.css";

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

const fmtNumber   = (value: unknown) => toNumber(value).toLocaleString("en-IN");
const fmtCurrency = (value: unknown) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(toNumber(value));
const fmtDate = (value?: string | null) => {
  if (!value) return "-";
  try { return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }); }
  catch { return value; }
};

const statusClass = (status?: string | null) => {
  const n = (status ?? "").toLowerCase();
  if (["active","received","success","filed"].includes(n)) return "on";
  if (n.includes("processing") || n.includes("pending") || n.includes("review")) return "warn";
  if (!n || n === "inactive" || n === "failed") return "off";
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

const Stamp = ({ children, tone = "neutral" }: { children: string; tone?: "on"|"warn"|"off"|"neutral"|"scenario" }) => (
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
  accent?: "ink"|"gold"|"sage"|"brick"|"plum"; noteTone?: "good"|"warn";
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

const DonationsDashboard = () => {
  const navigate = useNavigate();
  const { data, loading, error, getDonationsDashboard } = useDonationsDashboardStore();

  useEffect(() => { void getDonationsDashboard(); }, [getDonationsDashboard]);

  const kpi                = data?.kpi;
  const VALID_STATUSES = ["received", "processing"];
  const byStatus: DonationsDashboardItem[] = (data?.by_status ?? []).filter(i => VALID_STATUSES.includes(i.label.toLowerCase()));
  const byType: DonationsDashboardItem[]                = data?.by_type ?? [];
  const byPreferredCause: DonationsDashboardItem[]      = data?.by_preferred_cause ?? [];
  const byInKindItem: DonationsDashboardInKindItem[]    = data?.by_inkind_item ?? [];
  const byInKindType: DonationsDashboardInKindTypeItem[] = data?.by_inkind_type ?? [];
  const byMonth: DonationsDashboardMonthItem[]          = data?.by_month ?? [];
  const bySource: DonationsDashboardItem[]              = data?.by_source ?? [];
  const topDonors: DonationsDashboardTopDonor[]         = data?.top_donors ?? [];
  const donorRegister: DonationsDashboardTopDonor[]     = data?.donor_register ?? [];
  const recentDonations: DonationsDashboardRecentDonation[] = data?.recent_donations ?? [];
  const paymentRows: DonationsDashboardPaymentTransaction[] = data?.payment_reconciliation ?? [];

  const eligible80g  = toNumber(kpi?.eligible_80g);
  const total80gBase = toNumber(kpi?.total_80g_base ?? kpi?.total_donations);
  const pct80g       = total80gBase > 0 ? Math.round((eligible80g / total80gBase) * 100) : 0;

  const statusChart = useMemo<ApexOptions>(() => baseChart({
    colors: [C.success, C.warning, C.danger, C.violet],
    plotOptions: { bar: { borderRadius: 8, columnWidth: "42%", distributed: true } },
    xaxis: { categories: byStatus.map(i => i.label), axisBorder: { show: false }, axisTicks: { show: false } },
    yaxis: { labels: { formatter: v => fmtNumber(v) } },
    legend: { show: false },
    tooltip: { y: { formatter: v => `${fmtNumber(v)} donations` } },
  }), [byStatus]);

  const topDonorsChart = useMemo<ApexOptions>(() => baseChart({
    colors: [C.primary],
    plotOptions: { bar: { borderRadius: 6, horizontal: true, barHeight: "48%" } },
    xaxis: { categories: topDonors.map(d => d.donor_name), labels: { formatter: (v: string) => new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1, style: "currency", currency: "INR" }).format(Number(v)) } },
    yaxis: { labels: { maxWidth: 150 } },
    legend: { show: false },
    tooltip: { y: { formatter: v => fmtCurrency(v) } },
  }), [topDonors]);

  const byTypeChart = useMemo<ApexOptions>(() => baseChart({
    colors: [C.primary, C.success, C.violet, C.danger, C.teal, C.warning],
    plotOptions: { bar: { borderRadius: 8, columnWidth: "48%", distributed: true } },
    xaxis: { categories: byType.map(i => i.label), axisBorder: { show: false }, axisTicks: { show: false }, labels: { style: { fontSize: "11px" } } },
    yaxis: { labels: { formatter: v => fmtNumber(v) }, title: { text: "Donors" } },
    legend: { show: false },
    tooltip: { y: { formatter: (v: number, opts?: { dataPointIndex?: number }) => {
      const item = byType[opts?.dataPointIndex ?? 0];
      return `${fmtNumber(v)} donors (${fmtCurrency(item?.amount ?? 0)} total)`;
    }}},
  }), [byType]);

  const byPreferredCauseChart = useMemo<ApexOptions>(() => baseChart({
    labels: byPreferredCause.map(i => i.label),
    colors: [C.primary, C.success, C.violet, C.danger, C.teal, C.warning],
    plotOptions: { pie: { donut: { size: "62%" } } },
    legend: { position: "bottom", labels: { colors: C.muted } },
    tooltip: { y: { formatter: (_v: number, opts?: { seriesIndex?: number }) => {
      const item = byPreferredCause[opts?.seriesIndex ?? 0];
      return `${fmtNumber(item?.count ?? 0)} donations (${fmtCurrency(item?.amount ?? 0)})`;
    }}},
  }), [byPreferredCause]);

  const inKindChartHeight = Math.max(280, byInKindItem.length * 36);
  const byInKindItemChart = useMemo<ApexOptions>(() => baseChart({
    colors: [C.success, C.primary, C.danger, C.violet, C.teal, C.warning],
    plotOptions: { bar: { borderRadius: 4, horizontal: true, barHeight: "60%", distributed: true, dataLabels: { position: "bottom" } } },
    xaxis: { categories: byInKindItem.map(i => i.label), labels: { formatter: v => fmtNumber(v) }, title: { text: "Quantity (units)" } },
    yaxis: { labels: { maxWidth: 180, style: { fontSize: "12px" } } },
    legend: { show: false },
    dataLabels: { enabled: true, formatter: (val: number) => fmtNumber(val), textAnchor: "start", style: { fontSize: "11px", colors: ["#374151"] }, offsetX: 4 },
    tooltip: { enabled: true, y: { formatter: (v: number, opts?: { dataPointIndex?: number }) => {
      const item = byInKindItem[opts?.dataPointIndex ?? 0];
      const sq = item?.stock_quantity ?? 0;
      return `Donated: ${fmtNumber(v)} units${sq > 0 ? ` | Stock: ${fmtNumber(sq)} units` : ""}`;
    }}},
  }), [byInKindItem]);

  const byMonthChart = useMemo<ApexOptions>(() => baseChart({
    colors: [C.primary, C.success, C.violet, C.danger, C.teal, C.warning, "#E91E8C", "#FF6B35", "#4CAF50", "#9C27B0", "#00BCD4", "#FF9800"],
    plotOptions: { bar: { borderRadius: 8, columnWidth: "48%", distributed: true } },
    xaxis: { categories: byMonth.map(r => r.month), axisBorder: { show: false }, axisTicks: { show: false }, labels: { style: { fontSize: "11px" } } },
    yaxis: { labels: { formatter: (v: number) => new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(v) } },
    legend: { show: false },
    tooltip: { y: { formatter: (v: number, opts?: { dataPointIndex?: number }) => {
      const item = byMonth[opts?.dataPointIndex ?? 0];
      return `${fmtCurrency(v)} · ${fmtNumber(item?.count ?? 0)} donations`;
    }}},
  }), [byMonth]);

  const byInKindTypeChart = useMemo<ApexOptions>(() => baseChart({
    colors: [C.success, C.primary],
    plotOptions: { pie: { donut: { size: "65%", labels: { show: true, name: { show: true, fontSize: "14px" }, value: { show: true, fontSize: "22px", fontWeight: 800, formatter: (v) => fmtNumber(Number(v)) }, total: { show: true, label: "Total Items", fontSize: "13px", formatter: (w) => fmtNumber(w.globals.seriesTotals.reduce((a: number, b: number) => a + b, 0)) } } } } },
    labels: byInKindType.map(i => i.label),
    legend: { position: "bottom", labels: { colors: C.muted }, fontSize: "14px", markers: { width: 12, height: 12 }, itemMargin: { horizontal: 16 } },
    tooltip: { y: { formatter: (_v: number, opts?: { seriesIndex?: number }) => {
      const item = byInKindType[opts?.seriesIndex ?? 0];
      return `${fmtNumber(item?.quantity ?? 0)} items from ${fmtNumber(item?.count ?? 0)} donations`;
    }}},
  }), [byInKindType]);

  const sourceChart = useMemo<ApexOptions>(() => baseChart({
    labels: bySource.map(i => i.label),
    colors: [C.primary, C.success, C.violet, C.danger, C.teal],
    plotOptions: { pie: { donut: { size: "62%" } } },
    legend: { position: "bottom", labels: { colors: C.muted } },
    tooltip: { y: { formatter: (v: number, opts?: { seriesIndex?: number }) =>
      `${fmtCurrency(v)} (${fmtNumber(bySource[opts?.seriesIndex ?? 0]?.count ?? 0)} donations)` } },
  }), [bySource]);

  if (error) {
    return (
      <>
        <PageBreadcrumb title="Donations Dashboard" name="Donations Dashboard" breadCrumbItems={["Apps", "Donations", "Dashboard"]} />
        <div className="dn-page">
          <div className="dn-panel">
            <Stamp tone="off">Unable to load</Stamp>
            <p className="dn-error-title">Donors &amp; Fundraising dashboard</p>
            <p className="dn-panel-sub">{error}</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageBreadcrumb title="Donations Dashboard" name="Donations Dashboard" breadCrumbItems={["Apps", "Donations", "Dashboard"]} />
      <div className="dn-page">

        {/* Page header */}
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "16px" }}>
          <button className="dn-btn-ghost" onClick={() => navigate("/apps/donations")}>Back to donations</button>
        </div>

        {/* KPI ROW */}
        <div className="dn-kpi-row">
          {loading ? Array.from({ length: 5 }).map((_, i) => <Skel key={i} h="h-[90px]" />) : (
            <>
              <KpiCard accent="gold"  label="Total raised"  value={fmtCurrency(kpi?.total_raised)}  note={`${fmtNumber(kpi?.total_donations)} donations – ${fmtNumber(kpi?.total_donors)} donors`} />
              <KpiCard accent="ink"   label="Total donations" value={fmtNumber(kpi?.total_donations)} note="donation entries recorded" />
              <KpiCard accent="sage"  label="80G-eligible"  value={`${fmtNumber(kpi?.eligible_80g)} / ${fmtNumber(total80gBase)}`} note={`${pct80g}% tax-exempt tagged`} noteTone="good" />
              <KpiCard accent="brick" label="Total donors"  value={fmtNumber(kpi?.total_donors)}    note="registered donors" />
              <KpiCard accent="plum"  label="Payment txns"  value={fmtNumber(kpi?.payment_txns)}    note={`across ${fmtNumber(kpi?.total_donations)} donations`} />
            </>
          )}
        </div>

        {/* Trends */}
        <SectionHead eyebrow="Trends" title="Donation trends & in-kind breakdown" desc="Monthly donation volume and in-kind type distribution." />
        <div className="dn-grid-2">
          <Panel title="Donations by month" sub="Monthly donation amount and count" badge={<Stamp>actual</Stamp>}>
            {loading ? <Skel h="h-[300px]" /> : byMonth.length ? (
              <ReactApexChart key={`by-month-${byMonth.length}`} options={byMonthChart}
                series={[{ name: "Amount", data: byMonth.map(r => toNumber(r.amount)) }]}
                type="bar" height={250} />
            ) : <div className="dn-empty">No monthly donation data recorded yet.</div>}
          </Panel>
          <Panel title="Consumable vs Non-Consumable" sub="In-Kind donation breakdown by type" badge={<Stamp>actual</Stamp>}>
            {loading ? <Skel h="h-[300px]" /> : byInKindType.length ? (
              <ReactApexChart key={`inkind-type-${byInKindType.reduce((s, c) => s + c.quantity, 0)}`}
                options={byInKindTypeChart} series={byInKindType.map(i => toNumber(i.quantity))} type="donut" height={300} />
            ) : <div className="dn-empty">No in-kind type data recorded yet.</div>}
          </Panel>
        </div>

        {/* Pipeline */}
        <SectionHead eyebrow="Pipeline" title="Donation status & top donors" desc="Status pipeline and highest contributing donors." />
        <div className="dn-grid-2">
          <Panel title="Donation status pipeline" sub="Received and Processing donations" badge={<Stamp>actual</Stamp>}>
            {loading ? <Skel /> : byStatus.length ? (
              <ReactApexChart options={statusChart} series={[{ name: "Donations", data: byStatus.map(i => i.count) }]} type="bar" height={250} />
            ) : <div className="dn-empty">No status data recorded yet.</div>}
          </Panel>
          <Panel title="Top 5 donors by value" badge={<Stamp>actual</Stamp>}>
            {loading ? <Skel /> : topDonors.length ? (
              <ReactApexChart options={topDonorsChart} series={[{ name: "Contributed", data: topDonors.map(d => toNumber(d.total)) }]} type="bar" height={250} />
            ) : <div className="dn-empty">No donor contribution data recorded yet.</div>}
          </Panel>
        </div>

        {/* Composition */}
        <SectionHead eyebrow="Composition" title="Donation type & preferred cause" desc="Breakdown by donation type and donor preferred cause." />
        <div className="dn-grid-2">
          <Panel title="Donations by type" sub="Number of donors per donation type (hover to see total amount)" badge={<Stamp>actual</Stamp>}>
            {loading ? <Skel /> : byType.length ? (
              <ReactApexChart options={byTypeChart} series={[{ name: "Count", data: byType.map(i => i.count) }]} type="bar" height={250} />
            ) : <div className="dn-empty">No donation type data recorded yet.</div>}
          </Panel>
          <Panel title="Donations by preferred cause" sub="Donation count by preferred cause — hover to see total amount" badge={<Stamp>actual</Stamp>}>
            {loading ? <Skel /> : byPreferredCause.length ? (
              <ReactApexChart key={`by-cause-${byPreferredCause.reduce((s, c) => s + c.count, 0)}`}
                options={byPreferredCauseChart} series={byPreferredCause.map(i => i.count)} type="donut" height={260} />
            ) : <div className="dn-empty">No preferred cause data recorded yet.</div>}
          </Panel>
        </div>

        {/* Acquisition & In-Kind */}
        <SectionHead eyebrow="Acquisition & In-Kind" title="Source mix & in-kind items" desc="Donor acquisition channels and in-kind item quantities." />
        <div className="dn-grid-2">
          <Panel title="Acquisition source mix" sub="Based on source acquisition values configured on donor records." badge={<Stamp>actual</Stamp>}>
            {loading ? <Skel /> : bySource.length ? (
              <ReactApexChart key={`by-source-${bySource.reduce((s, c) => s + c.count, 0)}`}
                options={sourceChart} series={bySource.map(i => i.count)} type="donut" height={260} />
            ) : <div className="dn-empty">No source acquisition data recorded yet.</div>}
          </Panel>
          <Panel title="In-Kind items breakdown" sub="Total quantity collected per in-kind item category." badge={<Stamp>actual</Stamp>}>
            {loading ? <Skel /> : byInKindItem.length ? (
              <div style={{ overflowY: "auto", maxHeight: 340 }}>
                <ReactApexChart key={`inkind-${byInKindItem.length}`} options={byInKindItemChart}
                  series={[{ name: "Quantity", data: byInKindItem.map(i => toNumber(i.quantity)) }]} type="bar" height={inKindChartHeight} />
              </div>
            ) : <div className="dn-empty">No in-kind items recorded yet.</div>}
          </Panel>
        </div>

        {/* Donor Register */}
        <div className="dn-divider-label">Donor register</div>
        <Panel title="Donor register" sub={`${fmtNumber(donorRegister.length)} records. KYC status is highlighted for follow-up.`} badge={<Stamp>{`${fmtNumber(donorRegister.length)} records`}</Stamp>}>
          <div className="dn-table-scroll">
            <table className="dn-reg-table">
              <thead><tr><th>Donor</th><th>Type</th><th>Status</th><th>KYC</th><th className="num">Contributed</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={5}><Skel /></td></tr>
                  : donorRegister.length ? donorRegister.map((donor, i) => (
                    <tr key={`${donor.donor_id ?? donor.donor_name}-${i}`}>
                      <td>{donor.donor_name}{donor.duplicate_suspected ? <span className="dn-dup">dup?</span> : null}</td>
                      <td>{donor.donor_type || "-"}</td>
                      <td><Stamp tone={statusClass(donor.status)}>{donor.status || "-"}</Stamp></td>
                      <td><Stamp tone={statusClass(donor.kyc_status)}>{donor.kyc_status || "Pending"}</Stamp></td>
                      <td className="num">{fmtCurrency(donor.total)}</td>
                    </tr>
                  )) : <tr><td colSpan={5}>No donor records found.</td></tr>}
              </tbody>
            </table>
          </div>
        </Panel>

        {/* Payment Reconciliation */}
        <div className="dn-divider-label">Payment reconciliation</div>
        <div className="dn-grid-2">
          <Panel title="Latest payment transactions" sub="Bank, UPI, cash and cheque references linked to donation entries." badge={<Stamp>actual</Stamp>}>
            <div className="dn-table-scroll">
              <table className="dn-reg-table">
                <thead><tr><th>Txn ID</th><th>Donor</th><th className="num">Amount</th><th>Mode</th><th>Status</th></tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan={5}><Skel /></td></tr>
                    : paymentRows.length ? paymentRows.map((txn, i) => (
                      <tr key={`${txn.transaction_ref ?? "txn"}-${i}`}>
                        <td className="mono">{txn.transaction_ref || "-"}</td>
                        <td>{txn.donor_name}</td>
                        <td className="num">{fmtCurrency(txn.amount)}</td>
                        <td>{txn.payment_mode || "-"}</td>
                        <td><Stamp tone={statusClass(txn.payment_status)}>{txn.payment_status || "Pending"}</Stamp></td>
                      </tr>
                    )) : <tr><td colSpan={5}>No payment transactions found.</td></tr>}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Recent donation receipts" sub="Latest donation records from the module." badge={<Stamp>actual</Stamp>}>
            <div className="dn-table-scroll">
              <table className="dn-reg-table">
                <thead><tr><th>Receipt No.</th><th>Donor</th><th>Date</th><th className="num">Amount</th><th>Status</th></tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan={5}><Skel /></td></tr>
                    : recentDonations.length ? recentDonations.slice(0, 8).map((d, i) => (
                      <tr key={`${d.id ?? d.receipt_no ?? "donation"}-${i}`}>
                        <td className="mono">{d.receipt_no || "-"}</td>
                        <td>{d.donor_name}</td>
                        <td>{fmtDate(d.donation_date)}</td>
                        <td className="num">{fmtCurrency(d.amount)}</td>
                        <td><Stamp tone={statusClass(d.payment_status)}>{d.payment_status || "-"}</Stamp></td>
                      </tr>
                    )) : <tr><td colSpan={5}>No recent donations found.</td></tr>}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

        {/* Donation Type Summary */}
        <Panel title="Donation type summary" sub="Count and total amount per donation type from donation master" badge={<Stamp>actual</Stamp>}>
          <div className="dn-table-scroll">
            <table className="dn-reg-table">
              <thead><tr><th>Donation Type</th><th className="num">Count</th><th className="num">Total Amount</th><th className="num">Avg. Amount</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={4}><Skel /></td></tr>
                  : byType.length ? byType.map((row, i) => (
                    <tr key={`${row.label}-${i}`}>
                      <td>{row.label}</td>
                      <td className="num">{fmtNumber(row.count)}</td>
                      <td className="num">{fmtCurrency(row.amount)}</td>
                      <td className="num">{row.count > 0 ? fmtCurrency(toNumber(row.amount) / row.count) : "-"}</td>
                    </tr>
                  )) : <tr><td colSpan={4}>No donation type data found.</td></tr>}
              </tbody>
            </table>
          </div>
        </Panel>

      </div>
    </>
  );
};

export default DonationsDashboard;
