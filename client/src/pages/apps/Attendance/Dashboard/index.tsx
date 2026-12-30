import { useEffect, useState, useMemo } from "react";
import type { ApexOptions } from "apexcharts";
import ReactApexChart from "react-apexcharts";
import { PageBreadcrumb } from "@/components";
import API from "@/config";

const CHART = {
  emerald: "#059669",
  rose: "#E11D48",
  amber: "#D97706",
  indigo: "#6366F1",
  teal: "#0D9488",
  slate: "#64748B",
  line: "#E2E8F0",
};

export default function AttendanceDashboard() {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<any>({});
  const [attendanceLogs, setAttendanceLogs] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const currentDate = new Date();
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth() + 1;
        const day = currentDate.getDate();
        const [metricsRes, logsRes, leavesRes] = await Promise.all([
          API.get("/volunteer-attendance/dashboard-metrics").catch(() => ({ data: { data: {} } })),
          API.get(`/volunteer-attendance/admin?year=${year}&month=${month}&day=${day}`).catch(() => ({ data: [] })),
          API.get("/volunteer-attendance/leaves").catch(() => ({ data: [] })),
        ]);
        setMetrics(metricsRes.data?.data || {});
        setAttendanceLogs(Array.isArray(logsRes.data?.data) ? logsRes.data.data : []);
        setLeaves(Array.isArray(leavesRes.data?.data) ? leavesRes.data.data : []);
      } catch (err) {
        console.error("Error fetching attendance dashboard data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const totalStaff = metrics.total_staff || 0;
  const presentToday = metrics.present_today || 0;
  const absentToday = metrics.absent_today || 0;
  const onLeaveToday = metrics.on_leave_today || 0;
  const wfhToday = metrics.wfh_today || 0;
  const notYetAccounted = metrics.not_yet_accounted || 0;
  const attendanceRate = metrics.attendance_rate || 0;

  // Donut Chart - Today Status Breakdown
  const donutSeries = useMemo(() => [
    presentToday,
    absentToday,
    onLeaveToday,
    notYetAccounted,
  ], [presentToday, absentToday, onLeaveToday, notYetAccounted]);

  const donutOptions: ApexOptions = useMemo(() => ({
    chart: { type: "donut" },
    labels: ["Present", "Absent", "On Leave", "Not Yet Marked"],
    colors: [CHART.emerald, CHART.rose, CHART.amber, CHART.slate],
    legend: { position: "bottom" },
    dataLabels: { enabled: true },
    plotOptions: {
      pie: {
        donut: {
          labels: {
            show: true,
            total: {
              show: true,
              label: "Total Users",
              formatter: () => `${totalStaff}`
            }
          }
        }
      }
    }
  }), [totalStaff]);

  // Area Chart - Monthly Trend
  const monthlyTrend = metrics.monthly_trend || [];
  const trendCategories = useMemo(() => {
    if (Array.isArray(monthlyTrend) && monthlyTrend.length > 0) {
      return monthlyTrend.map((m: any) => m.month);
    }
    return ["Mar", "Apr", "May", "Jun", "Jul", "Aug"];
  }, [monthlyTrend]);

  const trendData = useMemo(() => {
    if (Array.isArray(monthlyTrend) && monthlyTrend.length > 0) {
      return monthlyTrend.map((m: any) => m.rate);
    }
    return [0, 0, 0, 0, 0, 0];
  }, [monthlyTrend]);

  const trendSeries = useMemo(() => [{
    name: "Attendance Rate (%)",
    data: trendData
  }], [trendData]);

  const trendOptions: ApexOptions = useMemo(() => ({
    chart: { type: "area", toolbar: { show: false } },
    colors: [CHART.teal],
    xaxis: { categories: trendCategories },
    stroke: { curve: "smooth", width: 2 },
    fill: { type: "gradient", gradient: { opacityFrom: 0.4, opacityTo: 0.05 } },
    dataLabels: { enabled: false },
    yaxis: { max: 100, min: 0 }
  }), [trendCategories]);

  const STATUS_META: Record<string, { label: string; dot: string; badge: string; text: string }> = {
    full_day:    { label: "Present",    dot: "#059669", badge: "bg-emerald-50 border-emerald-200", text: "text-emerald-700" },
    half_day:    { label: "Half Day",   dot: "#0D9488", badge: "bg-teal-50 border-teal-200",     text: "text-teal-700" },
    first_half:  { label: "First Half", dot: "#0D9488", badge: "bg-teal-50 border-teal-200",     text: "text-teal-700" },
    second_half: { label: "2nd Half",   dot: "#0D9488", badge: "bg-teal-50 border-teal-200",     text: "text-teal-700" },
    wfh:         { label: "WFH",        dot: "#6366F1", badge: "bg-indigo-50 border-indigo-200", text: "text-indigo-700" },
    leave:       { label: "On Leave",   dot: "#D97706", badge: "bg-amber-50 border-amber-200",   text: "text-amber-700" },
    absent:      { label: "Absent",     dot: "#E11D48", badge: "bg-rose-50 border-rose-200",     text: "text-rose-700" },
  };

  // Today Present vs Absent summary bar chart
  const presentAbsentSeries = useMemo(() => [{
    name: "Count",
    data: [presentToday, absentToday, onLeaveToday],
  }], [presentToday, absentToday, onLeaveToday]);

  const presentAbsentOptions: ApexOptions = useMemo(() => ({
    chart: { type: "bar", toolbar: { show: false } },
    colors: [CHART.emerald, CHART.rose, CHART.amber],
    plotOptions: { bar: { borderRadius: 6, columnWidth: "45%", distributed: true } },
    xaxis: { categories: ["Present", "Absent", "On Leave"], axisBorder: { show: false } },
    yaxis: { labels: { formatter: (v: number) => String(Math.round(v)) } },
    legend: { show: false },
    dataLabels: { enabled: true, formatter: (v: number) => String(Math.round(v)) },
    tooltip: { y: { formatter: (v: number) => `${v} users` } },
  }), [presentToday, absentToday, onLeaveToday]);

  return (
    <>
      <PageBreadcrumb title="Attendance Dashboard" name="Attendance Dashboard" breadCrumbItems={["Apps", "Attendance", "Dashboard"]} />

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        <div className="card p-4 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Active Users</p>
          <h3 className="text-2xl font-bold text-slate-800 dark:text-white mt-2">{totalStaff}</h3>
          <span className="text-xs text-slate-400 mt-1 block">Registered in system</span>
        </div>

        <div className="card p-4 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Present Today</p>
          <h3 className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-2">{presentToday}</h3>
          <span className="text-xs text-emerald-500 mt-1 block">Full &amp; Half Day</span>
        </div>

        <div className="card p-4 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider">Absent Today</p>
          <h3 className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-2">{absentToday}</h3>
          <span className="text-xs text-rose-500 mt-1 block">Marked after cutoff</span>
        </div>

        <div className="card p-4 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
          <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">On Leave</p>
          <h3 className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-2">{onLeaveToday}</h3>
          <span className="text-xs text-amber-500 mt-1 block">Approved Leaves</span>
        </div>

        <div className="card p-4 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Not Yet Marked</p>
          <h3 className="text-2xl font-bold text-slate-500 dark:text-slate-400 mt-2">{notYetAccounted}</h3>
          <span className="text-xs text-slate-400 mt-1 block">Awaiting cutoff time</span>
        </div>

        <div className="card p-4 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
          <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Attendance Rate</p>
          <h3 className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-2">{attendanceRate}%</h3>
          <span className="text-xs text-indigo-500 mt-1 block">Of active users</span>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="card p-5 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
          <h4 className="text-base font-semibold text-slate-800 dark:text-white mb-4">Today's Attendance Status</h4>
          <ReactApexChart options={donutOptions} series={donutSeries} type="donut" height={280} />
        </div>

        <div className="card p-5 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
          <h4 className="text-base font-semibold text-slate-800 dark:text-white mb-4">6-Month Attendance Rate Trend (%)</h4>
          <ReactApexChart options={trendOptions} series={trendSeries} type="area" height={280} />
        </div>

        <div className="card p-5 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
          <h4 className="text-base font-semibold text-slate-800 dark:text-white mb-4">Today's Present vs Absent</h4>
          <ReactApexChart options={presentAbsentOptions} series={presentAbsentSeries} type="bar" height={280} />
        </div>
      </div>

      {/* All Users Attendance - Card Grid */}
      {attendanceLogs.length > 0 && (
        <div className="card p-5 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-base font-semibold text-slate-800 dark:text-white">Today's Attendance – All Users</h4>
            <span className="text-xs text-slate-400">{attendanceLogs.length} records</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
            {attendanceLogs.map((log: any, idx: number) => {
              const s = log.attendance_status || "absent";
              const meta = STATUS_META[s] ?? { label: s, dot: "#64748B", badge: "bg-slate-50 border-slate-200", text: "text-slate-600" };
              const name = log.user_name || log.full_name || log.name || `Staff #${log.user_id}`;
              return (
                <div key={idx} className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border ${meta.badge}`}>
                  <span className="shrink-0 w-2.5 h-2.5 rounded-full" style={{ background: meta.dot }} />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate leading-tight">{name}</p>
                    <p className={`text-[10px] font-medium mt-0.5 ${meta.text}`}>{meta.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Data Tables Row */}
      <div className="grid grid-cols-1 gap-6">
        {/* Recent Leave Requests */}
        <div className="card p-5 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
          <h4 className="text-base font-semibold text-slate-800 dark:text-white mb-4">Recent Leave Requests</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-600 dark:text-slate-300">
              <thead className="text-xs uppercase bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Applicant</th>
                  <th className="px-4 py-3">Leave Type</th>
                  <th className="px-4 py-3">Days</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {leaves.length > 0 ? (
                  leaves.slice(0, 5).map((l: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                      <td className="px-4 py-3 font-medium text-slate-800 dark:text-white">{l.user_name || l.full_name || l.name || l.applicant_name || `Applicant #${l.user_id}`}</td>
                      <td className="px-4 py-3 capitalize">{l.leave_type || 'Casual'}</td>
                      <td className="px-4 py-3">{l.total_days || 1} day(s)</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                          l.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                          l.status === 'rejected' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {l.status || 'Pending'}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-4 py-4 text-center text-slate-400">No recent leave requests</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
