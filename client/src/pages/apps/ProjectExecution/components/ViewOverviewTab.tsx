import type { ViewOverviewTabProps } from "@/interface/projectManagementInterface";
import {
  formatCurrency,
  numberValue,
} from "../../Projects/components/shared/ProjectFormComponents";
import { EmptyState } from "./ExecutionShared";

const ViewOverviewTab = ({
  budgets,
  milestones,
  tasks,
  documents,
  stockOut,
}: ViewOverviewTabProps) => (
  <div className="space-y-6">
    <div>
      <h5 className="font-semibold text-sm text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-2">
        <i className="mgc_wallet_4_line text-warning" /> Budget Summary
      </h5>
      <div className="space-y-3">
        {budgets.map((b, i) => {
          const alloc = numberValue(b.allocated_amount);
          const used = numberValue(b.utilized_amount);
          const pct =
            alloc > 0 ? Math.min(100, Math.round((used / alloc) * 100)) : 0;
          const bar =
            pct >= 90 ? "bg-danger" : pct >= 60 ? "bg-warning" : "bg-success";
          return (
            <div
              key={b.budget_id || i}
              className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-white dark:bg-slate-800"
            >
              <div className="flex justify-between items-center mb-2">
                <p className="font-medium text-sm">
                  {b.budget_category || "Budget"}
                </p>
                <span className="text-xs text-slate-500">{pct}% used</span>
              </div>
              <div className="flex justify-between text-xs text-slate-500 mb-1.5">
                <span>Used: {formatCurrency(used)}</span>
                <span>Allocated: {formatCurrency(alloc)}</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${bar} transition-all`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
        {budgets.length === 0 && (
          <EmptyState icon="mgc_wallet_4_line" text="No budget lines" />
        )}
      </div>
    </div>

    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {[
        {
          icon: "mgc_flag_4_line",
          color: "text-purple-500 bg-purple-50 dark:bg-purple-900/20",
          label: "Delayed Milestones",
          value: milestones.filter((m) => m.status === "delayed").length,
        },
        {
          icon: "mgc_task_2_line",
          color: "text-orange-500 bg-orange-50 dark:bg-orange-900/20",
          label: "On Hold Tasks",
          value: tasks.filter((t) => t.status === "on_hold").length,
        },
        {
          icon: "mgc_file_line",
          color: "text-blue-500 bg-blue-50 dark:bg-blue-900/20",
          label: "Documents",
          value: documents.length,
        },
        {
          icon: "mgc_box_3_line",
          color: "text-amber-500 bg-amber-50 dark:bg-amber-900/20",
          label: "Stock Entries",
          value: stockOut.length,
        },
      ].map(({ icon, color, label, value }) => (
        <div
          key={label}
          className={`rounded-xl p-4 ${color.split(" ").slice(1).join(" ")} border border-slate-200 dark:border-slate-700`}
        >
          <i className={`${icon} text-2xl ${color.split(" ")[0]} block mb-2`} />
          <p className="text-xl font-bold text-slate-800 dark:text-slate-100">
            {value}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{label}</p>
        </div>
      ))}
    </div>
  </div>
);

export default ViewOverviewTab;
