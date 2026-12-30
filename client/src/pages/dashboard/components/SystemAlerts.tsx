import { useDashboard } from "../useDashboard";
import { EmptyState, ErrorState, Pill, SectionHeader, Skel, parseCount } from "./shared";

const toneMap: Record<string, { wrap: string; text: string; pill: "warning" | "danger" | "primary" }> = {
  warning: { wrap: "db-alert-warning", text: "db-alert-text-warning", pill: "warning" },
  danger: { wrap: "db-alert-danger", text: "db-alert-text-danger", pill: "danger" },
  info: { wrap: "db-alert-info", text: "db-alert-text-info", pill: "primary" },
};

const SystemAlerts = () => {
  const { data, loading, error } = useDashboard();
  const alerts = data?.alerts ?? [];

  return (
    <section className="pb-3">
      <SectionHeader
        eyebrow="Attention"
        title="System alerts"
        description=""
        action={<Pill variant={alerts.length > 0 ? "danger" : "success"}>{parseCount(alerts.length)} alerts</Pill>}
      />

      {error ? (
        <ErrorState title="System alerts" error={error} />
      ) : (
        <div className="db-panel">
          {loading ? (
            <div className="grid gap-3">
              {[1, 2, 3].map((item) => (
                <Skel key={item} className="h-20 w-full" />
              ))}
            </div>
          ) : alerts.length === 0 ? (
            <EmptyState title="No active alerts" description="Everything looks healthy right now. New alerts will appear here automatically." />
          ) : (
            <div className="grid gap-3">
              {alerts.map((alert, index) => {
                const tone = toneMap[alert.type] ?? toneMap.info;
                return (
                  <div
                    key={`${alert.type}-${index}`}
                    className={`db-alert-item ${tone.wrap}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <Pill variant={tone.pill}>{alert.type}</Pill>
                        <p className={`db-alert-message ${tone.text}`}>
                          {alert.message}
                        </p>
                      </div>
                      <span className={`db-alert-severity ${tone.text}`}>
                        Severity {parseCount(alert.severity)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default SystemAlerts;
