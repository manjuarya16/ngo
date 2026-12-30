import ReactApexChart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import type { DashboardProjectStatusItem } from "@/interface/dashboardInterface";
import { useDashboard } from "../useDashboard";
import {
  C,
  EmptyState,
  ErrorState,
  MiniStat,
  Pill,
  SectionHeader,
  Skel,
  formatCompactCurrency,
  formatCount,
  parseAmount,
  parseCount,
  useChartColors,
} from "./shared";

const ProjectsBudgetSection = () => {
  const { data, loading, error } = useDashboard();

  const cc = useChartColors();

  const total = parseCount(data?.projects?.total);
  const active = parseCount(data?.projects?.active);
  const completed = parseCount(data?.projects?.completed);
  const draft = parseCount(data?.projects?.draft);
  const onHold = parseCount(data?.projects?.on_hold);
  const closed = parseCount(data?.projects?.closed);
  const budget = parseAmount(data?.projects?.budget_total);

  const projectStatus: DashboardProjectStatusItem[] = [
    { label: "Active", value: active, color: C.primary },
    { label: "Completed", value: completed, color: C.success },
    { label: "Draft", value: draft, color: C.warning },
    { label: "On Hold", value: onHold, color: C.violet },
    { label: "Closed", value: closed, color: C.danger },
  ];

  const barOptions: ApexOptions = {
    chart: { type: "bar", toolbar: { show: false } },
    colors: projectStatus.map((item) => item.color),
    plotOptions: {
      bar: {
        horizontal: true,
        distributed: true,
        borderRadius: 8,
        barHeight: "52%",
      },
    },
    dataLabels: {
      enabled: true,
      style: { fontWeight: 700, colors: ["#FFFFFF"] },
      formatter: (value) => formatCount(Number(value)),
    },
    xaxis: {
      categories: projectStatus.map((item) => item.label),
      labels: { style: { colors: Array(projectStatus.length).fill(cc.muted) } },
    },
    yaxis: {
      labels: { style: { colors: Array(projectStatus.length).fill(cc.text), fontWeight: 700 } },
    },
    grid: {
      borderColor: cc.line,
      strokeDashArray: 4,
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: false } },
    },
    legend: { show: false },
    tooltip: {
      shared: true,
      intersect: false,
      y: {
        formatter: (value) => `${formatCount(Number(value))} projects`,
      },
    },
  };

  const utilization = total > 0 ? Math.round((active / total) * 100) : 0;

  const radialOptions: ApexOptions = {
    chart: { type: "radialBar", toolbar: { show: false } },
    colors: [C.primary],
    plotOptions: {
      radialBar: {
        startAngle: -130,
        endAngle: 130,
        hollow: { size: "58%" },
        track: { background: cc.track },
        dataLabels: {
          name: { show: true, color: cc.muted, fontSize: "12px", offsetY: 24 },
          value: {
            show: true,
            color: cc.ink,
            fontWeight: 800,
            fontSize: "20px",
            offsetY: -8,
            formatter: () => formatCount(active),
          },
          total: {
            show: true,
            label: "Budget",
            color: cc.muted,
            formatter: () => formatCompactCurrency(budget),
          },
        },
      },
    },
    labels: ["Active Share"],
    stroke: { lineCap: "round" },
    tooltip: {
      enabled: true,
      y: {
        formatter: () => `${formatCount(active)} active projects`,
      },
    },
  };

  return (
    <section className="mb-7">
      <SectionHeader
        eyebrow="Projects"
        title="Project portfolio and budget"
        description="All values are bound to the summary returned by get_dashboard_summary()."
        action={<Pill variant="primary">{formatCount(total)} total</Pill>}
      />

      <div className="grid lg:grid-cols-[1.55fr_1fr] gap-5">
        {error ? (
          <>
            <ErrorState title="Project status" error={error} />
            <ErrorState title="Budget gauge" error={error} />
          </>
        ) : (
          <>
            <div className="db-panel">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <h3 className="db-card-title">Project status</h3>
                  <p className="db-card-description">
                    Distributed project counts by lifecycle stage
                  </p>
                </div>
                <Pill variant="violet">{formatCompactCurrency(budget)} budget</Pill>
              </div>

              {loading ? (
                <Skel className="h-80 w-full" />
              ) : total === 0 ? (
                <EmptyState title="No projects found" description="Add projects to populate status and budget insights." />
              ) : (
                <>
                  <ReactApexChart
                    options={barOptions}
                    series={[{ name: "Projects", data: projectStatus.map((item) => item.value) }]}
                    type="bar"
                    height={300}
                  />
                  <div className="grid sm:grid-cols-5 grid-cols-2 gap-3 mt-4">
                    {projectStatus.map((item) => (
                      <MiniStat key={item.label} label={item.label} value={formatCount(item.value)} />
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="db-panel db-panel-column">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <h3 className="db-card-title">Budget gauge</h3>
                  <p className="db-card-description">
                    Active projects as a share of the full portfolio
                  </p>
                </div>
                <Pill variant="success">{formatCount(active)} active</Pill>
              </div>

              {loading ? (
                <Skel className="h-[420px] w-full" />
              ) : (
                <>
                  <div className="db-budget-gauge">
                    <ReactApexChart
                      options={radialOptions}
                      series={[utilization]}
                      type="radialBar"
                      height={380}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3 mt-2">
                    <MiniStat label="Completed" value={formatCount(completed)} />
                    <MiniStat label="Total Budget" value={formatCompactCurrency(budget)} />
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default ProjectsBudgetSection;
