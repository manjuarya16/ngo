import { useDashboard } from "../useDashboard";

const fmt = (n: number) => n?.toLocaleString("en-IN") ?? "0";
const fmtAmount = (n: number) => {
  if (!n) return "₹0";
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)}L`;
  if (n >= 1000)   return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n}`;
};

const Skeleton = () => (
  <div className="h-8 w-24 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
);

const OrgOverview = () => {
  const { data, loading } = useDashboard();

  const kpis = [
    {
      title: "Projects",
      value: loading ? null : fmt(data?.projects?.total ?? 0),
      note:  loading ? null : `${fmt(data?.projects?.active ?? 0)} active, ${fmt(data?.projects?.completed ?? 0)} completed`,
      icon: "mgc_folder_2_line", color: "text-info", bg: "bg-info/10",
    },
    {
      title: "Beneficiaries",
      value: loading ? null : fmt(data?.beneficiaries?.total ?? 0),
      note:  loading ? null : `${fmt(data?.beneficiaries?.active ?? 0)} active`,
      icon: "mgc_user_3_line", color: "text-primary", bg: "bg-primary/10",
    },
    {
      title: "Donations",
      value: loading ? null : fmtAmount(data?.donations?.amount ?? 0),
      note:  loading ? null : `${fmt(data?.donations?.total ?? 0)} received`,
      icon: "mgc_currency_rupee_line", color: "text-success", bg: "bg-success/10",
    },
    {
      title: "Volunteer Tasks",
      value: loading ? null : fmt(data?.volunteer_tasks?.total ?? 0),
      note:  loading ? null : `${fmt(data?.volunteer_tasks?.assigned ?? 0)} assigned`,
      icon: "mgc_task_2_line", color: "text-warning", bg: "bg-warning/10",
    },
    {
      title: "Inventory",
      value: loading ? null : fmt(data?.stock?.total_items ?? 0),
      note:  loading ? null : `${fmt(data?.stock?.low_stock_items ?? 0)} low stock`,
      icon: "mgc_box_3_line", color: "text-danger", bg: "bg-danger/10",
    },
  ];

  return (
    <div className="grid xl:grid-cols-5 md:grid-cols-2 grid-cols-1 gap-6 mb-6">
      {kpis.map((kpi) => (
        <div key={kpi.title} className="card p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.title}</p>
              <h2 className="text-2xl font-bold text-slate-800 dark:text-white mt-1">
                {kpi.value ?? <Skeleton />}
              </h2>
              <p className="text-xs text-slate-400 mt-1">{kpi.note ?? ""}</p>
            </div>
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${kpi.bg}`}>
              <i className={`${kpi.icon} text-xl ${kpi.color}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default OrgOverview;
