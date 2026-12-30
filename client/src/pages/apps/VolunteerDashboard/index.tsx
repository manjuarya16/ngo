import { useEffect, useState } from "react";
import type { ApexOptions } from "apexcharts";
import ReactApexChart from "react-apexcharts";
import { PageBreadcrumb } from "@/components";
import { API } from "@/config";

const SummaryCard = ({ title, value, subtitle, highlightClass = "", icon }: any) => (
  <div className={`card p-4 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 ${highlightClass}`}>
    <div className="flex items-start justify-between mb-2">
      <h6 className="text-[10px] uppercase font-semibold text-gray-500 truncate">{title}</h6>
      {icon && <i className={`${icon} text-2xl text-slate-400`} />}
    </div>
    <p className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">{value}</p>
    <p className="text-xs text-gray-500 dark:text-gray-400">{subtitle}</p>
  </div>
);

const ChartCard = ({ title, badgeText, badgeColor, children }: any) => (
  <div className="card p-4 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 h-full">
    <div className="flex items-center justify-between mb-3">
      <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-100">{title}</h4>
      {badgeText && (
        <span className={`px-2 py-1 text-[10px] font-semibold rounded ${badgeColor}`}>
          {badgeText}
        </span>
      )}
    </div>
    <div className="h-[300px]">{children}</div>
  </div>
);

const VolunteerDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<any>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await API.get("/volunteer-dashboard");

      if (res.data?.success) {
        setDashboard(res.data.data);
      }
    } catch (error) {
      console.error("Failed to fetch volunteer dashboard", error);
    } finally {
      setLoading(false);
    }
  };

  const volunteers = dashboard?.volunteers ?? {
    total: 0,
    active: 0,
    onHold: 0,
    exited: 0,
    inactive: 0,
    mix: { professional: 0, community: 0, corporate: 0, other: 0 },
  };

  const attendance = dashboard?.attendance ?? {
    total: 0,
    absent: 0,
    fullDay: 0,
    halfDay: 0,
    leave: 0,
  };

  const leaves = dashboard?.leaves ?? {
    total: 0,
    approved: 0,
  };

  const payroll = dashboard?.payroll ?? {
    totalRecords: 0,
    netPay: 0,
    ctc: 0,
  };

  const tasks = dashboard?.tasks ?? {
    total: 0,
    completed: 0,
    inProgress: 0,
    pending: 0,
  };



  const unknownVolunteerCount = volunteers.unknown ?? 0;
  const inactiveVolunteerCount = volunteers.inactive ?? Math.max(
    volunteers.total - volunteers.active - volunteers.onHold - volunteers.exited - unknownVolunteerCount,
    0,
  );

  const statusItems = [
    { label: "Active", value: volunteers.active, color: "#2563eb" },
    { label: "Inactive", value: inactiveVolunteerCount, color: "#f59e0b" },
    { label: "Unknown", value: unknownVolunteerCount, color: "#6b7280" },
  ];

  const visibleStatusItems = statusItems.filter((item) => item.value > 0);
  const displayedStatusItems = visibleStatusItems.length ? visibleStatusItems : statusItems;

  const statusLabels = displayedStatusItems.map((item) => item.label);
  const statusSeries = displayedStatusItems.map((item) => item.value);
  const statusColors = displayedStatusItems.map((item) => item.color);

  const attendanceSeries = [
    attendance.fullDay,
    attendance.halfDay,
    attendance.leave,
    attendance.absent,
  ];

  const typeSeries = [
    volunteers.mix.professional,
    volunteers.mix.community,
    volunteers.mix.corporate,
    volunteers.mix.other,
  ];

  const taskSeries = [
    tasks.completed,
    tasks.inProgress,
    tasks.pending,
  ];

  const statusOptions: ApexOptions = {
    chart: { type: "donut", height: 260 },
    labels: statusLabels,
    colors: statusColors,
    legend: { position: "bottom", fontSize: "12px", markers: { size: 4 } },
    dataLabels: { enabled: false },
    stroke: { width: 4 },
  };

  const attendanceOptions: ApexOptions = {
    chart: { type: "donut", height: 260 },
    labels: ["Full day", "Half day", "Leave", "Absent"],
    colors: ["#0ea5e9", "#22c55e", "#f59e0b", "#ef4444"],
    legend: { position: "bottom", fontSize: "12px", markers: { size: 4 } },
    dataLabels: { enabled: false },
    stroke: { width: 4 },
  };

  const typeOptions: ApexOptions = {
    chart: { type: "donut", height: 260 },
    labels: ["Professional", "Community", "Corporate", "Other"],
    colors: ["#8b5cf6", "#38bdf8", "#22c55e", "#fb923c"],
    legend: { position: "bottom", fontSize: "12px", markers: { size: 4 } },
    dataLabels: { enabled: false },
    stroke: { width: 4 },
  };

  const taskOptions: ApexOptions = {
    chart: { type: "donut", height: 260 },
    labels: ["Completed", "In Progress", "Pending"],
    colors: ["#22c55e", "#3b82f6", "#f59e0b"],
    legend: { position: "bottom", fontSize: "12px", markers: { size: 4 } },
    dataLabels: { enabled: false },
    stroke: { width: 4 },
  };

  const formatLakhs = (amt: number) => `${(amt / 100000).toFixed(2)}L`;

  const calculateApprovalRate = () => {
    if (leaves.total === 0) return 0;
    return Math.round((leaves.approved / leaves.total) * 100);
  };

  return (
    <div className="flex flex-col w-full overflow-x-hidden">
      <PageBreadcrumb title="Volunteers Dashboard" name="Volunteers Dashboard" breadCrumbItems={["Apps", "Volunteer"]} />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
        <SummaryCard
          title="Active Volunteers"
          value={
            <span>
              {volunteers.active} <span className="text-gray-400 text-lg">/ {volunteers.total}</span>
            </span>
          }
          subtitle=""
          highlightClass="border-green-600"
        />

        {/* <SummaryCard
          title="Attendance Entries"
          value={attendance.total}
          subtitle={<span className="text-red-600 font-semibold">{attendance.absent} marked absent</span>}
          highlightClass="border-slate-300"
        />

        <SummaryCard
          title="Leave Requests"
          value={leaves.total}
          subtitle={<span className="text-emerald-600 font-semibold">{calculateApprovalRate()}% approved</span>}
          highlightClass="border-slate-300"
        /> */}

        {/* <SummaryCard
          title="Volunteer Payroll"
          value={`₹${formatLakhs(payroll.netPay)}`}
          subtitle={`${payroll.totalRecords} salary records`}
          highlightClass="border-slate-300"
        /> */}
      </div>



      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 mb-4">
        <ChartCard title="Volunteer status" badgeText="VOLUNTEER-ONLY" badgeColor="bg-gray-100 text-gray-600 border-gray-300">
          <ReactApexChart options={statusOptions} series={statusSeries} type="donut" height={260} />
        </ChartCard>

        <ChartCard title="Attendance breakdown (This Month)" badgeText="CURRENT MONTH" badgeColor="bg-blue-100 text-blue-600 border-blue-300">
          <div className="text-xs text-gray-500 mb-2">Full day / half day / leave / absent</div>
          <ReactApexChart options={attendanceOptions} series={attendanceSeries} type="donut" height={260} />
        </ChartCard>

        <ChartCard title="Volunteer type mix" badgeText="VOLUNTEER-ONLY" badgeColor="bg-gray-100 text-gray-600 border-gray-300">
          <ReactApexChart options={typeOptions} series={typeSeries} type="donut" height={260} />
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-4">
        <ChartCard title="Volunteer Tasks" badgeText="TASKS" badgeColor="bg-blue-50 text-blue-700 border-blue-200">
          <div className="bg-blue-50 text-blue-800 p-2 rounded text-[10px] mb-2">
            Task completion status for all assigned volunteers.
          </div>
          <ReactApexChart options={taskOptions} series={taskSeries} type="donut" height={260} />
        </ChartCard>
      </div>
    </div>
  );
};

export default VolunteerDashboard;
