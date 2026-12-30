import { useDashboard } from "../useDashboard";

const levelCls: Record<string, string> = {
  warning: "bg-warning/10 text-warning border-warning/20",
  info:    "bg-primary/10 text-primary border-primary/20",
};

const levelBadgeCls: Record<string, string> = {
  warning: "bg-warning/15 text-warning",
  info:    "bg-primary/15 text-primary",
};

const SystemAlertsSection = () => {
  const { data, loading } = useDashboard();
  const alerts = data?.alerts ?? [];

  if (loading) {
    return (
      <div className="card p-5 mb-6">
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (alerts.length === 0) {
    return (
      <div className="card p-5 mb-6 flex items-center gap-3 text-success">
        <i className="mgc_check_circle_line text-2xl" />
        <div>
          <p className="text-sm font-semibold">All systems normal</p>
          <p className="text-xs text-slate-400 mt-0.5">No alerts at this time.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-5 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h4 className="font-semibold text-slate-800 dark:text-white">Attention Required</h4>
          <p className="text-xs text-slate-400 mt-0.5">Items to review</p>
        </div>
        <span className="text-xs bg-danger/10 text-danger px-3 py-1 rounded-full font-semibold">
          {alerts.length} alert{alerts.length !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="space-y-3">
        {alerts.map((alert, idx) => (
          <div key={idx} className={`p-3 rounded-xl border ${levelCls[alert.type] ?? levelCls.info}`}>
            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${levelBadgeCls[alert.type] ?? levelBadgeCls.info}`}>
              {alert.type === "warning" ? "Warning" : "Info"}
            </span>
            <p className="text-sm text-slate-700 dark:text-slate-300 mt-2">{alert.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SystemAlertsSection;
