import "./dashboard.css";
import { Helmet } from "react-helmet";
import { useOrganizationStore } from "@/store";
import { DashboardProvider, useDashboard } from "./useDashboard";
import KpiRow from "./components/KpiRow";
import ProjectsBudgetSection from "./components/ProjectsBudgetSection";
import DonationsTasksSection from "./components/DonationsTasksSection";
import DonutSection from "./components/DonutSection";
import StockOrgSection from "./components/StockOrgSection";
import SystemAlerts from "./components/SystemAlerts";

const DashboardHeader = () => {
  const { data } = useDashboard();
  const { organization } = useOrganizationStore();
  const orgName = organization?.name ?? "NGO Management";
  const alertCount = data?.alerts?.length ?? 0;

  return (
    <div className="flex flex-wrap items-start justify-between gap-3 mb-7">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
          Dashboard
        </h1>
        <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">
          {orgName}&nbsp;·&nbsp;Live Overview
        </p>
      </div>
      {alertCount > 0 && (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-red-500 rounded-full px-4 py-1.5 shadow shadow-red-200">
          🔔 {alertCount} Alert{alertCount !== 1 ? "s" : ""}
        </span>
      )}
    </div>
  );
};

import { PageBreadcrumb } from "../../components";

const DashboardInner = () => {
  const { organization } = useOrganizationStore();
  const orgName = organization?.name ?? "NGO Management";

  return (
    <>
      <Helmet>
        <title>Dashboard | {orgName}</title>
      </Helmet>
      <div className="min-h-screen p-7 font-[Inter,'Segoe_UI',sans-serif] box-border">
        <PageBreadcrumb
          title="Dashboard"
          name="Dashboard"
          breadCrumbItems={["Dashboards", "Dashboard"]}
        />
        <DashboardHeader />
        <KpiRow />
        <ProjectsBudgetSection />
        <DonationsTasksSection />
        <DonutSection />
        <StockOrgSection />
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
