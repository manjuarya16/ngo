import "./dashboard.css";
import React, { useState } from "react";
import { Helmet } from "react-helmet";
import { useOrganizationStore } from "@/store";
import { DashboardProvider, useDashboard } from "./useDashboard";
import ExecutiveKpiCards from "./components/ExecutiveKpiCards";
import ModulesOverviewGrid from "./components/ModulesOverviewGrid";
import ExecutiveGraphsSection from "./components/ExecutiveGraphsSection";
import FinancialOperationalSummary from "./components/FinancialOperationalSummary";
import SystemAlerts from "./components/SystemAlerts";
import { PageBreadcrumb } from "../../components";

const DashboardHeader = () => {
  const { data, loading, getDashboardSummary } = useDashboard();
  const { organization } = useOrganizationStore();
  const [refreshing, setRefreshing] = useState(false);
  const orgName = organization?.name ?? "NGO Management";
  const alertCount = data?.alerts?.length ?? 0;

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await getDashboardSummary();
    } finally {
      setTimeout(() => setRefreshing(false), 500);
    }
  };

  const currentDate = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
            Dashboard Overview
          </h1>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></span> Live
          </span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {orgName} &bull; {currentDate}
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        {alertCount > 0 && (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-red-500 rounded-full px-3.5 py-1.5 shadow shadow-red-200">
            🔔 {alertCount} Alert{alertCount !== 1 ? "s" : ""}
          </span>
        )}

        <button
          onClick={handleRefresh}
          disabled={loading || refreshing}
          className="btn bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold px-3.5 py-1.5 rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <i className={`mgc_refresh_line text-sm ${refreshing ? "animate-spin" : ""}`}></i>
          <span>{refreshing ? "Syncing..." : "Refresh"}</span>
        </button>
      </div>
    </div>
  );
};

const DashboardInner = () => {
  const { organization } = useOrganizationStore();
  const orgName = organization?.name ?? "NGO Management";

  return (
    <>
      <Helmet>
        <title>Dashboard | {orgName}</title>
      </Helmet>
      <div className="min-h-screen p-4 sm:p-6 font-[Inter,'Segoe_UI',sans-serif] box-border">
        <PageBreadcrumb
          title="Executive Dashboard"
          name="Dashboard"
          breadCrumbItems={["Dashboards", "Overview"]}
        />
        <DashboardHeader />
        <ExecutiveKpiCards />
        <ModulesOverviewGrid />
        <ExecutiveGraphsSection />
        <FinancialOperationalSummary />
        <SystemAlerts />
      </div>
    </>
  );
};

const Dashboard = () => (
  <DashboardProvider>
    <DashboardInner />
  </DashboardProvider>
);

export default Dashboard;
