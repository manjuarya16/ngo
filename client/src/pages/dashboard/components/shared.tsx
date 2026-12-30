import ReactApexChart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { useState, useEffect } from "react";
import type {
  DashboardEmptyStateProps,
  DashboardErrorStateProps,
  DashboardMiniStatProps,
  DashboardPillProps,
  DashboardSectionHeaderProps,
  DashboardSkeletonProps,
  DashboardSparkCardProps,
  DashboardStatTileProps,
} from "@/interface/dashboardInterface";

export const C = {
  ink: "#11203B",
  text: "#314158",
  muted: "#7C8CA5",
  line: "#D9E3F0",
  surface: "#FFFFFF",
  pageTop: "#F5F8FF",
  pageBottom: "#EDF6F1",
  primary: "#2457C5",
  primarySoft: "#EAF1FF",
  success: "#1A9B5F",
  successSoft: "#E9F8F0",
  warning: "#D08A18",
  warningSoft: "#FFF5DF",
  danger: "#D14C45",
  dangerSoft: "#FDEDEC",
  teal: "#0C8A87",
  tealSoft: "#E8FAF9",
  violet: "#6456D6",
  violetSoft: "#F0EEFF",
  slateSoft: "#F4F7FB",
};

// Dark-mode aware chart color tokens — call inside a component.
export const useChartColors = () => {
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains("dark")
  );

  useEffect(() => {
    const obs = new MutationObserver(() =>
      setDark(document.documentElement.classList.contains("dark"))
    );
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  return {
    ink:     dark ? "#f1f5f9" : "#11203B",
    text:    dark ? "#cbd5e1" : "#314158",
    muted:   dark ? "#64748b" : "#7C8CA5",
    line:    dark ? "#334155" : "#D9E3F0",
    track:   dark ? "#1e293b" : "#EDF3FB",
    surface: dark ? "#1e293b" : "#FFFFFF",
    stroke:  dark ? "#1e293b" : "#FFFFFF",
  };
};

export const parseCount = (value: unknown) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

export const parseAmount = (value: unknown) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

export const formatCount = (value: number) => value.toLocaleString("en-IN");

export const formatCurrency = (value: number) =>
  `Rs ${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export const formatCompactCurrency = (value: number) => {
  if (!value) return "Rs 0";
  if (value >= 1_00_00_000) return `Rs ${(value / 1_00_00_000).toFixed(2)}Cr`;
  if (value >= 1_00_000) return `Rs ${(value / 1_00_000).toFixed(2)}L`;
  if (value >= 1_000) return `Rs ${(value / 1_000).toFixed(1)}K`;
  return `Rs ${value.toLocaleString("en-IN")}`;
};

export const resolveVariant = (value: number, reverse = false) => {
  if (value <= 0) return "slate";
  if (reverse) return "danger";
  return "success";
};

type DashboardPillVariant =
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "teal"
  | "violet"
  | "slate";

const pillClassMap: Record<DashboardPillVariant, string> = {
  primary: "db-pill-primary",
  success: "db-pill-success",
  warning: "db-pill-warning",
  danger: "db-pill-danger",
  teal: "db-pill-teal",
  violet: "db-pill-violet",
  slate: "db-pill-slate",
};

export const Pill = ({
  children,
  variant = "slate",
}: DashboardPillProps) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold leading-none ${pillClassMap[(variant as DashboardPillVariant) ?? "slate"]}`}
    >
      {children}
    </span>
  );
};

export const SectionHeader = ({
  eyebrow,
  title,
  description,
  action,
}: DashboardSectionHeaderProps) => (
  <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
    <div className="space-y-1">
      <p className="db-section-title">{eyebrow}</p>
      <h2 className="db-section-heading">{title}</h2>
      {description ? <p className="db-section-description">{description}</p> : null}
    </div>
    {action}
  </div>
);

export const Skel = ({ className = "h-10 w-full" }: DashboardSkeletonProps) => (
  <div className={`db-skeleton rounded-2xl ${className}`} />
);

export const ErrorState = ({ title, error }: DashboardErrorStateProps) => (
  <div className="db-panel db-error-panel">
    <Pill variant="danger">Unable to load</Pill>
    <h3 className="db-card-title">{title}</h3>
    <p className="db-card-description">{error ?? "Something went wrong while fetching this card."}</p>
  </div>
);

export const EmptyState = ({
  title,
  description,
}: DashboardEmptyStateProps) => (
  <div className="db-empty-state">
    <p className="db-empty-title">{title}</p>
    <p className="db-empty-description">{description}</p>
  </div>
);

export const StatTile = ({
  label,
  value,
  tone = "slate",
  meta,
}: DashboardStatTileProps) => {
  return (
    <div
      className={`db-stat-tile db-stat-tile-${(tone as DashboardPillVariant) ?? "slate"}`}
    >
      <p className="db-stat-label">{label}</p>
      <p className={`db-stat-value db-stat-value-${(tone as DashboardPillVariant) ?? "slate"}`}>
        {value}
      </p>
      {meta ? <div className="mt-2.5">{meta}</div> : null}
    </div>
  );
};

export const MiniStat = ({
  label,
  value,
  icon,
}: DashboardMiniStatProps) => (
  <div className="db-mini-stat">
    <div className="flex items-start justify-between gap-2">
      <p className="db-mini-stat-label flex-1">{label}</p>
      {icon && (
        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center flex-shrink-0">
          {icon}
        </div>
      )}
    </div>
    <p className="db-mini-stat-value">{value}</p>
  </div>
);

export const SparkCard = ({
  label,
  value,
  sub,
  color,
  sparkData,
  loading,
  error,
}: DashboardSparkCardProps) => {
  const options: ApexOptions = {
    chart: {
      type: "area",
      sparkline: { enabled: true },
      toolbar: { show: false },
    },
    stroke: { curve: "smooth", width: 2.4 },
    fill: {
      type: "gradient",
      gradient: {
        opacityFrom: 0.4,
        opacityTo: 0.05,
        shadeIntensity: 1,
      },
    },
    colors: [color],
    dataLabels: { enabled: false },
    tooltip: { enabled: false },
  };

  return (
    <div className="db-panel db-spark-card h-full flex flex-col">
      <p className="db-section-title">{label}</p>
      {loading ? (
        <>
          <Skel className="h-10 w-32 mt-3" />
          <Skel className="h-4 w-40 mt-3" />
          <Skel className="h-14 w-full mt-5" />
        </>
      ) : error ? (
        <p className="db-card-description mt-3">{error}</p>
      ) : (
        <>
          <p className="db-spark-value">{value}</p>
          <p className="db-card-description mt-2">{sub}</p>
          <div className="db-spark-chart-wrap mt-auto">
            <ReactApexChart
              options={options}
              series={[{ name: label, data: sparkData }]}
              type="area"
              height={68}
            />
          </div>
        </>
      )}
    </div>
  );
};
