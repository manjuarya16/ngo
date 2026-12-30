import { useParams, useNavigate } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../../components";
import { useExecutionHandlers } from "../hooks/useExecutionHandlers";
import ProjectSummaryHeader from "../components/ProjectSummaryHeader";
import ExecutionTabBar from "../components/ExecutionTabBar";
import ExecutionTabContent from "../components/ExecutionTabContent";

const TABS = [
  { id: 0, label: "Milestones", icon: "mgc_flag_4_line" },
  { id: 1, label: "Tasks", icon: "mgc_task_2_line" },
  { id: 2, label: "Documents", icon: "mgc_file_line" },
  { id: 3, label: "Issue Stock", icon: "mgc_box_3_line" },
  { id: 4, label: "Reports", icon: "mgc_chart_bar_line" },
];

const ProjectExecutionCreate = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    selectedProject,
    loading,
    items,
    currentTab,
    setCurrentTab,
    milestones,
    setMilestones,
    tasks,
    setTasks,
    documents,
    setDocuments,
    projectStockOut,
    stockIssue,
    setStockIssue,
    savedTabs,
    isSaving,
    handleSave,
    handleIssueStock,
    handleDeleteStockIssue,
    budgetOptions,
    stockOptions,
  } = useExecutionHandlers(id);

  if (!id || loading || !selectedProject) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Preloader />
      </div>
    );
  }

  return (
    <>
      <PageBreadcrumb
        title="Project Execution"
        name="Project Execution"
        breadCrumbItems={["Apps", "Projects", "Execution"]}
      />

      <ProjectSummaryHeader project={selectedProject} />

      <div className="card p-6">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <h3 className="text-lg font-semibold">Execution Dashboard</h3>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate("/apps/project-execution")}
              className="btn bg-dark/25 text-sm font-medium text-slate-900 dark:text-slate-200/70 hover:text-white hover:bg-dark/90"
            >
              <i className="mgc_grid_line me-2" /> All Executions
            </button>
            <button
              type="button"
              onClick={() => navigate(`/apps/projects/detail/${id}`)}
              className="btn bg-dark/25 text-sm font-medium text-slate-900 dark:text-slate-200/70 hover:text-white hover:bg-dark/90"
            >
              <i className="mgc_arrow_left_line me-2" /> Back to Project
            </button>
          </div>
        </div>

        <ExecutionTabBar
          tabs={TABS}
          currentTab={currentTab}
          savedTabs={savedTabs}
          onTabChange={setCurrentTab}
        />

        <ExecutionTabContent
          currentTab={currentTab}
          project={selectedProject}
          milestones={milestones}
          tasks={tasks}
          documents={documents}
          stockIssue={stockIssue}
          stockOptions={stockOptions}
          budgetOptions={budgetOptions}
          projectStockOut={projectStockOut}
          selectedStockItem={items.find(
            (s) => String(s.id) === String(stockIssue.item_id),
          )}
          isSaving={isSaving}
          onSetMilestones={setMilestones}
          onSetTasks={setTasks}
          onSetDocuments={setDocuments}
          onChangeStockIssue={(patch) =>
            setStockIssue((prev) => ({ ...prev, ...patch }))
          }
          onIssueStock={handleIssueStock}
          onDeleteStockIssue={handleDeleteStockIssue}
          onSave={handleSave}
        />
      </div>
    </>
  );
};

export default ProjectExecutionCreate;
