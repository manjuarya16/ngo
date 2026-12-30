import type { ProjectStatsCardsProps } from "@/interface/projectManagementInterface";
import { formatCurrency } from "../shared/ProjectFormComponents";

const ProjectStatsCards = ({ projects, summary }: ProjectStatsCardsProps) => {
  const total = summary?.total ?? projects.length;
  const active =
    summary?.active ??
    projects.filter((p) => p.project_status === "active").length;
  const completed =
    summary?.completed ??
    projects.filter((p) => p.project_status === "completed").length;
  const budget =
    summary?.totalBudget ??
    projects.reduce((s, p) => s + Number(p.budget || 0), 0);

  const cards = [
    {
      value: total,
      label: "Total Projects",
      icon: "mgc_task_2_line",
      color: "text-primary",
    },
    {
      value: active,
      label: "Active",
      icon: "mgc_play_circle_line",
      color: "text-success",
    },
    {
      value: completed,
      label: "Completed",
      icon: "mgc_check_circle_line",
      color: "text-info",
    },
    {
      value: formatCurrency(budget),
      label: "Total Budget",
      icon: "mgc_wallet_4_line",
      color: "text-warning",
    },
  ];

  const borders = [
    "border-blue-500",
    "border-green-500",
    "border-indigo-500",
    "border-yellow-500",
  ];
  const iconBgs = [
    "bg-blue-100 dark:bg-blue-900/50",
    "bg-green-100 dark:bg-green-900/50",
    "bg-indigo-100 dark:bg-indigo-900/50",
    "bg-yellow-100 dark:bg-yellow-900/50",
  ];
  const iconClrs = [
    "text-blue-600 dark:text-blue-400",
    "text-green-600 dark:text-green-400",
    "text-indigo-600 dark:text-indigo-400",
    "text-yellow-600 dark:text-yellow-400",
  ];

  return (
    <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-4 mt-6 mb-6 items-stretch">
      {cards.map((c, i) => (
        <div key={c.label} className={`card border-b-4 h-full ${borders[i]}`}>
          <div className="p-4 h-full flex flex-col justify-center">
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-gray-500 text-xs dark:text-gray-400 mb-1">
                  {c.label}
                </p>
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 leading-snug break-words">
                  {c.value}
                </h3>
              </div>
              <div
                className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${iconBgs[i]}`}
              >
                <i className={`${c.icon} text-xl ${iconClrs[i]}`} />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ProjectStatsCards;
