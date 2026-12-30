import type { ViewTasksTabProps } from "@/interface/projectManagementInterface";
import { statusBadgeClass } from "../../Projects/components/shared/ProjectFormComponents";
import { EmptyState, priorityBadge, statusLabel } from "./ExecutionShared";

const ViewTasksTab = ({ tasks }: ViewTasksTabProps) => {
  if (tasks.length === 0)
    return <EmptyState icon="mgc_task_2_line" text="No tasks recorded" />;

  return (
    <div className="space-y-3">
      {tasks.map((t, i) => (
        <div
          key={t.task_id || t.id || i}
          className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-white dark:bg-slate-800"
        >
          <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
            <p className="font-semibold text-slate-800 dark:text-slate-100">
              {t.task_title || "Untitled Task"}
            </p>
            <div className="flex gap-2">
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${priorityBadge(t.priority)}`}
              >
                {t.priority || "medium"}
              </span>
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(t.status)}`}
              >
                {statusLabel(t.status)}
              </span>
            </div>
          </div>
          {t.task_description && (
            <p className="text-xs text-slate-500 mb-2 line-clamp-2">
              {t.task_description}
            </p>
          )}
          <div className="flex flex-wrap gap-4 text-xs text-slate-400">
            {t.assignee_name && (
              <span className="flex items-center gap-1">
                <i className="mgc_user_2_line" />
                {t.assignee_name}
              </span>
            )}
            {t.due_date && (
              <span className="flex items-center gap-1">
                <i className="mgc_calendar_line" />
                Due: {t.due_date}
              </span>
            )}
            {t.estimated_hours && (
              <span className="flex items-center gap-1">
                <i className="mgc_time_line" />
                Est: {t.estimated_hours}h
              </span>
            )}
            {t.actual_hours && (
              <span className="flex items-center gap-1 text-info">
                <i className="mgc_time_line" />
                Actual: {t.actual_hours}h
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default ViewTasksTab;
