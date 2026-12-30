import React from "react";
import { Link } from "react-router-dom";
import { useDashboard } from "../useDashboard";
import {
  formatCompactCurrency,
  formatCount,
  parseAmount,
  parseCount,
} from "./shared";

const FinancialOperationalSummary = () => {
  const { data, loading, error } = useDashboard();

  if (loading || (error && !data)) return null;

  const fundsReceived = parseAmount(data?.site_funds?.all_time_received || data?.donations?.amount);
  const fundsSpent = parseAmount(data?.site_funds?.all_time_spent || data?.expenses?.total);
  const fundsBalance = parseAmount(
    data?.site_funds?.balance ?? (fundsReceived - fundsSpent)
  );

  const branchesActive = parseCount(data?.branches?.active);
  const branchesTotal = parseCount(data?.branches?.total);
  const deptActive = parseCount(data?.departments?.active);
  const deptTotal = parseCount(data?.departments?.total);

  const spentPercent = fundsReceived > 0 ? Math.min(100, Math.round((fundsSpent / fundsReceived) * 100)) : 0;
  const balancePercent = Math.max(0, 100 - spentPercent);

  const shortcuts = [
    { label: "New Beneficiary", icon: "mgc_user_add_line", url: "/apps/beneficiary", color: "text-blue-600 bg-blue-50 dark:bg-blue-900/30" },
    { label: "Record Donation", icon: "mgc_gift_line", url: "/apps/donations", color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30" },
    { label: "Create Project", icon: "mgc_clipboard_line", url: "/apps/projects", color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-900/30" },
    { label: "Stock Entry", icon: "mgc_box_3_line", url: "/apps/stock-management", color: "text-teal-600 bg-teal-50 dark:bg-teal-900/30" },
    { label: "Mark Attendance", icon: "mgc_calendar_line", url: "/apps/attendance-management", color: "text-rose-600 bg-rose-50 dark:bg-rose-900/30" },
    { label: "Manage Roles", icon: "mgc_safe_shield_line", url: "/management/roles", color: "text-purple-600 bg-purple-50 dark:bg-purple-900/30" },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-8">
      {/* 1. Funds & Financial Flow */}
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/95 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <i className="mgc_wallet_3_line text-primary text-lg"></i> Funds & Expense Flow
            </h3>
            <Link
              to="/apps/finance/transaction-ledger"
              className="text-xs sm:text-sm text-primary hover:underline font-bold flex items-center gap-0.5"
            >
              Ledger <i className="mgc_arrow_right_line text-sm"></i>
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-2 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-750/80 border border-slate-100 dark:border-slate-700/60 mb-4 text-center">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400 font-bold">Received</p>
              <p className="text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {formatCompactCurrency(fundsReceived)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400 font-bold">Spent</p>
              <p className="text-sm sm:text-base font-black text-rose-600 dark:text-rose-400 mt-1">
                {formatCompactCurrency(fundsSpent)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400 font-bold">Net Balance</p>
              <p className="text-sm sm:text-base font-black text-primary dark:text-blue-400 mt-1">
                {formatCompactCurrency(fundsBalance)}
              </p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="space-y-1.5 mt-2">
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 font-semibold">
              <span>Fund Utilization</span>
              <span>{spentPercent}% spent / {balancePercent}% available</span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden flex">
              <div
                style={{ width: `${spentPercent}%` }}
                className="bg-rose-500 h-full rounded-l-full transition-all"
                title={`Spent: ${spentPercent}%`}
              ></div>
              <div
                style={{ width: `${balancePercent}%` }}
                className="bg-emerald-500 h-full rounded-r-full transition-all"
                title={`Available: ${balancePercent}%`}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Organization Structure */}
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/95 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <i className="mgc_building_1_line text-indigo-500 text-lg"></i> Organization Network
            </h3>
            <Link
              to="/management/branches"
              className="text-xs sm:text-sm text-primary hover:underline font-bold flex items-center gap-0.5"
            >
              Branches <i className="mgc_arrow_right_line text-sm"></i>
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-750/80 border border-slate-100 dark:border-slate-700/60">
              <div className="flex items-center gap-2">
                <i className="mgc_git_branch_line text-indigo-500 text-base"></i>
                <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-semibold">Branches</span>
              </div>
              <p className="text-xl font-black text-slate-900 dark:text-slate-100 mt-1">
                {branchesActive} <span className="text-xs font-normal text-slate-400">/ {branchesTotal} total</span>
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-750/80 border border-slate-100 dark:border-slate-700/60">
              <div className="flex items-center gap-2">
                <i className="mgc_department_line text-amber-500 text-base"></i>
                <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-semibold">Departments</span>
              </div>
              <p className="text-xl font-black text-slate-900 dark:text-slate-100 mt-1">
                {deptActive} <span className="text-xs font-normal text-slate-400">/ {deptTotal} total</span>
              </p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            Manage multi-branch locations, operational departments, staff roles, and access permissions.
          </p>
        </div>
      </div>

      {/* 3. Quick Shortcuts */}
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/95 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <i className="mgc_lightning_line text-amber-500 text-lg"></i> Quick Actions
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {shortcuts.map((sc, i) => (
              <Link
                key={i}
                to={sc.url}
                className="p-3 rounded-xl border border-slate-100 dark:border-slate-700/70 hover:border-primary/40 hover:bg-slate-50 dark:hover:bg-slate-750 transition-all flex items-center gap-2.5 group"
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${sc.color}`}>
                  <i className={`${sc.icon} text-base`}></i>
                </div>
                <span className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 group-hover:text-primary transition-colors truncate">
                  {sc.label}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FinancialOperationalSummary;
