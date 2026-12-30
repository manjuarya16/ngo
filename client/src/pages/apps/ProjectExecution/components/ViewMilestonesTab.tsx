import type { ViewMilestonesTabProps } from "@/interface/projectManagementInterface";
import { EmptyState, milestoneBadge, statusLabel } from "./ExecutionShared";

const ViewMilestonesTab = ({ milestones }: ViewMilestonesTabProps) => {
  if (milestones.length === 0)
    return <EmptyState icon="mgc_flag_4_line" text="No milestones recorded" />;

  return (
    <div className="space-y-3">
      {milestones.map((m, i) => (
        <div
          key={m.milestone_id || m.id || i}
          className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-white dark:bg-slate-800 flex items-start gap-4"
        >
          <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0 font-bold text-sm text-slate-600 dark:text-slate-300">
            {m.sequence_no || i + 1}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                {m.milestone_title || "Untitled Milestone"}
              </p>
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${milestoneBadge(m.status)}`}
              >
                {statusLabel(m.status)}
              </span>
            </div>
            {m.milestone_description && (
              <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                {m.milestone_description}
              </p>
            )}
            <div className="flex flex-wrap gap-4 mt-2 text-xs text-slate-400">
              {m.target_date && (
                <span className="flex items-center gap-1">
                  <i className="mgc_calendar_line" />
                  Target: {m.target_date}
                </span>
              )}
              {m.completion_date && (
                <span className="flex items-center gap-1 text-success">
                  <i className="mgc_check_line" />
                  Completed: {m.completion_date}
                </span>
              )}
              {m.remarks && (
                <span className="flex items-center gap-1 italic">
                  <i className="mgc_comment_line" />
                  {m.remarks}
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ViewMilestonesTab;
