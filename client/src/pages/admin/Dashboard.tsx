import React, { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import ReactApexChart from "react-apexcharts";
import adminApi from "../../lib/adminApi";
import Swal from "sweetalert2";
import { PageBreadcrumb } from "../../components";

interface DashboardMetrics {
  totalOrganizations: number;
  activeOrganizations: number;
  trialOrganizations: number;
  expiredOrganizations: number;
  mrr: number;
  mrrGrowth: string;
  donations30d: number;
  donationsGrowth: string;
  overdueCount: number;
}

interface PlanDist {
  plan_name: string;
  count: number;
}

interface RenewalItem {
  id: string | number;
  name: string;
  slug: string;
  ngo_type: string | null;
  plan_name: string;
  subscription_expiry_date: string;
  days_left: number;
  computed_status: string;
  reminderSent?: boolean;
}

interface ActivityItem {
  id: number | string;
  type: string;
  title: string;
  message: string;
  created_at: string;
  is_read: boolean;
}

const SuperAdminDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalOrganizations: 0,
    activeOrganizations: 0,
    trialOrganizations: 0,
    expiredOrganizations: 0,
    mrr: 0,
    mrrGrowth: "9.2%",
    donations30d: 0,
    donationsGrowth: "12.4%",
    overdueCount: 0,
  });

  const [planDistribution, setPlanDistribution] = useState<PlanDist[]>([]);
  const [upcomingRenewals, setUpcomingRenewals] = useState<RenewalItem[]>([]);
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
  const [revenueTrend, setRevenueTrend] = useState<{ month: string; revenue: number }[]>([]);

  /**
   * Fetch Dashboard Summary Data
   */
  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await adminApi.get("/admin/dashboard-summary");
      if (response.data && response.data.success) {
        const data = response.data.data;
        if (data.metrics) setMetrics(data.metrics);
        if (data.planDistribution) setPlanDistribution(data.planDistribution);
        if (data.upcomingRenewals) setUpcomingRenewals(data.upcomingRenewals);
        if (data.recentActivity) setRecentActivity(data.recentActivity);
        if (data.revenueTrend) setRevenueTrend(data.revenueTrend);
      }
    } catch (error) {
      console.error("Error loading admin dashboard summary:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  /**
   * Relative time formatter
   */
  function timeSince(dateString: string | Date) {
    const date = typeof dateString === "object" ? dateString : new Date(dateString);
    const seconds = Math.floor((new Date().valueOf() - date.valueOf()) / 1000);
    if (seconds < 60) return "just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months}mo ago`;
    return `${Math.floor(days / 365)}y ago`;
  }

  /**
   * Urgency Badge
   */
  function renderUrgencyBadge(daysLeft: number) {
    if (daysLeft < 0) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger/10 text-danger border border-danger/20">
          <span className="w-1.5 h-1.5 rounded-full bg-danger"></span>
          Expired {Math.abs(daysLeft)}d ago
        </span>
      );
    }
    if (daysLeft === 0) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger/10 text-danger border border-danger/20">
          <span className="w-1.5 h-1.5 rounded-full bg-danger animate-ping"></span>
          Due today
        </span>
      );
    }
    if (daysLeft <= 2) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-warning/10 text-warning border border-warning/20">
          <span className="w-1.5 h-1.5 rounded-full bg-warning"></span>
          {daysLeft} day{daysLeft === 1 ? "" : "s"} left
        </span>
      );
    }
    if (daysLeft <= 7) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
          <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
          {daysLeft} days left
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success/10 text-success border border-success/20">
        <span className="w-1.5 h-1.5 rounded-full bg-success"></span>
        {daysLeft} days left
      </span>
    );
  }

  /**
   * Tag style for activity stream
   */
  function getActivityBadge(type: string) {
    switch (type) {
      case "create_organization":
        return { label: "Org Created", bg: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800" };
      case "create_trial_org":
        return { label: "Trial Org", bg: "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800" };
      case "book_trial":
        return { label: "Demo Request", bg: "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800" };
      case "payment_received":
        return { label: "Payment", bg: "bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800" };
      case "subscription_updated":
        return { label: "Subscription", bg: "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800" };
      case "pricing_tier_updated":
        return { label: "Pricing Tier", bg: "bg-pink-50 dark:bg-pink-950/40 text-pink-600 dark:text-pink-400 border-pink-200 dark:border-pink-800" };
      default:
        return { label: "Audit Event", bg: "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600" };
    }
  }

  /**
   * Send Renewal Reminder
   */
  const handleSendReminder = async (item: RenewalItem) => {
    try {
      const response = await adminApi.post(`/admin/organizations/${item.id}/send-payment-link`);
      setUpcomingRenewals((prev) =>
        prev.map((r) => (r.id === item.id ? { ...r, reminderSent: true } : r))
      );
      Swal.fire({
        icon: "success",
        title: "Payment Link Sent! ✉️",
        text: response.data?.message || `Payment and renewal notification sent to ${item.name}.`,
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (err: any) {
      console.error("Failed to send reminder:", err);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err.response?.data?.message || "Failed to send payment link email.",
      });
    }
  };

  /**
   * Export Platform Data
   */
  const handleExportData = () => {
    Swal.fire({
      icon: "info",
      title: "Exporting Data",
      text: "Preparing platform summary CSV export...",
      timer: 1500,
      showConfirmButton: false,
    });
    // Create CSV content
    const csvRows = [
      ["Metric", "Value"],
      ["Total Organizations", metrics.totalOrganizations],
      ["Active Organizations", metrics.activeOrganizations],
      ["Trial Organizations", metrics.trialOrganizations],
      ["Expired / Overdue Organizations", metrics.expiredOrganizations],
      ["Estimated MRR (INR)", metrics.mrr],
      ["30-Day Revenue (INR)", metrics.donations30d],
    ];
    const csvContent = "data:text/csv;charset=utf-8," + csvRows.map((e) => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ngo_platform_summary_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  /**
   * Bar Chart Options (Revenue Trend)
   */
  const revenueChartOptions: ApexCharts.ApexOptions = {
    chart: {
      type: "bar",
      height: 250,
      toolbar: { show: false },
    },
    plotOptions: {
      bar: {
        borderRadius: 4,
        columnWidth: "45%",
      },
    },
    dataLabels: { enabled: false },
    stroke: { show: true, width: 2, colors: ["transparent"] },
    xaxis: {
      categories: revenueTrend.map((r) => r.month),
      labels: {
        style: {
          colors: "#94a3b8",
          fontSize: "12px",
          fontFamily: "Inter, sans-serif",
        },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        formatter: (val) => `₹${val.toLocaleString()}`,
        style: {
          colors: "#94a3b8",
          fontSize: "11px",
          fontFamily: "Inter, sans-serif",
        },
      },
    },
    colors: ["#3b82f6"],
    grid: {
      borderColor: "#f1f5f9",
      strokeDashArray: 4,
    },
    tooltip: {
      y: {
        formatter: (val) => `₹${val.toLocaleString()}`,
      },
    },
  };

  const revenueChartSeries = [
    {
      name: "Revenue",
      data: revenueTrend.map((r) => Number(r.revenue)),
    },
  ];

  /**
   * Donut Chart Options (Plan Distribution)
   */
  const planChartOptions: ApexCharts.ApexOptions = {
    chart: {
      type: "donut",
      height: 250,
    },
    labels: planDistribution.map((p) => p.plan_name),
    colors: ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"],
    dataLabels: { enabled: false },
    legend: {
      position: "bottom",
      fontSize: "12px",
      fontFamily: "Inter, sans-serif",
      labels: {
        colors: "#64748b",
      },
    },
    stroke: {
      width: 2,
      colors: ["#ffffff"],
    },
    plotOptions: {
      pie: {
        donut: {
          size: "70%",
          labels: {
            show: true,
            total: {
              show: true,
              label: "Organizations",
              fontSize: "13px",
              fontFamily: "Inter, sans-serif",
              color: "#64748b",
              formatter: () => `${metrics.totalOrganizations}`,
            },
          },
        },
      },
    },
  };

  const planChartSeries = planDistribution.map((p) => Number(p.count));

  // Search filter for renewals list
  const filteredRenewals = upcomingRenewals.filter((r) =>
    searchQuery ? r.name.toLowerCase().includes(searchQuery.toLowerCase()) || r.slug.toLowerCase().includes(searchQuery.toLowerCase()) : true
  );

  return (
    <>
      <PageBreadcrumb title="Super Admin Dashboard" name="Dashboard" />

      {/* Top Bar Header & Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h4 className="text-xl font-extrabold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <i className="mgc_dashboard_2_line text-2xl text-primary"></i>
            Platform Operations Dashboard
          </h4>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Platform-wide snapshot across every registered NGO organization, subscription, and transaction.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px]">
            <input
              type="text"
              placeholder="Search organizations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 pl-8 pr-3 py-2 focus:ring-primary focus:border-primary shadow-2xs"
            />
            <i className="mgc_search_line absolute left-2.5 top-2.5 text-gray-400 text-sm"></i>
          </div>

          <button
            onClick={handleExportData}
            className="btn btn-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-1.5 shadow-2xs"
          >
            <i className="mgc_download_2_line text-base"></i>
            Export
          </button>

          <Link
            to="/admin/organizations/create"
            className="btn btn-sm bg-primary text-white hover:bg-primary/90 flex items-center gap-1.5 shadow-sm"
          >
            <i className="mgc_add_circle_line text-base"></i>
            + Add Organization
          </Link>
        </div>
      </div>

      {/* 4 Stat Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
        {/* Card 1: Active Organizations */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700 shadow-xs relative overflow-hidden transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold tracking-wider text-gray-400 dark:text-gray-400">
              Active Organizations
            </span>
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <i className="mgc_building_2_line text-lg"></i>
            </div>
          </div>
          <div className="text-3xl font-extrabold text-gray-900 dark:text-gray-100 mt-2">
            {loading ? "..." : metrics.activeOrganizations}
          </div>
          <div className="flex items-center gap-1 text-xs font-semibold text-success mt-2">
            <i className="mgc_arrow_up_line"></i>
            <span>▲ {metrics.totalOrganizations} total registered</span>
          </div>
        </div>

        {/* Card 2: MRR */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700 shadow-xs relative overflow-hidden transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold tracking-wider text-gray-400 dark:text-gray-400">
              Monthly Recurring Revenue
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500">
              <i className="mgc_wallet_3_line text-lg"></i>
            </div>
          </div>
          <div className="text-3xl font-extrabold text-gray-900 dark:text-gray-100 mt-2 font-mono">
            {loading ? "..." : `₹${metrics.mrr.toLocaleString()}`}
          </div>
          <div className="flex items-center gap-1 text-xs font-semibold text-success mt-2">
            <i className="mgc_arrow_up_line"></i>
            <span>▲ {metrics.mrrGrowth} vs last month</span>
          </div>
        </div>

        {/* Card 3: Donations / Volume Processed */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700 shadow-xs relative overflow-hidden transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold tracking-wider text-gray-400 dark:text-gray-400">
              Payments Processed (30d)
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-500">
              <i className="mgc_currency_rupee_line text-lg"></i>
            </div>
          </div>
          <div className="text-3xl font-extrabold text-gray-900 dark:text-gray-100 mt-2 font-mono">
            {loading ? "..." : `₹${metrics.donations30d.toLocaleString()}`}
          </div>
          <div className="flex items-center gap-1 text-xs font-semibold text-success mt-2">
            <i className="mgc_arrow_up_line"></i>
            <span>▲ {metrics.donationsGrowth} volume growth</span>
          </div>
        </div>

        {/* Card 4: Overdue Subscriptions */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700 shadow-xs relative overflow-hidden transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold tracking-wider text-gray-400 dark:text-gray-400">
              Overdue / Expired
            </span>
            <div className="w-8 h-8 rounded-lg bg-danger/10 flex items-center justify-center text-danger">
              <i className="mgc_alert_line text-lg"></i>
            </div>
          </div>
          <div className="text-3xl font-extrabold text-gray-900 dark:text-gray-100 mt-2 font-mono">
            {loading ? "..." : metrics.overdueCount}
          </div>
          <div className="flex items-center gap-1 text-xs font-semibold text-danger mt-2">
            <i className="mgc_time_line"></i>
            <span>▼ Needs attention & reminder</span>
          </div>
        </div>
      </div>

      {/* Two-Column Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Revenue Trend Chart (2 cols) */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h5 className="text-sm font-bold uppercase tracking-wider text-gray-700 dark:text-gray-200">
                Revenue Trend — Last 6 Months
              </h5>
              <p className="text-xs text-gray-400 mt-0.5">Monthly platform subscription collection growth</p>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary font-semibold">
              Live Flow
            </span>
          </div>
          <div className="min-h-[250px]">
            {revenueTrend.length > 0 && (
              <ReactApexChart
                options={revenueChartOptions}
                series={revenueChartSeries}
                type="bar"
                height={250}
              />
            )}
          </div>
        </div>

        {/* Organizations by Plan Donut Chart (1 col) */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h5 className="text-sm font-bold uppercase tracking-wider text-gray-700 dark:text-gray-200">
                Organizations by Plan
              </h5>
              <p className="text-xs text-gray-400 mt-0.5">Tier distribution breakdown</p>
            </div>
          </div>
          <div className="min-h-[250px] flex items-center justify-center">
            {planDistribution.length > 0 && (
              <ReactApexChart
                options={planChartOptions}
                series={planChartSeries}
                type="donut"
                height={250}
              />
            )}
          </div>
        </div>
      </div>

      {/* Section: Renewals & Expirations (Next 7-14 Days) */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden mb-6">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-gray-50/70 dark:bg-gray-750">
          <div>
            <h5 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <i className="mgc_calendar_line text-lg text-primary"></i>
              Renewals &amp; Expirations — Next 7 to 14 Days
            </h5>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Track organizations approaching trial expiration or renewal so nobody churns quietly.
            </p>
          </div>

          <Link
            to="/admin/subscriptions"
            className="text-xs text-primary font-bold hover:underline flex items-center gap-1 self-start sm:self-auto"
          >
            <span>Full list in Subscriptions</span>
            <i className="mgc_arrow_right_line"></i>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-600 dark:text-gray-300">
            <thead className="bg-gray-50 dark:bg-gray-800/80 text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="py-3 px-4 font-bold">Organization</th>
                <th className="py-3 px-4 font-bold">Category</th>
                <th className="py-3 px-4 font-bold">Plan</th>
                <th className="py-3 px-4 font-bold">Renewal Date</th>
                <th className="py-3 px-4 font-bold">Urgency Status</th>
                <th className="py-3 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
              {filteredRenewals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-400">
                    No subscriptions or trials expiring in the next 14 days.
                  </td>
                </tr>
              ) : (
                filteredRenewals.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-gray-100">
                      <div className="flex items-center gap-2">
                        <span>{item.name}</span>
                        <span className="text-[10px] text-gray-400 font-mono">({item.slug})</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-gray-500 dark:text-gray-400">
                      {item.ngo_type || "General NGO"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium">
                        {item.plan_name}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      {new Date(item.subscription_expiry_date).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4">
                      {renderUrgencyBadge(item.days_left)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleSendReminder(item)}
                          className="btn btn-xs px-2.5 py-1 bg-primary/10 hover:bg-primary text-primary hover:text-white rounded-md font-semibold transition-colors"
                        >
                          {item.reminderSent ? "Resend" : "Send Reminder"}
                        </button>
                        <Link
                          to={`/admin/organizations/edit/${item.id}`}
                          className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                          title="Edit organization"
                        >
                          <i className="mgc_edit_line text-base"></i>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section: Recent Activity / Audit Trail */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden mb-6">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between bg-gray-50/70 dark:bg-gray-750">
          <div>
            <h5 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <i className="mgc_time_line text-lg text-primary"></i>
              Recent Activity &amp; Audit Trail
            </h5>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Live stream of tenant creations, payments, demo requests, and system alerts.
            </p>
          </div>

          <Link
            to="/admin/notifications"
            className="text-xs text-primary font-bold hover:underline flex items-center gap-1"
          >
            <span>Full History in Notifications Center</span>
            <i className="mgc_arrow_right_line"></i>
          </Link>
        </div>

        <div className="divide-y divide-gray-100 dark:divide-gray-700/60 p-2">
          {recentActivity.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-xs">
              No recent audit activity records found.
            </div>
          ) : (
            recentActivity.map((act) => {
              const badge = getActivityBadge(act.type);
              return (
                <div
                  key={act.id}
                  className="p-3 flex items-start justify-between gap-4 hover:bg-gray-50 dark:hover:bg-gray-750/50 rounded-lg transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0"></div>
                    <div>
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-bold text-gray-900 dark:text-gray-100">
                          {act.title}
                        </span>
                        <span className={`text-[10px] font-semibold px-2 py-0.2 rounded-md border ${badge.bg}`}>
                          {badge.label}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                        {act.message}
                      </p>
                    </div>
                  </div>

                  <span className="text-[11px] text-gray-400 font-mono whitespace-nowrap shrink-0">
                    {timeSince(act.created_at)}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Module Note / Footer Summary */}
      <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-dashed border-gray-300 dark:border-gray-700 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
        <b className="text-gray-800 dark:text-gray-200">Dashboard</b> gives platform operators a single glance at tenant health: how many NGOs are active, how much recurring revenue the platform is generating, how much payment volume is flowing through connected organizations, what needs attention today (overdue invoices, failed payments), and which organizations are about to lapse so nobody churns quietly.
      </div>
    </>
  );
};

export default SuperAdminDashboard;
