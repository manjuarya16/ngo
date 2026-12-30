import { PageBreadcrumb, Preloader } from "../../../components";
import ExecutionStatsCards from "./components/ExecutionStatsCards";
import ProjectExecutionCard from "./components/ProjectExecutionCard";
import { useExecutionListHandlers } from "./hooks/useExecutionListHandlers";

const ProjectExecutionList = () => {
  const { projects, loading, search, setSearch, activeProjects, navigate } =
    useExecutionListHandlers();

  return (
    <>
      <PageBreadcrumb
        title="Project Execution"
        name="Project Execution"
        breadCrumbItems={["Apps", "Project Execution"]}
      />

      <ExecutionStatsCards projects={projects || []} />

      <div className="card">
        <div className="flex flex-wrap justify-between items-center gap-3 p-6">
          <div>
            <h4 className="font-semibold text-base">
              Active Projects — Execution
            </h4>
            <p className="text-sm text-slate-500 mt-1">
              Only active projects are eligible for execution
            </p>
          </div>
          <div className="flex flex-wrap gap-3 items-center">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search active projects..."
              className="form-input w-64"
            />
            <button
              type="button"
              onClick={() => navigate("/apps/projects")}
              className="btn bg-dark/20 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-white hover:bg-dark/90"
            >
              <i className="mgc_grid_line me-2" /> All Projects
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center p-10">
            <Preloader />
          </div>
        ) : activeProjects.length === 0 ? (
          <div className="py-16 text-center text-slate-500">
            <i className="mgc_play_circle_line text-5xl block mb-3 text-slate-300" />
            <p className="font-medium">No active projects found</p>
            <p className="text-sm mt-1">
              Set a project status to <strong>Active</strong> to enable
              execution
            </p>
            <button
              type="button"
              onClick={() => navigate("/apps/projects")}
              className="btn bg-primary/20 text-sm font-medium text-primary hover:text-white hover:bg-primary mt-4"
            >
              Go to Projects
            </button>
          </div>
        ) : (
          <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-6 p-6 pt-0">
            {activeProjects.map((project) => (
              <ProjectExecutionCard
                key={project.id || project.project_id}
                project={project}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default ProjectExecutionList;
