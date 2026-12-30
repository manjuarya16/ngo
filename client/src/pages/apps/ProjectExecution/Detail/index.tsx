import { PageBreadcrumb, Preloader } from "../../../../components";
import ViewHero from "../components/ViewHero";
import ViewProgressRings from "../components/ViewProgressRings";
import ViewTabBar from "../components/ViewTabBar";
import ViewTabContent from "../components/ViewTabContent";
import { useExecutionViewHandlers } from "../hooks/useExecutionViewHandlers";

const TABS = [
  { id: 0, label: "Overview", icon: "mgc_dashboard_line" },
  { id: 1, label: "Milestones", icon: "mgc_flag_4_line" },
  { id: 2, label: "Tasks", icon: "mgc_task_2_line" },
  { id: 3, label: "Documents", icon: "mgc_file_line" },
  { id: 4, label: "Stock Used", icon: "mgc_box_3_line" },
];

const ProjectExecutionDetail = () => {
  const {
    loading,
    selectedProject,
    project,
    pid,
    currentTab,
    setCurrentTab,
    milestones,
    tasks,
    documents,
    team,
    budgets,
    stockOut,
    milestonePct,
    completedMilestones,
    taskPct,
    completedTasks,
    budgetPct,
    totalUtilized,
    totalStockValue,
    tabCounts,
  } = useExecutionViewHandlers();

  if (loading || !selectedProject) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Preloader />
      </div>
    );
  }

  return (
    <>
      <PageBreadcrumb
        title="Execution View"
        name="Execution View"
        breadCrumbItems={["Apps", "Project Execution", "View"]}
      />

      <ViewHero project={project!} pid={pid} />

      <ViewProgressRings
        milestonePct={milestonePct}
        completedMilestones={completedMilestones}
        totalMilestones={milestones.length}
        taskPct={taskPct}
        completedTasks={completedTasks}
        totalTasks={tasks.length}
        budgetPct={budgetPct}
        totalUtilized={totalUtilized}
        teamCount={team.length}
      />

      <div className="card">
        <ViewTabBar
          tabs={TABS}
          currentTab={currentTab}
          tabCounts={tabCounts}
          onTabChange={setCurrentTab}
        />
        <ViewTabContent
          currentTab={currentTab}
          budgets={budgets}
          milestones={milestones}
          tasks={tasks}
          documents={documents}
          stockOut={stockOut}
          totalStockValue={totalStockValue}
        />
      </div>
    </>
  );
};

export default ProjectExecutionDetail;
