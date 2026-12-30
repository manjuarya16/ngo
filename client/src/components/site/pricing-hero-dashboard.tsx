import { Star, Check, Users, Building2, Layers } from "lucide-react";

const plans = [
  {
    name: "Starter",
    price: "₹9,999",
    period: "/yr",
    users: "10 users",
    branches: "1 branch",
    popular: false,
  },
  {
    name: "Professional",
    price: "₹19,999",
    period: "/yr",
    users: "50 users",
    branches: "5 branches",
    popular: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    users: "Unlimited",
    branches: "Unlimited",
    popular: false,
  },
];

const highlights = [
  { icon: Layers, label: "20+ Modules", value: "All plans" },
  { icon: Users, label: "Non-profit discount", value: "Available" },
  { icon: Building2, label: "Multi-branch", value: "Pro & above" },
];

const floatingBadges = [
  { label: "No hidden fees", delay: "0s", pos: { top: "6%", right: "-4%" } },
  { label: "Cancel anytime", delay: "2s", pos: { bottom: "18%", right: "-6%" } },
  { label: "Free onboarding", delay: "3.6s", pos: { bottom: "4%", left: "2%" } },
];

export function PricingHeroDashboard() {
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
            .pricing-dashboard-tilt {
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

        <div className="pricing-dashboard-tilt w-full max-w-md mx-auto overflow-hidden rounded-2xl border border-border bg-card shadow-lift">
          {/* Chrome */}
          <div className="flex items-center gap-2 border-b border-border bg-surface-2 px-4 py-2.5">
            <span className="flex gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
              <span className="h-2.5 w-2.5 rounded-full bg-chart-3/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-teal/70" />
            </span>
            <span className="mx-auto rounded-md border border-border bg-background px-3 py-0.5 text-[0.65rem] text-muted-foreground">
              app.ngohivemanagement.system/pricing
            </span>
          </div>

          <div className="p-5">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[0.65rem] font-semibold uppercase tracking-widest text-brand">
                  Pricing Plans
                </p>
                <p className="mt-0.5 font-display text-sm font-bold text-foreground">
                  Choose Your Plan
                </p>
              </div>
              <span className="rounded-lg border border-border bg-accent px-2 py-1 text-[0.65rem] font-bold text-brand">
                3 Plans
              </span>
            </div>

            {/* Plan rows */}
            <div className="mt-4 space-y-2">
              {plans.map((p) => (
                <div
                  key={p.name}
                  className={`relative flex items-center justify-between rounded-xl border px-3 py-2.5 ${p.popular ? "border-brand/40 bg-accent" : "border-border bg-surface"}`}
                >
                  {p.popular && (
                    <span className="absolute -top-2 left-3 flex items-center gap-1 rounded-full brand-gradient px-2 py-0.5 text-[0.55rem] font-bold text-brand-foreground">
                      <Star className="h-2.5 w-2.5" /> Popular
                    </span>
                  )}
                  <div>
                    <p className="text-[0.72rem] font-semibold text-foreground">{p.name}</p>
                    <p className="text-[0.62rem] text-muted-foreground">
                      {p.users} · {p.branches}
                    </p>
                  </div>
                  <p className="font-display text-base font-bold text-brand">
                    {p.price}
                    <span className="text-[0.6rem] font-normal text-muted-foreground">
                      {p.period}
                    </span>
                  </p>
                </div>
              ))}
            </div>

            {/* Highlights */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {highlights.map((h) => {
                const Icon = h.icon;
                return (
                  <div
                    key={h.label}
                    className="rounded-xl border border-border bg-surface p-2.5 text-center"
                  >
                    <Icon className="mx-auto h-3.5 w-3.5 text-brand" />
                    <p className="mt-1 text-[0.6rem] font-semibold text-foreground">{h.value}</p>
                    <p className="text-[0.58rem] text-muted-foreground">{h.label}</p>
                  </div>
                );
              })}
            </div>

            {/* All plans include */}
            <div className="mt-3 rounded-xl border border-border bg-surface px-3 py-2.5">
              <p className="mb-2 text-[0.62rem] font-semibold uppercase tracking-widest text-muted-foreground">
                All plans include
              </p>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                {["Cloud access", "Real-time dashboard", "Email support", "Data import"].map(
                  (f) => (
                    <span
                      key={f}
                      className="flex items-center gap-1.5 text-[0.65rem] text-foreground/70"
                    >
                      <Check className="h-3 w-3 shrink-0 text-teal" />
                      {f}
                    </span>
                  ),
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
