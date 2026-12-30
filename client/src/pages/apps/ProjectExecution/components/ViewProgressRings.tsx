import { formatCurrency } from "../../Projects/components/shared/ProjectFormComponents";
import { ProgressRing } from "./ExecutionShared";
import type { ViewProgressRingsProps } from "@/interface/projectManagementInterface";

const ViewProgressRings = ({
  milestonePct,
  completedMilestones,
  totalMilestones,
  taskPct,
  completedTasks,
  totalTasks,
  budgetPct,
  totalUtilized,
  teamCount,
}: ViewProgressRingsProps) => {
  const rings = [
    {
      label: "Milestones",
      pct: milestonePct,
      color: "#8b5cf6",
      sub: `${completedMilestones}/${totalMilestones} done`,
    },
    {
      label: "Tasks",
      pct: taskPct,
      color: "#0ea5e9",
      sub: `${completedTasks}/${totalTasks} done`,
    },
    {
      label: "Budget Used",
      pct: budgetPct,
      color:
        budgetPct >= 90 ? "#ef4444" : budgetPct >= 60 ? "#f59e0b" : "#22c55e",
      sub: formatCurrency(totalUtilized),
    },
    {
      label: "Team",
      pct: 100,
      color: "#6366f1",
      sub: `${teamCount} volunteers`,
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      {rings.map(({ label, pct, color, sub }) => (
        <div key={label} className="card p-4 flex items-center gap-4">
          <ProgressRing pct={pct} color={color} />
          <div>
            <p className="font-semibold text-slate-700 dark:text-slate-200 text-sm">
              {label}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">{sub}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ViewProgressRings;
