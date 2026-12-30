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

const ExecutiveKpiCards = () => {
  const { data, loading, error } = useDashboard();

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-7">
        {[1, 2, 3, 4].map((i) => (
          <Skel key={i} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  if (error && !data) {
    return null;
  }

  const fundsReceived = parseAmount(data?.site_funds?.all_time_received || data?.donations?.amount);
  const fundsBalance = parseAmount(
    data?.site_funds?.balance ?? (data?.site_funds?.all_time_received ? data?.site_funds?.all_time_received - (data?.site_funds?.all_time_spent || 0) : data?.donations?.amount)
  );

  const totalBeneficiaries = parseCount(data?.beneficiaries?.total);
  const activeBeneficiaries = parseCount(data?.beneficiaries?.active);

  const totalProjects = parseCount(data?.projects?.total);
  const activeProjects = parseCount(data?.projects?.active);
  const budgetTotal = parseAmount(data?.projects?.budget_total);

  const activeVolunteers = parseCount(data?.volunteers?.active || data?.volunteers?.total);
  const openTasks = parseCount(data?.volunteer_tasks?.assigned) + parseCount(data?.volunteer_tasks?.in_progress);

  const kpis = [
    {
      label: "Total Funds Raised",
      value: formatCompactCurrency(fundsReceived),
      sub: `Net Balance: ${formatCompactCurrency(fundsBalance)}`,
      icon: "mgc_gift_line",
      bgColor: "bg-emerald-50 dark:bg-emerald-950/40",
      textColor: "text-emerald-600 dark:text-emerald-400",
      borderColor: "border-emerald-200/90 dark:border-emerald-800/50",
      link: "/apps/donations/dashboard",
      linkText: "Donations Hub",
    },
    {
      label: "Beneficiaries Served",
      value: formatCount(totalBeneficiaries),
      sub: `${formatCount(activeBeneficiaries)} active beneficiaries`,
      icon: "mgc_group_line",
      bgColor: "bg-blue-50 dark:bg-blue-950/40",
      textColor: "text-blue-600 dark:text-blue-400",
      borderColor: "border-blue-200/90 dark:border-blue-800/50",
      link: "/apps/beneficiary-dashboard",
      linkText: "Beneficiaries Hub",
    },
    {
      label: "Active Projects",
      value: formatCount(activeProjects),
      sub: `Budget: ${formatCompactCurrency(budgetTotal)} (${formatCount(totalProjects)} total)`,
      icon: "mgc_clipboard_line",
      bgColor: "bg-indigo-50 dark:bg-indigo-950/40",
      textColor: "text-indigo-600 dark:text-indigo-400",
      borderColor: "border-indigo-200/90 dark:border-indigo-800/50",
      link: "/apps/projects/dashboard",
      linkText: "Projects Hub",
    },
    {
      label: "Volunteers & Field Force",
      value: formatCount(activeVolunteers),
      sub: `${formatCount(openTasks)} tasks in progress`,
      icon: "mgc_user_3_line",
      bgColor: "bg-amber-50 dark:bg-amber-950/40",
      textColor: "text-amber-600 dark:text-amber-400",
      borderColor: "border-amber-200/90 dark:border-amber-800/50",
      link: "/apps/volunteer-dashboard",
      linkText: "Volunteers Hub",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-7">
      {kpis.map((kpi, idx) => (
        <div
          key={idx}
          className={`p-5 rounded-2xl border bg-white dark:bg-slate-800/95 shadow-sm transition-all hover:shadow-md flex flex-col justify-between ${kpi.borderColor}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {kpi.label}
              </p>
              <h3 className="text-3xl font-black text-slate-900 dark:text-slate-100 mt-1.5 tracking-tight">
                {kpi.value}
              </h3>
            </div>
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${kpi.bgColor} ${kpi.textColor}`}
            >
              <i className={`${kpi.icon} text-2xl`}></i>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-xs sm:text-sm">
            <span className="text-slate-500 dark:text-slate-400 truncate font-medium">
              {kpi.sub}
            </span>
            <Link
              to={kpi.link}
              className={`font-bold flex items-center gap-1 hover:underline whitespace-nowrap ml-2 ${kpi.textColor}`}
            >
              {kpi.linkText} <i className="mgc_right_line text-base"></i>
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ExecutiveKpiCards;
