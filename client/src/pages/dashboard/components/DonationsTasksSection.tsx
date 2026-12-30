import { useRef } from "react";
import ReactApexChart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { useDashboard } from "../useDashboard";
import {
  C,
  EmptyState,
  ErrorState,
  MiniStat,
  Pill,
  SectionHeader,
  Skel,
  StatTile,
  formatCount,
  parseCount,
  useChartColors,
} from "./shared";

const DonationsTasksSection = () => {
  const { data, loading, error } = useDashboard();

  const cc = useChartColors();
  const activeSeriesIndexRef = useRef<number | null>(null);

  const donationsTotal = parseCount(data?.donations?.total);
  const donationsSuccess = parseCount(data?.donations?.success);
  const donationsProcessing = parseCount(data?.donations?.processing);
  const donationsPending = parseCount(data?.donations?.pending);

  const taskTotal = parseCount(data?.volunteer_tasks?.total);
  const taskAssigned = parseCount(data?.volunteer_tasks?.assigned);
  const taskCompleted = parseCount(data?.volunteer_tasks?.completed);
  const taskHigh = parseCount(data?.volunteer_tasks?.high);

  const taskBase = taskTotal || 1;
  const taskAssignedPct = Math.round((taskAssigned / taskBase) * 100);
  const taskCompletedPct = Math.round((taskCompleted / taskBase) * 100);
  const taskHighPct = Math.round((taskHigh / taskBase) * 100);

  const donationStatusOptions: ApexOptions = {
    chart: { type: "bar", toolbar: { show: false } },
    colors: [C.primary, C.success, C.teal, C.warning],
    plotOptions: {
      bar: {
        borderRadius: 10,
        columnWidth: "52%",
        distributed: true,
      },
    },
    dataLabels: {
      enabled: true,
      style: { colors: ["#FFFFFF"], fontWeight: 700 },
      formatter: (value) => formatCount(Number(value)),
    },
    xaxis: {
      categories: ["Total", "Success", "Processing", "Pending"],
      labels: { style: { colors: Array(4).fill(cc.muted) } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: { style: { colors: [cc.muted] } },
    },
    grid: { borderColor: cc.line, strokeDashArray: 4 },
    legend: { show: false },
    tooltip: {
      shared: true,
      intersect: false,
      y: {
        formatter: (value) => `${formatCount(Number(value))} donations`,
      },
    },
  };

  const radialOptions: ApexOptions = {
    chart: {
      type: "radialBar",
      toolbar: { show: false },
      events: {
        dataPointMouseEnter: (_event, _chartContext, config) => {
          const idx = config?.seriesIndex ?? config?.dataPointIndex;
          if (idx !== undefined && idx !== -1) {
            activeSeriesIndexRef.current = idx;
          }
        },
        dataPointMouseLeave: () => {
          activeSeriesIndexRef.current = null;
        },
      },
    },
    colors: [C.primary, C.success, C.warning],
    plotOptions: {
      radialBar: {
        startAngle: -130,
        endAngle: 130,
        hollow: { size: "28%" },
        track: { background: cc.track },
        dataLabels: {
          name: { fontSize: "12px", color: cc.muted, offsetY: -4 },
          value: {
            fontSize: "16px",
            fontWeight: 800,
            color: cc.ink,
            formatter: ((val: number) => `${Math.round(Number(val))}%`) as any,
          },
          total: {
            show: true,
            label: "Total tasks",
            color: cc.muted,
            formatter: () => `${Math.round((taskTotal / taskBase) * 100)}%`,
          },
        },
      },
    },
    labels: ["Assigned", "Completed", "High Priority"],
    stroke: { lineCap: "round" },
    tooltip: {
      enabled: true,
      y: {
        formatter: (_value, { seriesIndex }) => {
          activeSeriesIndexRef.current = seriesIndex;
          const actualValues = [taskAssigned, taskCompleted, taskHigh];
          const count = actualValues[seriesIndex] ?? 0;
          return `${formatCount(count)} tasks`;
        },
      },
    },
  };

  return (
    <section className="mb-7">
      <SectionHeader
        eyebrow="Operations"
        title="Donations and volunteer tasks"
        description="Charts and cards reflect the exact donation and volunteer task fields from the dashboard summary."
      />

      <div className="grid xl:grid-cols-[1.25fr_1fr] gap-5">
        {error ? (
          <>
            <ErrorState title="Donations overview" error={error} />
            <ErrorState title="Volunteer tasks" error={error} />
          </>
        ) : (
          <>
            <div className="db-panel">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                <div>
                  <h3 className="db-card-title">Donations overview</h3>
                  <p className="db-card-description mt-1.5">
                    Total donations with status counts for success, processing, and pending
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Pill variant="success">{formatCount(donationsSuccess)} successful</Pill>
                  <Pill variant="teal">{formatCount(donationsProcessing)} processing</Pill>
                  <Pill variant="warning">{formatCount(donationsPending)} pending</Pill>
                </div>
              </div>

              {loading ? (
                <div className="grid lg:grid-cols-2 gap-4">
                  <Skel className="h-72 w-full" />
                  <div className="grid sm:grid-cols-2 gap-4">
                    {[1, 2, 3, 4].map((item) => (
                      <Skel key={item} className="h-28 w-full" />
                    ))}
                  </div>
                </div>
              ) : donationsTotal === 0 ? (
                <EmptyState title="No donation records yet" description="Donation cards and charts will populate once transactions are available." />
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="db-highlight-card db-highlight-card-success">
                    <p className="db-stat-label">Donation status summary</p>
                    <p className="db-spark-value mt-2.5">
                      {formatCount(donationsTotal)}
                    </p>
                    <p className="db-card-description mt-2">
                      Total donations with current payment statuses from the dashboard summary
                    </p>
                    <div className="mt-4">
                      <ReactApexChart
                        options={donationStatusOptions}
                        series={[{ name: "Donations", data: [donationsTotal, donationsSuccess, donationsProcessing, donationsPending] }]}
                        type="bar"
                        height={220}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <StatTile label="Total Donations" value={formatCount(donationsTotal)} tone="primary" />
                    <StatTile
                      label="Successful Donations"
                      value={formatCount(donationsSuccess)}
                      tone="success"
                    />
                    <StatTile
                      label="Processing Donations"
                      value={formatCount(donationsProcessing)}
                      tone="teal"
                    />
                    <StatTile
                      label="Pending Donations"
                      value={formatCount(donationsPending)}
                      tone="warning"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="db-panel">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                <div>
                  <h3 className="db-card-title">Volunteer tasks</h3>
                  <p className="db-card-description mt-1.5">
                    Total tasks with assigned, completed, and high priority distribution
                  </p>
                </div>
                <Pill variant={taskHigh > 0 ? "danger" : "slate"}>
                  {formatCount(taskHigh)} high priority
                </Pill>
              </div>

              {loading ? (
                <Skel className="h-[420px] w-full" />
              ) : taskTotal === 0 ? (
                <EmptyState title="No volunteer tasks found" description="Task insights will appear once volunteer tasks are created." />
              ) : (
                <>
                  <ReactApexChart
                    options={radialOptions}
                    series={[taskAssignedPct, taskCompletedPct, taskHighPct]}
                    type="radialBar"
                    height={380}
                  />
                  <div className="grid sm:grid-cols-2 gap-3 mt-3">
                    <MiniStat label="Total Tasks" value={formatCount(taskTotal)} />
                    <MiniStat label="Assigned" value={formatCount(taskAssigned)} />
                    <MiniStat label="Completed" value={formatCount(taskCompleted)} />
                    <MiniStat label="High Priority" value={formatCount(taskHigh)} />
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

export default DonationsTasksSection;
