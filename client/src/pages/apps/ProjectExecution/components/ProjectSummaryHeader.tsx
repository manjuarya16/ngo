import type { ProjectSummaryHeaderProps } from "@/interface/projectManagementInterface";
import {
  formatCurrency,
  statusBadgeClass,
} from "../../Projects/components/shared/ProjectFormComponents";

const ProjectSummaryHeader = ({ project }: ProjectSummaryHeaderProps) => (
  <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
    <div className="card p-4">
      <p className="text-xs text-slate-500 uppercase mb-1">Project</p>
      <p className="font-semibold text-sm">{project.project_name}</p>
      <p className="text-xs text-slate-400">{project.project_code}</p>
    </div>
    <div className="card p-4">
      <p className="text-xs text-slate-500 uppercase mb-1">Status</p>
      <span
        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusBadgeClass(project.project_status)}`}
      >
        {(project.project_status || "active").replace("_", " ")}
      </span>
    </div>
    <div className="card p-4">
      <p className="text-xs text-slate-500 uppercase mb-1">Budget</p>
      <p className="font-semibold text-sm">{formatCurrency(project.budget)}</p>
    </div>
    <div className="card p-4">
      <p className="text-xs text-slate-500 uppercase mb-1">Team</p>
      <p className="font-semibold text-sm">
        {(project.team || []).length} volunteers
      </p>
    </div>
  </div>
);

export default ProjectSummaryHeader;
