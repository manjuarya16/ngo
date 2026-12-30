import { useDashboard } from "../useDashboard";

const fmt = (n: number) => n?.toLocaleString("en-IN") ?? "0";

const priorityClass: Record<string, string> = {
  High:   "bg-danger/15 text-danger",
  Medium: "bg-warning/15 text-warning",
  Low:    "bg-success/15 text-success",
};

const ProjectsTasksSection = () => {
  const { data, loading } = useDashboard();
  const t = data?.volunteer_tasks;
  const projects = data?.projects;

  const projectStats = [
    { label: "Total",     value: fmt(projects?.total     ?? 0), cls: "text-primary bg-primary/10" },
    { label: "Active",    value: fmt(projects?.active    ?? 0), cls: "text-success bg-success/10" },
    { label: "Completed", value: fmt(projects?.completed ?? 0), cls: "text-info bg-info/10" },
    { label: "Draft",     value: fmt(projects?.draft     ?? 0), cls: "text-warning bg-warning/10" },
    { label: "On Hold",   value: fmt(projects?.on_hold   ?? 0), cls: "text-slate-500 bg-slate-100 dark:bg-slate-800" },
    { label: "Closed",    value: fmt(projects?.closed    ?? 0), cls: "text-danger bg-danger/10" },
  ];

  const taskStats = [
    { label: "Total",     value: fmt(t?.total     ?? 0), cls: "text-primary bg-primary/10" },
    { label: "Assigned",  value: fmt(t?.assigned  ?? 0), cls: "text-warning bg-warning/10" },
    { label: "Completed", value: fmt(t?.completed ?? 0), cls: "text-success bg-success/10" },
    { label: "Overdue",   value: fmt(t?.overdue   ?? 0), cls: "text-danger bg-danger/10" },
  ];

  return (
    <div className="grid xl:grid-cols-3 gap-6 mb-6">
      <div className="xl:col-span-2 card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="font-semibold text-slate-800 dark:text-white">Projects</h4>
            <p className="text-xs text-slate-400 mt-0.5">Current programme status</p>
          </div>
          <span className="text-xs bg-slate-100 dark:bg-slate-700 text-slate-500 px-3 py-1 rounded-full font-semibold">
            {loading ? "Loading..." : `${fmt(projects?.total ?? 0)} projects`}
          </span>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-3 mb-4">
            {projectStats.slice(0, 3).map((item) => (
              <div key={item.label} className={`rounded-xl p-4 text-center ${item.cls}`}>
                <p className="text-3xl font-bold">{item.value}</p>
                <p className="text-xs mt-1">{item.label}</p>
              </div>
            ))}
          </div>
        )}

        {!loading && (
          <div className="grid lg:grid-cols-3 gap-3">
            {projectStats.slice(3).map((item) => (
              <div key={item.label} className={`rounded-xl p-4 text-center ${item.cls}`}>
                <p className="text-2xl font-bold">{item.value}</p>
                <p className="text-xs mt-1">{item.label}</p>
              </div>
            ))}
          </div>
        )}

        {!loading && (
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 mt-4">
            <p className="text-sm font-semibold text-slate-800 dark:text-white">Total Budget</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {`₹${(projects?.budget_total ?? 0).toLocaleString("en-IN")}`} total budget across all projects.
            </p>
          </div>
        )}
      </div>

      {/* VOLUNTEER TASKS */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="font-semibold text-slate-800 dark:text-white">Volunteer Tasks</h4>
            <p className="text-xs text-slate-400 mt-0.5">Task summary</p>
          </div>
          {!loading && (t?.high ?? 0) > 0 && (
            <span className="text-xs bg-danger/10 text-danger px-3 py-1 rounded-full font-semibold">
              {fmt(t?.high ?? 0)} high
            </span>
          )}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {taskStats.map((item) => (
              <div key={item.label} className={`rounded-xl p-3 text-center ${item.cls}`}>
                <p className="text-xl font-bold">{item.value}</p>
                <p className="text-xs mt-0.5">{item.label}</p>
              </div>
            ))}
          </div>
        )}

        {!loading && (t?.overdue ?? 0) > 0 && (
          <div className="mt-4 rounded-xl bg-danger/10 text-danger p-3 text-xs font-medium flex items-center gap-2">
            <i className="mgc_alert_line text-sm" />
            {fmt(t?.overdue ?? 0)} task(s) are overdue and need attention.
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectsTasksSection;
