import type { ProjectsMasterStatisticsProps } from "@/interface/projectMasterInterface";

const ProjectsMasterStatistics = ({
  masters,
}: ProjectsMasterStatisticsProps) => {
  const totalTypes = masters.filter((m) => m.master_type === "type").length;
  const totalCategories = masters.filter(
    (m) => m.master_type === "category",
  ).length;
  const totalBudgetCategories = masters.filter(
    (m) => m.master_type === "budget_category",
  ).length;
  const totalAll = masters.length;

  const cards = [
    {
      count: totalAll,
      label: "Total Masters",
      icon: "mgc_list_check_3_line",
      border: "border-slate-500",
      bg: "bg-slate-100 dark:bg-slate-900/50",
      iconColor: "text-slate-600 dark:text-slate-400",
    },
    {
      count: totalCategories,
      label: "Total Categories",
      icon: "mgc_folder_star_line",
      border: "border-blue-500",
      bg: "bg-blue-100 dark:bg-blue-900/50",
      iconColor: "text-blue-600 dark:text-blue-400",
    },
    {
      count: totalTypes,
      label: "Total Types",
      icon: "mgc_folder_line",
      border: "border-red-500",
      bg: "bg-red-100 dark:bg-red-900/50",
      iconColor: "text-red-600 dark:text-red-400",
    },
    {
      count: totalBudgetCategories,
      label: "Budget Categories",
      icon: "mgc_wallet_4_line",
      border: "border-green-500",
      bg: "bg-green-100 dark:bg-green-900/50",
      iconColor: "text-green-600 dark:text-green-400",
    },
  ];

  return (
    <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-6 mb-6">
      {cards.map((c) => (
        <div key={c.label} className={`card border-b-4 ${c.border}`}>
          <div className="p-5">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-gray-500 text-sm dark:text-gray-400 mb-1">{c.label}</p>
                <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">{c.count}</h3>
              </div>
              <div className={`w-14 h-14 rounded-2xl inline-flex items-center justify-center ${c.bg}`}>
                <i className={`${c.icon} text-3xl ${c.iconColor}`} />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ProjectsMasterStatistics;
