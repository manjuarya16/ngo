import React from "react";
import ReactApexChart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { useDashboard } from "../useDashboard";
import {
  C,
  formatCompactCurrency,
  formatCount,
  parseAmount,
  parseCount,
  Skel,
  useChartColors,
} from "./shared";

const ExecutiveGraphsSection = () => {
  const { data, loading, error } = useDashboard();
  const cc = useChartColors();

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-7">
        <Skel className="h-80 w-full rounded-2xl" />
        <Skel className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  if (error && !data) return null;

  // --- 1. Operational Activity Breakdown (Bar Chart) ---
  const benTotal = parseCount(data?.beneficiaries?.total);
  const benActive = parseCount(data?.beneficiaries?.active);
  const donTotal = parseCount(data?.donations?.total);
  const projTotal = parseCount(data?.projects?.total);
  const projActive = parseCount(data?.projects?.active);
  const volTotal = parseCount(data?.volunteers?.total);
  const taskTotal = parseCount(data?.volunteer_tasks?.total);
  const stockItems = parseCount(data?.stock?.total_items);

  const opsCategories = [
    "Beneficiaries",
    "Donations",
    "Projects",
    "Volunteers",
    "Tasks",
    "Stock Items",
  ];
  const opsTotalSeries = [benTotal, donTotal, projTotal, volTotal, taskTotal, stockItems];
  const opsActiveSeries = [
    benActive,
    donTotal,
    projActive,
    parseCount(data?.volunteers?.active || volTotal),
    parseCount(data?.volunteer_tasks?.completed),
    Math.max(0, stockItems - parseCount(data?.stock?.inactive_items)),
  ];

  const opsBarOptions: ApexOptions = {
    chart: {
      type: "bar",
      toolbar: { show: false },
      fontFamily: "Inter, sans-serif",
    },
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: "48%",
        borderRadius: 6,
      },
    },
    colors: [C.primary, C.success],
    dataLabels: { enabled: false },
    stroke: { show: true, width: 2, colors: ["transparent"] },
    xaxis: {
      categories: opsCategories,
      labels: {
        style: { colors: Array(6).fill(cc.muted), fontSize: "11px", fontWeight: 600 },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: [cc.muted], fontSize: "11px" },
        formatter: (val) => formatCount(Number(val)),
      },
    },
    grid: {
      borderColor: cc.line,
      strokeDashArray: 4,
    },
    legend: {
      position: "top",
      horizontalAlign: "right",
      fontSize: "12px",
      fontWeight: 600,
      labels: { colors: cc.text },
      markers: { size: 4 },
    },
    tooltip: {
      shared: true,
      intersect: false,
      y: {
        formatter: (val) => `${formatCount(Number(val))} count`,
      },
    },
  };

  // --- 2. Financial Overview Flow (Funds Received vs Spent vs Balance) ---
  const fundsReceived = parseAmount(data?.site_funds?.all_time_received || data?.donations?.amount);
  const fundsSpent = parseAmount(data?.site_funds?.all_time_spent || data?.expenses?.total);
  const fundsBalance = parseAmount(
    data?.site_funds?.balance ?? (fundsReceived - fundsSpent)
  );

  const financialBarOptions: ApexOptions = {
    chart: {
      type: "bar",
      toolbar: { show: false },
      fontFamily: "Inter, sans-serif",
    },
    plotOptions: {
      bar: {
        horizontal: true,
        distributed: true,
        borderRadius: 8,
        barHeight: "52%",
      },
    },
    colors: [C.primary, C.danger, C.success],
    dataLabels: {
      enabled: true,
      textAnchor: "start",
      style: {
        colors: ["#ffffff"],
        fontWeight: 700,
        fontSize: "11px",
      },
      formatter: (val) => formatCompactCurrency(Number(val)),
      offsetX: 0,
    },
    xaxis: {
      categories: ["Total Received", "Total Spent", "Net Balance"],
      labels: {
        style: { colors: [cc.muted], fontSize: "11px" },
        formatter: (val) => formatCompactCurrency(Number(val)),
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: [cc.text, cc.text, cc.text], fontWeight: 700, fontSize: "12px" },
      },
    },
    grid: {
      borderColor: cc.line,
      strokeDashArray: 4,
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: false } },
    },
    legend: { show: false },
    tooltip: {
      y: {
        formatter: (val) => formatCompactCurrency(Number(val)),
      },
    },
  };

  // --- 3. Beneficiary Status Donut ---
  const benPending = parseCount(data?.beneficiaries?.pending);
  const benInactive = parseCount(data?.beneficiaries?.inactive);

  const benDonutOptions: ApexOptions = {
    chart: {
      type: "donut",
      toolbar: { show: false },
      fontFamily: "Inter, sans-serif",
    },
    labels: ["Active", "Pending", "Inactive"],
    colors: [C.success, C.warning, C.muted],
    stroke: { width: 2, colors: [cc.surface] },
    dataLabels: { enabled: false },
    legend: {
      position: "bottom",
      fontSize: "12px",
      fontWeight: 600,
      labels: { colors: cc.text },
    },
    plotOptions: {
      pie: {
        donut: {
          size: "68%",
          labels: {
            show: true,
            name: { show: true, fontSize: "12px", color: cc.muted, offsetY: 20 },
            value: {
              show: true,
              fontSize: "24px",
              fontWeight: 800,
              color: cc.ink,
              offsetY: -14,
              formatter: (val) => formatCount(Number(val)),
            },
            total: {
              show: true,
              label: "Beneficiaries",
              color: cc.muted,
              formatter: () => formatCount(benTotal),
            },
          },
        },
      },
    },
    tooltip: {
      y: {
        formatter: (val) => `${formatCount(Number(val))} people`,
      },
    },
  };

  // --- 4. Volunteer Task Execution Radial / Breakdown ---
  const taskAssigned = parseCount(data?.volunteer_tasks?.assigned);
  const taskInProg = parseCount(data?.volunteer_tasks?.in_progress);
  const taskDone = parseCount(data?.volunteer_tasks?.completed);
  const taskOverdue = parseCount(data?.volunteer_tasks?.overdue);

  const taskCompletionRate = taskTotal > 0 ? Math.round((taskDone / taskTotal) * 100) : 0;

  const taskRadialOptions: ApexOptions = {
    chart: {
      type: "radialBar",
      toolbar: { show: false },
      fontFamily: "Inter, sans-serif",
    },
    colors: [C.success],
    plotOptions: {
      radialBar: {
        startAngle: -130,
        endAngle: 130,
        hollow: { size: "62%" },
        track: { background: cc.track, strokeWidth: "100%" },
        dataLabels: {
          name: { show: true, color: cc.muted, fontSize: "12px", offsetY: 22 },
          value: {
            show: true,
            color: cc.ink,
            fontWeight: 800,
            fontSize: "26px",
            offsetY: -10,
            formatter: () => `${taskCompletionRate}%`,
          },
          total: {
            show: true,
            label: "Tasks Done",
            color: cc.muted,
            formatter: () => `${taskDone}/${taskTotal}`,
          },
        },
      },
    },
    labels: ["Completion Rate"],
    stroke: { lineCap: "round" },
  };

  return (
    <div className="mb-7">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Analytics & Distribution
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Visual graphs for cross-module volumes, financial balance, and operational execution
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        {/* Chart 1: Cross-Module Operations Activity */}
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <i className="mgc_chart_bar_line text-primary text-base"></i> Operational Activity by Module
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Total registered vs active items across core NGO domains
              </p>
            </div>
          </div>
          <ReactApexChart
            options={opsBarOptions}
            series={[
              { name: "Total Volume", data: opsTotalSeries },
              { name: "Active / Completed", data: opsActiveSeries },
            ]}
            type="bar"
            height={260}
          />
        </div>

        {/* Chart 2: Financial Inflow vs Outflow */}
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <i className="mgc_currency_rupee_line text-emerald-500 text-base"></i> Funds & Expense Distribution
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                All-time funds raised, project expenses, and net cash balance
              </p>
            </div>
          </div>
          <ReactApexChart
            options={financialBarOptions}
            series={[
              {
                name: "Amount",
                data: [fundsReceived, fundsSpent, fundsBalance],
              },
            ]}
            type="bar"
            height={260}
          />
        </div>
      </div>

      {/* Row 2: Two Compact Visual Donuts / Radials */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Beneficiary Breakdown */}
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-1">
              <i className="mgc_group_line text-blue-500 text-base"></i> Beneficiary Status Ratio
            </h3>
            <p className="text-xs text-slate-400 mb-2">
              Ratio of active vs pending verification vs inactive beneficiaries
            </p>
          </div>
          <ReactApexChart
            options={benDonutOptions}
            series={[benActive, benPending, benInactive]}
            type="donut"
            height={220}
          />
        </div>

        {/* Task Completion Gauge */}
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-1">
              <i className="mgc_task_2_line text-amber-500 text-base"></i> Field Task Execution Rate
            </h3>
            <p className="text-xs text-slate-400 mb-2">
              Volunteer tasks successfully completed ({taskDone} done, {taskInProg + taskAssigned} in-progress, {taskOverdue} overdue)
            </p>
          </div>
          <ReactApexChart
            options={taskRadialOptions}
            series={[taskCompletionRate]}
            type="radialBar"
            height={220}
          />
        </div>
      </div>
    </div>
  );
};

export default ExecutiveGraphsSection;
