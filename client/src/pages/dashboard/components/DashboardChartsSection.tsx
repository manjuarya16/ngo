import ReactApexChart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { useDashboard } from "../useDashboard";

const formatValue = (value: number) => `${value.toLocaleString("en-IN")}`;

const DashboardChartsSection = () => {
  const { data, loading } = useDashboard();

  //   const projectLabels = ["Active", "Completed", "Draft", "On Hold", "Closed"];
  //   const projectSeries = [
  //     data?.projects?.active ?? 0,
  //     data?.projects?.completed ?? 0,
  //     data?.projects?.draft ?? 0,
  //     data?.projects?.on_hold ?? 0,
  //     data?.projects?.closed ?? 0,
  //   ];

  const donationLabels = ["Received", "Failed"];
  const donationSeries = [
    data?.donations?.success ?? 0,
    (data?.donations?.pending ?? 0) + (data?.donations?.processing ?? 0),
  ];

  const taskCategories = ["Assigned", "Completed", "Overdue"];
  const taskSeries = [
    {
      name: "Tasks",
      data: [
        data?.volunteer_tasks?.assigned ?? 0,
        data?.volunteer_tasks?.completed ?? 0,
        data?.volunteer_tasks?.overdue ?? 0,
      ],
    },
  ];

  //   const projectChartOpts: ApexOptions = {
  //     chart: {
  //       type: "donut",
  //       toolbar: { show: false },
  //     },
  //     labels: projectLabels,
  //     legend: {
  //       position: "bottom",
  //       fontSize: "12px",
  //     },
  //     dataLabels: { enabled: false },
  //     tooltip: {
  //       y: { formatter: (value: number) => formatValue(value) },
  //     },
  //     colors: ["#0ea5e9", "#22c55e", "#f59e0b", "#fb923c", "#ef4444"],
  //   };

  const beneficiaryLabels = ["Active", "Pending", "Inactive"];
  const beneficiarySeries = [
    data?.beneficiaries?.active ?? 0,
    data?.beneficiaries?.pending ?? 0,
    data?.beneficiaries?.inactive ?? 0,
  ];

  const donationChartOpts: ApexOptions = {
    chart: {
      type: "donut",
      toolbar: { show: false },
    },
    labels: donationLabels,
    legend: {
      position: "bottom",
      fontSize: "12px",
    },
    dataLabels: { enabled: false },
    tooltip: {
      y: { formatter: (value: number) => `${formatValue(value)} donations` },
    },
    colors: ["#22c55e", "#f59e0b"],
  };

  const stockTotal = data?.stock?.total_stock
    ? Number(data.stock.total_stock)
    : 0;
  const stockActiveItems =
    Number(data?.stock?.total_items ?? 0) -
    Number(data?.stock?.inactive_items ?? 0);
  const stockLabels = [
    "Total Items",
    "Active Items",
    "Low Stock",
    "Inactive Items",
  ];
  const stockSeries = [
    {
      name: "Stock Items",
      data: [
        Number(data?.stock?.total_items ?? 0),
        Math.max(stockActiveItems, 0),
        data?.stock?.low_stock_items ?? 0,
        data?.stock?.inactive_items ?? 0,
      ],
    },
  ];

  const beneficiaryChartOpts: ApexOptions = {
    chart: {
      type: "donut",
      toolbar: { show: false },
    },
    labels: beneficiaryLabels,
    legend: {
      position: "bottom",
      fontSize: "12px",
    },
    dataLabels: { enabled: false },
    tooltip: {
      y: { formatter: (value: number) => formatValue(value) },
    },
    colors: ["#22c55e", "#f59e0b", "#fb923c"],
  };

  const stockChartOpts: ApexOptions = {
    chart: {
      type: "bar",
      toolbar: { show: false },
    },
    plotOptions: {
      bar: {
        borderRadius: 10,
        columnWidth: "55%",
      },
    },
    dataLabels: { enabled: false },
    xaxis: {
      categories: stockLabels,
      labels: {
        rotate: -15,
        style: {
          colors: ["#64748b", "#64748b", "#64748b", "#64748b"],
          fontSize: "12px",
        },
      },
    },
    yaxis: { labels: { formatter: formatValue } },
    colors: ["#0ea5e9"],
    tooltip: {
      shared: true,
      intersect: false,
      y: { formatter: (value: number) => `${formatValue(value)} items` },
    },
  };

  const taskChartOpts: ApexOptions = {
    chart: {
      type: "bar",
      toolbar: { show: false },
    },
    plotOptions: {
      bar: {
        borderRadius: 12,
        columnWidth: "55%",
      },
    },
    dataLabels: { enabled: false },
    xaxis: {
      categories: taskCategories,
      labels: {
        style: { colors: ["#64748b", "#64748b", "#64748b"], fontSize: "12px" },
      },
    },
    yaxis: { labels: { formatter: formatValue } },
    colors: ["#0ea5e9"],
    tooltip: {
      shared: true,
      intersect: false,
      y: { formatter: (value: number) => `${formatValue(value)} tasks` },
    },
  };

  if (loading) {
    return (
      <div className="grid xl:grid-cols-3 lg:grid-cols-2 grid-cols-1 gap-6 mb-6">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="card p-6 h-72 rounded-3xl bg-slate-100 dark:bg-slate-800 animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
      {/* <div className="card p-5 h-full flex flex-col">
        <div className="card-header mb-4">
          <h4 className="card-title">Project Status</h4>
          <p className="text-xs text-slate-400 mt-1">Breakdown by project lifecycle status</p>
        </div>
        <div className="p-3 flex-1">
          <ReactApexChart
            className="apex-charts"
            options={projectChartOpts}
            series={projectSeries}
            type="donut"
            height={320}
          />
        </div>
      </div> */}

      <div className="card p-5 h-full flex flex-col">
        <div className="card-header mb-4">
          <h4 className="card-title">Donation Status</h4>
          <p className="text-xs text-slate-400 mt-1">
            Success & Failed Donations
          </p>
        </div>
        <div className="p-3 flex-1">
          <ReactApexChart
            className="apex-charts"
            options={donationChartOpts}
            series={donationSeries}
            type="donut"
            height={320}
          />
        </div>
      </div>

      <div className="card p-5 h-full flex flex-col">
        <div className="card-header mb-4">
          <h4 className="card-title">Beneficiary Status</h4>
          <p className="text-xs text-slate-400 mt-1">
            Active, pending and inactive beneficiaries
          </p>
        </div>
        <div className="p-3 flex-1">
          <ReactApexChart
            className="apex-charts"
            options={beneficiaryChartOpts}
            series={beneficiarySeries}
            type="donut"
            height={320}
          />
        </div>
      </div>

      <div className="card p-5 h-full flex flex-col">
        <div className="card-header mb-4">
          <h4 className="card-title">Stock Summary</h4>
          <p className="text-xs text-slate-400 mt-1">
            Total, active, low stock and inactive items
          </p>
        </div>
        <div className="p-3 flex-1">
          <ReactApexChart
            className="apex-charts"
            options={stockChartOpts}
            series={stockSeries}
            type="bar"
            height={320}
          />
        </div>
      </div>

      <div className="card p-5 h-full flex flex-col">
        <div className="card-header mb-4">
          <h4 className="card-title">Volunteer Tasks</h4>
          <p className="text-xs text-slate-400 mt-1">
            Assigned, completed and overdue tasks
          </p>
        </div>
        <div className="p-3 flex-1">
          <ReactApexChart
            className="apex-charts"
            options={taskChartOpts}
            series={taskSeries}
            type="bar"
            height={320}
          />
        </div>
      </div>
    </div>
  );
};

export default DashboardChartsSection;
