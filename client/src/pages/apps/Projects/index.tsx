import { useNavigate } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../components";
import ProjectStatsCards from "./components/list/ProjectStatsCards";
import ProjectsTable from "./components/list/ProjectsTable";
import { Pagination } from "../AssetManagement/components/helpers.tsx";
import { useProjectsHandlers } from "./hooks/useProjectsHandlers";

const ProjectsApp = () => {
  const {
    projects,
    loading,
    navigate,
    search,
    setSearch,
    status,
    setStatus,
    currentPage,
    setCurrentPage,
    itemsPerPage,
    totalPages,
    startIndex,
    endIndex,
    projectsTotal,
    projectsSummary,
    handleDelete,
  } = useProjectsHandlers();

  return (
    <div>
      <PageBreadcrumb
        title="Projects"
        name="Projects"
        breadCrumbItems={["Apps", "Projects"]}
      />

      <ProjectStatsCards projects={projects} summary={projectsSummary} />

      <div className="card">
        <div className="flex flex-wrap justify-between items-center gap-3 p-6">
          <button
            type="button"
            onClick={() => navigate("/apps/projects/create")}
            className="btn bg-blue-600 text-white"
          >
            <i className="mgc_add_circle_line me-3" /> Add New Project
          </button>

          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search projects..."
              className="form-input w-64"
            />
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="form-select w-44"
            >
              <option value="All">All Status</option>
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="on_hold">On Hold</option>
              <option value="completed">Completed</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center p-8">
            <Preloader />
          </div>
        ) : (
          <>
            <ProjectsTable projects={projects} onDelete={handleDelete} />
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              startIndex={startIndex}
              totalItems={projectsTotal}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default ProjectsApp;
