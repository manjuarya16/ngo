import type { VolunteerMaster } from "@/interface/volunteerMasterInterface";

interface VolunteerMasterStatisticsProps {
  masters: VolunteerMaster[];
  allConfigs: any[];
}

const VolunteerMasterStatistics = ({
  masters,
  allConfigs
}: VolunteerMasterStatisticsProps) => {
  const totalCategories = allConfigs.length;
  const totalOptions = masters.length;
  const activeOptions = masters.filter((m) => m.is_active).length;
  const inactiveOptions = masters.filter((m) => !m.is_active).length;

  const cards = [
    {
      count: totalCategories,
      label: "Total Categories",
      icon: "mgc_folder_star_line",
      border: "border-blue-500",
      bg: "bg-blue-100 dark:bg-blue-900/50",
      iconColor: "text-blue-600 dark:text-blue-400",
    },
    {
      count: totalOptions,
      label: "Total Options",
      icon: "mgc_list_check_3_line",
      border: "border-slate-500",
      bg: "bg-slate-100 dark:bg-slate-900/50",
      iconColor: "text-slate-600 dark:text-slate-400",
    },
    {
      count: activeOptions,
      label: "Active Options",
      icon: "mgc_check_circle_line",
      border: "border-green-500",
      bg: "bg-green-100 dark:bg-green-900/50",
      iconColor: "text-green-600 dark:text-green-400",
    },
    {
      count: inactiveOptions,
      label: "Inactive Options",
      icon: "mgc_close_circle_line",
      border: "border-red-500",
      bg: "bg-red-100 dark:bg-red-900/50",
      iconColor: "text-red-600 dark:text-red-400",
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

export default VolunteerMasterStatistics;
