import {
  Coins,
  HeartHandshake,
  ClipboardList,
  UsersRound,
  Package,
  Building2,
  Lock,
  CalendarDays,
  KanbanSquare,
  FileText,
} from "lucide-react";

const moduleRows = [
  { icon: Coins, label: "Donor & Donation Management", status: "Active" },
  { icon: HeartHandshake, label: "Beneficiary Management", status: "Active" },
  { icon: ClipboardList, label: "Project Management", status: "Active" },
  { icon: UsersRound, label: "Volunteer Management", status: "Active" },
  { icon: Package, label: "Stock & Asset Management", status: "Active" },
];

const summaryStats = [
  { label: "Total Modules", value: "10" },
  { label: "Active Users", value: "418" },
  { label: "Branches", value: "9" },
  { label: "Roles Defined", value: "16" },
];

const floatingBadges = [
  { icon: Building2, label: "9 Branches", delay: "0s", pos: { top: "6%", right: "-5%" } },
  { icon: Lock, label: "16 Roles", delay: "2s", pos: { bottom: "20%", right: "-7%" } },
  { icon: KanbanSquare, label: "Kanban & Tasks", delay: "3.8s", pos: { bottom: "4%", left: "3%" } },
];

export function ModulesHeroDashboard() {
  return (
    <div
      className="relative flex items-center justify-center"
      style={{ zIndex: 2 }}
      aria-hidden="true"
    >
      {/* Glow */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: "radial-gradient(60% 60% at 60% 50%, rgb(254 199 75 / 10%), transparent 72%)",
          filter: "blur(28px)",
        }}
      />

      {/* Scale wrapper */}
      <div
        className="w-full"
        style={{ animation: "reveal-up 0.9s 0.35s cubic-bezier(0.22,1,0.36,1) both" }}
      >
        <style>{`
          @media (min-width: 1024px) {
            .modules-dashboard-tilt {
              transform: scale(0.93) translateX(4%);
              transform-origin: center center;
              opacity: 0.93;
            }
          }
        `}</style>

        <div
          className="pointer-events-none absolute -inset-8 -z-10 rounded-3xl"
          style={{
            background:
              "radial-gradient(ellipse at 50% 55%, rgb(254 199 75 / 7%), transparent 68%)",
            filter: "blur(36px)",
          }}
        />

        <div className="modules-dashboard-tilt w-full max-w-md mx-auto overflow-hidden rounded-2xl border border-border bg-card shadow-lift">
          {/* Chrome */}
          <div className="flex items-center gap-2 border-b border-border bg-surface-2 px-4 py-2.5">
            <span className="flex gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
              <span className="h-2.5 w-2.5 rounded-full bg-chart-3/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-teal/70" />
            </span>
            <span className="mx-auto rounded-md border border-border bg-background px-3 py-0.5 text-[0.65rem] text-muted-foreground">
              app.ngohivemanagement.system/modules
            </span>
          </div>

          <div className="p-5">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[0.65rem] font-semibold uppercase tracking-widest text-brand">
                  Module Directory
                </p>
                <p className="mt-0.5 font-display text-sm font-bold text-foreground">
                  10 Connected Modules
                </p>
              </div>
              <span className="rounded-lg border border-border bg-accent px-2 py-1 text-[0.65rem] font-bold text-brand">
                All Active
              </span>
            </div>

            {/* Stats */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {summaryStats.map((s) => (
                <div key={s.label} className="rounded-xl border border-border bg-surface p-3">
                  <p className="text-[0.65rem] text-muted-foreground">{s.label}</p>
                  <p className="mt-1 font-display text-lg font-bold text-foreground">{s.value}</p>
                </div>
              ))}
            </div>

            {/* Module list */}
            <div className="mt-3 overflow-hidden rounded-xl border border-border bg-surface">
              <p className="border-b border-border px-3 py-2 text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground">
                Modules
              </p>
              <ul>
                {moduleRows.map((m, i) => {
                  const Icon = m.icon;
                  return (
                    <li
                      key={m.label}
                      className="flex items-center gap-2.5 px-3 py-2 text-[0.72rem] text-foreground/70"
                      style={{ borderTop: i > 0 ? "1px solid var(--color-border)" : undefined }}
                    >
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-accent">
                        <Icon className="h-3 w-3 text-brand" />
                      </span>
                      <span className="flex-1 truncate">{m.label}</span>
                      <span className="shrink-0 rounded-full bg-teal/15 px-2 py-0.5 text-[0.6rem] font-semibold text-teal">
                        {m.status}
                      </span>
                    </li>
                  );
                })}
                <li
                  className="flex items-center justify-center gap-1.5 px-3 py-2 text-[0.65rem] text-muted-foreground"
                  style={{ borderTop: "1px solid var(--color-border)" }}
                >
                  <CalendarDays className="h-3 w-3" />
                  <FileText className="h-3 w-3" />
                  <KanbanSquare className="h-3 w-3" />
                  <span className="ml-1">+ 5 more modules</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
