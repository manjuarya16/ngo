import { useNavigate } from "react-router-dom";
import type { ProjectsTableProps } from "@/interface/projectManagementInterface";
import {
  formatCurrency,
  statusBadgeClass,
} from "../shared/ProjectFormComponents";
import useModuleAccess from "@/hooks/useModuleAccess";

const fmtDate = (v: any) => {
  if (!v) return "-";
  try {
    return new Date(v).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return v;
  }
};

const ProjectsTable = ({ projects, onDelete }: ProjectsTableProps) => {
  const navigate = useNavigate();
  const { can_add, can_update, can_delete } =
    useModuleAccess("projects-list-item");

  return (
    <div className="relative overflow-x-auto">
      <table className="w-full table-fixed divide-y divide-gray-300 dark:divide-gray-700">
        <colgroup>
          <col style={{width: "9%"}} />
          <col style={{width: "21%"}} />
          <col style={{width: "12%"}} />
          <col style={{width: "13%"}} />
          <col style={{width: "13%"}} />
          <col style={{width: "12%"}} />
          <col style={{width: "9%"}} />
          <col style={{width: "11%"}} />
        </colgroup>
        <thead className="bg-slate-300 bg-opacity-20 border-t dark:bg-slate-800">
          <tr>
            <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
              Code
            </th>
            <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
              Name
            </th>
            <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
              Type
            </th>
            <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
              Location
            </th>
            <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
              Dates
            </th>
            <th className="px-3 py-3.5 text-right text-sm font-semibold text-gray-900 dark:text-gray-200">
              Budget
            </th>
            <th className="px-3 py-3.5 text-center text-sm font-semibold text-gray-900 dark:text-gray-200">
              Status
            </th>
            <th className="px-3 py-3.5 text-center text-sm font-semibold text-gray-900 dark:text-gray-200">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
          {projects.length ? (
            projects.map((project) => {
              const pid = project.id || project.project_id;
              const fundProjectId = project.project_id || pid;
              return (
                <tr key={pid} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                  <td className="px-3 py-3 text-sm font-medium text-primary">
                    <span className="block truncate">{project.project_code || "-"}</span>
                  </td>
                  <td className="px-3 py-3 text-sm font-medium text-gray-900 dark:text-gray-200">
                    <span className="block truncate" title={project.project_name}>{project.project_name}</span>
                  </td>
                  <td className="px-3 py-3 text-sm text-gray-600 dark:text-gray-400">
                    <span className="block truncate">{project.type_name || project.category_name || "-"}</span>
                  </td>
                  <td className="px-3 py-3 text-sm text-gray-600 dark:text-gray-400">
                    <span className="block truncate">
                      {[project.location, project.district, project.state].filter(Boolean).join(", ") || "-"}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-sm text-gray-600 dark:text-gray-400">
                    <div className="whitespace-nowrap">{fmtDate(project.start_date)}</div>
                    <div className="text-gray-400 text-xs whitespace-nowrap">to {fmtDate(project.end_date)}</div>
                  </td>
                  <td className="px-3 py-3 text-sm font-medium text-right">
                    <span className="block truncate">{formatCurrency(project.budget)}</span>
                  </td>
                  <td className="px-3 py-3 text-sm text-center">
                    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusBadgeClass(project.project_status)}`}>
                      {(project.project_status || "draft").replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-sm">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => navigate(`/apps/projects/detail/${pid}`)}
                        className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                        title="View Details"
                      >
                        <i className="mgc_eye_2_line text-base" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/apps/projects/funds/${fundProjectId}`)
                        }
                        className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors"
                        title="Project Funds"
                      >
                        <i className="mgc_bank_line text-base" />
                      </button>
                      {can_update && (
                        <button
                          type="button"
                          onClick={() => navigate(`/apps/projects/edit/${pid}`)}
                          className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors"
                          title="Edit Project"
                        >
                          <i className="mgc_edit_line text-base" />
                        </button>
                      )}
                      {can_delete && (
                        <button
                          type="button"
                          onClick={() => onDelete(pid!)}
                          title="Delete Project"
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                        >
                          <i className="mgc_delete_line text-base" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={8} className="py-10 text-center text-slate-500">
                No projects found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default ProjectsTable;
