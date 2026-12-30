import { useNavigate } from "react-router-dom";
import type { ProjectExecutionCardProps } from "@/interface/projectManagementInterface";
import { formatCurrency } from "../../Projects/components/shared/ProjectFormComponents";
import { formatDate } from "./ExecutionShared";

const ProjectExecutionCard = ({ project }: ProjectExecutionCardProps) => {
  const navigate = useNavigate();
  const pid = project.id || project.project_id;

  return (
    <div className="card border border-success/30 hover:shadow-md transition-shadow">
      <div className="p-5">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1 min-w-0 me-3">
            <h5 className="font-semibold text-base truncate">
              {project.project_name}
            </h5>
            <p className="text-sm text-slate-400 mt-1">
              {project.project_code || "—"} &nbsp;·&nbsp;{" "}
              {project.location || "No location"}
            </p>
          </div>
          <span className="inline-flex rounded-full px-3 py-1 text-xs font-semibold bg-success/20 text-success whitespace-nowrap">
            Active
          </span>
        </div>

        {(project.start_date || project.end_date) && (
          <div className="text-sm text-slate-600 dark:text-slate-400 mb-4">
            <div className="flex gap-2 items-center">
              <i className="mgc_calendar_line text-base" />
              <span>
                {formatDate(project.start_date)} →{" "}
                {formatDate(project.end_date)}
              </span>
            </div>
          </div>
        )}

        <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400 mb-4 bg-slate-50 dark:bg-slate-800 rounded p-3">
          <div>
            <p className="text-xs text-slate-500 mb-1">Budget</p>
            <p className="font-semibold">{formatCurrency(project.budget)}</p>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => navigate(`/apps/project-execution/view/${pid}`)}
            className="btn bg-primary/20 text-sm font-medium text-primary hover:text-white hover:bg-primary"
          >
            <i className="mgc_eye_line me-2" /> View
          </button>
          <button
            type="button"
            onClick={() => navigate(`/apps/project-execution/${pid}`)}
            className="btn bg-success/20 text-sm font-medium text-success hover:text-white hover:bg-success flex-1"
          >
            <i className="mgc_play_circle_line me-2" /> Open Execution
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProjectExecutionCard;
