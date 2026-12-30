import { Target, Eye, HeartHandshake, Compass, ShieldCheck, Rocket } from "lucide-react";

const pillars = [
  { icon: Target, label: "Mission", desc: "Operational clarity for every NGO" },
  { icon: Eye, label: "Vision", desc: "Impact reporting as a by-product" },
  { icon: HeartHandshake, label: "Values", desc: "Dignity, privacy, honest reporting" },
];

const reasons = [
  { icon: Compass, label: "NGO-first workflows" },
  { icon: ShieldCheck, label: "Governance from day one" },
  { icon: Rocket, label: "Live in weeks" },
];

const orgStats = [
  { value: "10+", label: "Years NGO experience" },
  { value: "20+", label: "Integrated modules" },
  { value: "100%", label: "Cloud-based" },
  { value: "1", label: "Source of truth" },
];

const floatingBadges = [
  { label: "Built with NGOs", delay: "0s", pos: { top: "5%", right: "-3%" } },
  { label: "Field-tested design", delay: "2.2s", pos: { bottom: "5%", left: "2%" } },
];

export function AboutHeroVisual() {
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
          background: "radial-gradient(60% 60% at 55% 50%, rgb(254 199 75 / 10%), transparent 72%)",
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
            .about-visual-tilt {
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

        <div className="about-visual-tilt w-full max-w-md mx-auto overflow-hidden rounded-2xl border border-border bg-card shadow-lift">
          {/* Chrome */}
          <div className="flex items-center gap-2 border-b border-border bg-surface-2 px-4 py-2.5">
            <span className="flex gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
              <span className="h-2.5 w-2.5 rounded-full bg-chart-3/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-teal/70" />
            </span>
            <span className="mx-auto rounded-md border border-border bg-background px-3 py-0.5 text-[0.65rem] text-muted-foreground">
              ngohivemanagement.system / about
            </span>
          </div>

          <div className="p-5">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[0.65rem] font-semibold uppercase tracking-widest text-brand">
                  Our Story
                </p>
                <p className="mt-0.5 font-display text-sm font-bold text-foreground">
                  Built With NGOs
                </p>
              </div>
              <span className="rounded-lg border border-border bg-accent px-2 py-1 text-[0.65rem] font-bold text-brand">
                Since 2020
              </span>
            </div>

            {/* Org stats */}
            <div className="mt-4 grid grid-cols-2 gap-2">
              {orgStats.map((s) => (
                <div key={s.label} className="rounded-xl border border-border bg-surface p-3">
                  <p className="font-display text-lg font-bold text-brand">{s.value}</p>
                  <p className="text-[0.62rem] text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Mission / Vision / Values */}
            <div className="mt-3 overflow-hidden rounded-xl border border-border bg-surface">
              <p className="border-b border-border px-3 py-2 text-[0.62rem] font-semibold uppercase tracking-widest text-muted-foreground">
                What drives us
              </p>
              {pillars.map((p, i) => {
                const Icon = p.icon;
                return (
                  <div
                    key={p.label}
                    className="flex items-start gap-2.5 px-3 py-2.5"
                    style={{ borderTop: i > 0 ? "1px solid var(--color-border)" : undefined }}
                  >
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-accent">
                      <Icon className="h-3.5 w-3.5 text-brand" />
                    </span>
                    <div>
                      <p className="text-[0.7rem] font-semibold text-foreground">{p.label}</p>
                      <p className="text-[0.62rem] text-muted-foreground">{p.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Why choose us */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {reasons.map((r) => {
                const Icon = r.icon;
                return (
                  <div
                    key={r.label}
                    className="rounded-xl border border-border bg-surface p-2.5 text-center"
                  >
                    <Icon className="mx-auto h-3.5 w-3.5 text-brand" />
                    <p className="mt-1 text-[0.58rem] font-semibold leading-tight text-foreground/70">
                      {r.label}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
