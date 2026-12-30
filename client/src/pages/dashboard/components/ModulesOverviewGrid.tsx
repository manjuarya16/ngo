import React from "react";
import { Link } from "react-router-dom";
import { useDashboard } from "../useDashboard";
import {
  formatCompactCurrency,
  formatCount,
  parseAmount,
  parseCount,
  Skel,
} from "./shared";

interface ModuleCardDef {
  id: string;
  title: string;
  category: string;
  icon: string;
  themeColor: {
    bg: string;
    text: string;
    border: string;
    badge: string;
    btnHover: string;
  };
  metrics: Array<{ label: string; value: string; tone?: "normal" | "warn" | "success" }>;
  dashboardUrl: string;
  manageUrl: string;
  manageLabel: string;
}

const ModulesOverviewGrid = () => {
  const { data, loading, error } = useDashboard();

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-7">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <Skel key={i} className="h-52 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  if (error && !data) {
    return null;
  }

  // Stock
  const stockItems = parseCount(data?.stock?.total_items);
  const stockQty = parseAmount(data?.stock?.total_stock);
  const stockLow = parseCount(data?.stock?.low_stock_items);

  // Assets
  const assetItems = parseCount(data?.assets?.total_items ?? data?.stock?.fixed_assets_count);
  const assetQty = parseAmount(data?.assets?.total_qty ?? data?.stock?.fixed_assets_qty);

  // Volunteers
  const volTotal = parseCount(data?.volunteers?.total);
  const volActive = parseCount(data?.volunteers?.active);
  const volTasksAssigned = parseCount(data?.volunteer_tasks?.assigned);
  const volTasksInProg = parseCount(data?.volunteer_tasks?.in_progress);
  const volOpenTasks = volTasksAssigned + volTasksInProg;

  // Attendance
  const attToday = parseCount(data?.attendance?.today_present);
  const attTotal = parseCount(data?.attendance?.total_records);

  // Salaries
  const salDisbursed = parseAmount(data?.salaries?.total_disbursed);
  const salPaidCount = parseCount(data?.salaries?.paid_count);
  const salTotalRecords = parseCount(data?.salaries?.total_records);

  const modules: ModuleCardDef[] = [
    {
      id: "beneficiaries",
      title: "Beneficiaries",
      category: "Social Impact",
      icon: "mgc_group_line",
      themeColor: {
        bg: "bg-blue-50 dark:bg-blue-950/40",
        text: "text-blue-600 dark:text-blue-400",
        border: "border-blue-200/90 dark:border-blue-800/50",
        badge: "bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300",
        btnHover: "hover:bg-blue-100 dark:hover:bg-blue-900/40",
      },
      metrics: [
        { label: "Total", value: formatCount(parseCount(data?.beneficiaries?.total)) },
        { label: "Active", value: formatCount(parseCount(data?.beneficiaries?.active)), tone: "success" },
        { label: "Pending", value: formatCount(parseCount(data?.beneficiaries?.pending)), tone: parseCount(data?.beneficiaries?.pending) > 0 ? "warn" : "normal" },
      ],
      dashboardUrl: "/apps/beneficiary-dashboard",
      manageUrl: "/apps/beneficiary",
      manageLabel: "Beneficiary List",
    },
    {
      id: "donations",
      title: "Donations & Donors",
      category: "Funds & Donors",
      icon: "mgc_gift_line",
      themeColor: {
        bg: "bg-emerald-50 dark:bg-emerald-950/40",
        text: "text-emerald-600 dark:text-emerald-400",
        border: "border-emerald-200/90 dark:border-emerald-800/50",
        badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300",
        btnHover: "hover:bg-emerald-100 dark:hover:bg-emerald-900/40",
      },
      metrics: [
        { label: "Total Raised", value: formatCompactCurrency(parseAmount(data?.donations?.amount)) },
        { label: "This Month", value: formatCompactCurrency(parseAmount(data?.donations?.month_amount)), tone: "success" },
        { label: "Donors", value: formatCount(parseCount(data?.donors?.total || data?.donations?.donors)) },
      ],
      dashboardUrl: "/apps/donations/dashboard",
      manageUrl: "/apps/donations",
      manageLabel: "Donations List",
    },
    {
      id: "projects",
      title: "Projects & Programs",
      category: "Operations",
      icon: "mgc_clipboard_line",
      themeColor: {
        bg: "bg-indigo-50 dark:bg-indigo-950/40",
        text: "text-indigo-600 dark:text-indigo-400",
        border: "border-indigo-200/90 dark:border-indigo-800/50",
        badge: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300",
        btnHover: "hover:bg-indigo-100 dark:hover:bg-indigo-900/40",
      },
      metrics: [
        { label: "Active", value: formatCount(parseCount(data?.projects?.active)), tone: "success" },
        { label: "Completed", value: formatCount(parseCount(data?.projects?.completed)) },
        { label: "Total Budget", value: formatCompactCurrency(parseAmount(data?.projects?.budget_total)) },
      ],
      dashboardUrl: "/apps/projects/dashboard",
      manageUrl: "/apps/projects",
      manageLabel: "Projects Register",
    },
    {
      id: "stock",
      title: "Stock Management",
      category: "Inventory",
      icon: "mgc_box_3_line",
      themeColor: {
        bg: "bg-teal-50 dark:bg-teal-950/40",
        text: "text-teal-600 dark:text-teal-400",
        border: "border-teal-200/90 dark:border-teal-800/50",
        badge: "bg-teal-100 text-teal-700 dark:bg-teal-900/60 dark:text-teal-300",
        btnHover: "hover:bg-teal-100 dark:hover:bg-teal-900/40",
      },
      metrics: [
        { label: "Items", value: formatCount(stockItems) },
        { label: "Stock Qty", value: formatCount(stockQty) },
        { label: "Low Stock", value: formatCount(stockLow), tone: stockLow > 0 ? "warn" : "normal" },
      ],
      dashboardUrl: "/apps/stock-dashboard",
      manageUrl: "/apps/stock-management",
      manageLabel: "Stock Items",
    },
    {
      id: "assets",
      title: "Asset Management",
      category: "Fixed Assets",
      icon: "mgc_computer_line",
      themeColor: {
        bg: "bg-purple-50 dark:bg-purple-950/40",
        text: "text-purple-600 dark:text-purple-400",
        border: "border-purple-200/90 dark:border-purple-800/50",
        badge: "bg-purple-100 text-purple-700 dark:bg-purple-900/60 dark:text-purple-300",
        btnHover: "hover:bg-purple-100 dark:hover:bg-purple-900/40",
      },
      metrics: [
        { label: "Asset Types", value: formatCount(assetItems) },
        { label: "Total Units", value: formatCount(assetQty) },
        { label: "Status", value: "Tracked", tone: "success" },
      ],
      dashboardUrl: "/apps/asset-management/dashboard",
      manageUrl: "/apps/asset-management",
      manageLabel: "Asset Inventory",
    },
    {
      id: "volunteers",
      title: "Volunteer Management",
      category: "Workforce",
      icon: "mgc_user_3_line",
      themeColor: {
        bg: "bg-amber-50 dark:bg-amber-950/40",
        text: "text-amber-600 dark:text-amber-400",
        border: "border-amber-200/90 dark:border-amber-800/50",
        badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300",
        btnHover: "hover:bg-amber-100 dark:hover:bg-amber-900/40",
      },
      metrics: [
        { label: "Volunteers", value: formatCount(volTotal) },
        { label: "Active", value: formatCount(volActive), tone: "success" },
        { label: "Open Tasks", value: formatCount(volOpenTasks), tone: volOpenTasks > 0 ? "warn" : "normal" },
      ],
      dashboardUrl: "/apps/volunteer-dashboard",
      manageUrl: "/apps/volunteers",
      manageLabel: "Volunteers List",
    },
    {
      id: "attendance",
      title: "Attendance Register",
      category: "Daily Operations",
      icon: "mgc_calendar_line",
      themeColor: {
        bg: "bg-rose-50 dark:bg-rose-950/40",
        text: "text-rose-600 dark:text-rose-400",
        border: "border-rose-200/90 dark:border-rose-800/50",
        badge: "bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300",
        btnHover: "hover:bg-rose-100 dark:hover:bg-rose-900/40",
      },
      metrics: [
        { label: "Today", value: formatCount(attToday), tone: "success" },
        { label: "Total Logs", value: formatCount(attTotal) },
        { label: "Status", value: "Active", tone: "normal" },
      ],
      dashboardUrl: "/apps/attendance/dashboard",
      manageUrl: "/apps/attendance-management",
      manageLabel: "Attendance Log",
    },
    {
      id: "salary",
      title: "Salary & Payroll",
      category: "Compensation",
      icon: "mgc_bank_card_line",
      themeColor: {
        bg: "bg-cyan-50 dark:bg-cyan-950/40",
        text: "text-cyan-600 dark:text-cyan-400",
        border: "border-cyan-200/90 dark:border-cyan-800/50",
        badge: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/60 dark:text-cyan-300",
        btnHover: "hover:bg-cyan-100 dark:hover:bg-cyan-900/40",
      },
      metrics: [
        { label: "Disbursed", value: formatCompactCurrency(salDisbursed) },
        { label: "Paid Slips", value: formatCount(salPaidCount), tone: "success" },
        { label: "Records", value: formatCount(salTotalRecords) },
      ],
      dashboardUrl: "/apps/salary-management/dashboard",
      manageUrl: "/apps/salary-management",
      manageLabel: "Payroll Management",
    },
  ];

  return (
    <div className="mb-7">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Modules Overview
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Operational metrics and quick navigation across all core NGO modules
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {modules.map((m) => (
          <div
            key={m.id}
            className={`p-5 rounded-2xl border bg-white dark:bg-slate-800/95 shadow-sm transition-all hover:shadow-md flex flex-col justify-between ${m.themeColor.border}`}
          >
            {/* Header */}
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${m.themeColor.bg} ${m.themeColor.text}`}
                  >
                    <i className={`${m.icon} text-xl`}></i>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                      {m.title}
                    </h3>
                    <span className="text-xs uppercase tracking-wider text-slate-400 font-bold">
                      {m.category}
                    </span>
                  </div>
                </div>
              </div>

              {/* Stat Grid with Clear, Legible Typography */}
              <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-750/80 border border-slate-100 dark:border-slate-700/60 mb-4">
                {m.metrics.map((stat, i) => (
                  <div key={i} className="text-center">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {stat.label}
                    </p>
                    <p
                      className={`text-base font-black mt-1 ${
                        stat.tone === "success"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : stat.tone === "warn"
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-slate-900 dark:text-slate-100"
                      }`}
                    >
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-2">
              <Link
                to={m.dashboardUrl}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1 transition-all ${m.themeColor.text} ${m.themeColor.btnHover}`}
              >
                <span>Dashboard</span>
                <i className="mgc_arrow_right_line text-sm"></i>
              </Link>
              <Link
                to={m.manageUrl}
                className="px-2.5 py-1.5 rounded-lg text-xs sm:text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 font-semibold transition-colors"
              >
                {m.manageLabel}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ModulesOverviewGrid;
