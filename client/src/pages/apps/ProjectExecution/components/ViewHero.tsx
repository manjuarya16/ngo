import { useNavigate } from "react-router-dom";
import type { ViewHeroProps } from "@/interface/projectManagementInterface";
import { statusLabel, formatDate } from "./ExecutionShared";

const ViewHero = ({ project, pid }: ViewHeroProps) => {
  const navigate = useNavigate();
  return (
    <div className="mt-6 rounded-2xl bg-gradient-to-br from-success/15 to-success/5 border border-success/30 p-6 shadow-sm mb-6">
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold bg-success/15 text-success">
              <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
              {statusLabel(project.project_status)}
            </span>
            {project.project_code && (
              <span className="text-xs text-slate-500 font-mono">
                {project.project_code}
              </span>
            )}
          </div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 truncate">
            {project.project_name}
          </h2>
          <div className="flex flex-wrap gap-4 mt-3 text-sm text-slate-600 dark:text-slate-400">
            {project.manager_name && (
              <span className="flex items-center gap-1.5">
                <i className="mgc_user_2_line text-success" />
                {project.manager_name}
              </span>
            )}
            {project.start_date && (
              <span className="flex items-center gap-1.5">
                <i className="mgc_calendar_line text-success" />
                {formatDate(project.start_date)} →{" "}
                {formatDate(project.end_date)}
              </span>
            )}
            {project.location && (
              <span className="flex items-center gap-1.5">
                <i className="mgc_location_line text-success" />
                {project.location}
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate("/apps/project-execution")}
            className="btn bg-dark/10 hover:bg-dark/20 text-slate-700 dark:text-slate-200 text-sm font-medium"
          >
            <i className="mgc_arrow_left_line me-2" /> Back
          </button>
          <button
            type="button"
            onClick={() => navigate(`/apps/projects/detail/${pid}`)}
            className="btn bg-primary/10 hover:bg-primary/20 text-primary text-sm font-medium"
          >
            <i className="mgc_file_info_line me-2" /> Project Info
          </button>
          <button
            type="button"
            onClick={() => navigate(`/apps/project-execution/${pid}`)}
            className="btn bg-success/20 hover:bg-success text-success hover:text-white text-sm font-semibold"
          >
            <i className="mgc_edit_line me-2" /> Edit Execution
          </button>
        </div>
      </div>
    </div>
  );
};

export default ViewHero;
