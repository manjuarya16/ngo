import { Users, FolderOpen, IndianRupee, Heart } from "lucide-react";

const stats = [
  { label: "Total Beneficiaries", value: "2,450" },
  { label: "Active Projects", value: "18" },
  { label: "Total Donations", value: "₹12.4L" },
  { label: "Volunteers", value: "186" },
];

const activity = [
  "New beneficiary registered",
  "Donation received — ₹25,000",
  "Project milestone updated",
  "Volunteer onboarded",
];

const floatingCards = [
  { icon: Users, label: "2,450 Beneficiaries", delay: "0s" },
  { icon: FolderOpen, label: "18 Active Projects", delay: "1.8s" },
  { icon: IndianRupee, label: "₹12.4L Donations", delay: "3.6s" },
];

export function HeroDashboard() {
  return (
    <div
      className="relative flex items-center justify-center"
      style={{ zIndex: 2 }}
      aria-hidden="true"
    >
      {/* Radial glow */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: "radial-gradient(55% 55% at 55% 50%, rgb(254 199 75 / 12%), transparent 70%)",
        }}
      />

      {/* Scale wrapper */}
      <div
        className="w-full"
        style={{ animation: "reveal-up 0.9s 0.35s cubic-bezier(0.22,1,0.36,1) both" }}
      >
        <style>{`
          @media (min-width: 1024px) {
            .dashboard-tilt {
              transform: scale(0.93) translateX(4%);
              transform-origin: center center;
              opacity: 0.93;
            }
          }
        `}</style>

        {/* Depth glow */}
        <div
          className="pointer-events-none absolute -inset-8 -z-10 rounded-3xl"
          style={{
            background:
              "radial-gradient(ellipse at 50% 55%, rgb(254 199 75 / 7%), transparent 68%)",
            filter: "blur(36px)",
          }}
        />

        {/* Main card */}
        <div className="dashboard-tilt w-full max-w-md mx-auto overflow-hidden rounded-2xl border border-border bg-card shadow-lift">
          {/* Browser chrome */}
          <div className="flex items-center gap-2 border-b border-border bg-surface-2 px-4 py-2.5">
            <span className="flex gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
              <span className="h-2.5 w-2.5 rounded-full bg-chart-3/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-teal/70" />
            </span>
            <span className="mx-auto rounded-md border border-border bg-background px-3 py-0.5 text-[0.65rem] text-muted-foreground">
              ngohivemanagement.system
            </span>
          </div>

          <div className="p-5">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[0.65rem] font-semibold uppercase tracking-widest text-brand">
                  NGO Management System
                </p>
                <p className="mt-0.5 font-display text-sm font-bold text-foreground">
                  Organisation Overview
                </p>
              </div>
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-accent">
                <Heart className="h-4 w-4 text-brand" />
              </span>
            </div>

            {/* Stats grid */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {stats.map((s) => (
                <div key={s.label} className="rounded-xl border border-border bg-surface p-3">
                  <p className="text-[0.65rem] text-muted-foreground">{s.label}</p>
                  <p className="mt-1 font-display text-lg font-bold text-foreground">{s.value}</p>
                </div>
              ))}
            </div>

            {/* Mini bar chart */}
            <div className="mt-3 overflow-hidden rounded-xl border border-border bg-surface px-3 pt-2 pb-0">
              <div className="flex h-12 items-end gap-1">
                {[42, 58, 51, 74, 66, 88, 79, 94, 70, 85].map((h, i) => (
                  <span
                    key={i}
                    className="w-full rounded-t-sm brand-gradient opacity-85"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>

            {/* Recent activity */}
            <div className="mt-3 rounded-xl border border-border bg-surface p-3">
              <p className="mb-2 text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground">
                Recent Activity
              </p>
              <ul className="space-y-1.5">
                {activity.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2 text-[0.72rem] text-foreground/70"
                  >
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
