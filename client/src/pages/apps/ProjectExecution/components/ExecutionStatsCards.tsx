import type { ExecutionStatsCardsProps } from "@/interface/projectManagementInterface";
import {
  formatCurrency,
  numberValue,
} from "../../Projects/components/shared/ProjectFormComponents";

const ExecutionStatsCards = ({ projects }: ExecutionStatsCardsProps) => {
  const active = projects.filter((p) => p.project_status === "active").length;
  const total = projects.length;
  const budget = projects.reduce((s, p) => s + numberValue(p.budget), 0);
  const completed = projects.filter(
    (p) => p.project_status === "completed",
  ).length;

  const cards = [
    {
      value: active,
      label: "Active Projects",
      icon: "mgc_play_circle_line",
      color: "text-success",
    },
    {
      value: total,
      label: "Total Projects",
      icon: "mgc_task_2_line",
      color: "text-primary",
    },
    {
      value: formatCurrency(budget),
      label: "Total Budget",
      icon: "mgc_wallet_4_line",
      color: "text-warning",
    },
    {
      value: completed,
      label: "Completed Projects",
      icon: "mgc_chart_bar_line",
      color: "text-info",
    },
  ];

  return (
    <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-6 mt-6 mb-6">
      {cards.map((c) => (
        <div key={c.label} className="card p-5">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-semibold">{c.value}</h3>
              <p className="text-sm text-slate-500">{c.label}</p>
            </div>
            <i className={`${c.icon} text-4xl ${c.color}`} />
          </div>
        </div>
      ))}
    </div>
  );
};

export default ExecutionStatsCards;
