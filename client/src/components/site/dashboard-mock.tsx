import {
  Building2,
  Coins,
  HeartHandshake,
  LayoutDashboard,
  Package,
  ClipboardList,
  UsersRound,
  Lock,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type ViewKey =
  | "dashboard"
  | "projects"
  | "donations"
  | "beneficiaries"
  | "volunteers"
  | "inventory"
  | "branches"
  | "access";

export const views: {
  key: ViewKey;
  label: string;
  title: string;
  caption: string;
  metrics: { label: string; value: string; delta: string }[];
  rows: { name: string; meta: string; status: string; value: string }[];
  bars: number[];
}[] = [
  {
    key: "dashboard",
    label: "Executive Dashboard",
    title: "Organisation Overview",
    caption: "Live view of funding, programmes and reach across all branches.",
    metrics: [
      { label: "Donations (MTD)", value: "₹18.4L", delta: "+12.4%" },
      { label: "Beneficiaries", value: "12,480", delta: "+318" },
      { label: "Active Projects", value: "36", delta: "+4" },
    ],
    rows: [
      { name: "Nutrition Programme", meta: "Pune · Health", status: "On track", value: "72%" },
      { name: "School Kits Drive", meta: "Nashik · Education", status: "On track", value: "88%" },
      { name: "Skill Training", meta: "Nagpur · Livelihood", status: "At risk", value: "41%" },
      { name: "Water Access", meta: "Satara · WASH", status: "On track", value: "64%" },
    ],
    bars: [42, 58, 51, 74, 66, 88, 79, 94],
  },
  {
    key: "projects",
    label: "Project Management",
    title: "Programmes & Milestones",
    caption: "Budgets, teams, milestones and linked beneficiaries per project.",
    metrics: [
      { label: "Budget Utilised", value: "68%", delta: "+6.2%" },
      { label: "Milestones Due", value: "14", delta: "This month" },
      { label: "Teams Assigned", value: "22", delta: "+3" },
    ],
    rows: [
      {
        name: "Nutrition Programme",
        meta: "Budget ₹24L · 6 milestones",
        status: "In progress",
        value: "72%",
      },
      {
        name: "Digital Literacy",
        meta: "Budget ₹9L · 4 milestones",
        status: "In progress",
        value: "55%",
      },
      {
        name: "Women Livelihood",
        meta: "Budget ₹15L · 8 milestones",
        status: "Planning",
        value: "12%",
      },
      {
        name: "Relief Distribution",
        meta: "Budget ₹6L · 3 milestones",
        status: "Completed",
        value: "100%",
      },
    ],
    bars: [30, 45, 52, 60, 71, 68, 82, 90],
  },
  {
    key: "donations",
    label: "Donations",
    title: "Donor & Contribution Ledger",
    caption: "Donor profiles, CSR partners, categories and receipt tracking.",
    metrics: [
      { label: "Received (FY)", value: "₹1.92Cr", delta: "+18%" },
      { label: "CSR Partners", value: "27", delta: "+5" },
      { label: "Receipts Issued", value: "1,046", delta: "100%" },
    ],
    rows: [
      {
        name: "Meridian Foundation",
        meta: "CSR · Education",
        status: "Receipted",
        value: "₹12,00,000",
      },
      { name: "Arjun Mehta", meta: "Individual · General", status: "Receipted", value: "₹25,000" },
      { name: "Nova Industries", meta: "CSR · Health", status: "Pending", value: "₹8,50,000" },
      { name: "Kiran Trust", meta: "Grant · Livelihood", status: "Receipted", value: "₹4,75,000" },
    ],
    bars: [55, 62, 48, 71, 84, 76, 91, 97],
  },
  {
    key: "beneficiaries",
    label: "Beneficiaries",
    title: "Beneficiary Records",
    caption: "Personal, family, education, bank and document records with history.",
    metrics: [
      { label: "Total Registered", value: "12,480", delta: "+318" },
      { label: "Active Cases", value: "4,206", delta: "+92" },
      { label: "Docs Verified", value: "96%", delta: "+2.1%" },
    ],
    rows: [
      { name: "Sunita Patil", meta: "Pune · Nutrition", status: "Active", value: "ID 10428" },
      { name: "Ramesh Kumar", meta: "Nashik · Education", status: "Active", value: "ID 10429" },
      { name: "Fatima Shaikh", meta: "Nagpur · Livelihood", status: "Review", value: "ID 10430" },
      { name: "Deepak Rao", meta: "Satara · WASH", status: "Active", value: "ID 10431" },
    ],
    bars: [38, 44, 57, 63, 69, 78, 85, 92],
  },
  {
    key: "volunteers",
    label: "Volunteers",
    title: "Volunteer Operations",
    caption: "Registration, skills, shifts, attendance and task assignment.",
    metrics: [
      { label: "Active Volunteers", value: "842", delta: "+64" },
      { label: "Shifts This Week", value: "128", delta: "+11" },
      { label: "Attendance", value: "93%", delta: "+3.5%" },
    ],
    rows: [
      { name: "Anita Desai", meta: "Teaching · Pune", status: "On shift", value: "18 hrs" },
      { name: "Vikram Singh", meta: "Logistics · Nashik", status: "Assigned", value: "12 hrs" },
      { name: "Priya Nair", meta: "Counselling · Pune", status: "On shift", value: "22 hrs" },
      { name: "Imran Khan", meta: "Field survey · Nagpur", status: "Leave", value: "0 hrs" },
    ],
    bars: [48, 52, 61, 58, 72, 80, 76, 88],
  },
  {
    key: "inventory",
    label: "Inventory",
    title: "Stock & Asset Register",
    caption: "Stock-in, stock-out, donor-linked items and movement history.",
    metrics: [
      { label: "Items In Stock", value: "6,340", delta: "+412" },
      { label: "Assets Tracked", value: "289", delta: "+16" },
      { label: "Low Stock Alerts", value: "7", delta: "Action needed" },
    ],
    rows: [
      {
        name: "Nutrition Kits",
        meta: "Donor: Meridian · Warehouse A",
        status: "In stock",
        value: "1,240",
      },
      {
        name: "School Bags",
        meta: "Donor: Nova · Warehouse B",
        status: "Dispatched",
        value: "860",
      },
      { name: "Water Filters", meta: "Donor: Kiran Trust", status: "Low stock", value: "48" },
      { name: "Laptops", meta: "Asset · IT", status: "Assigned", value: "62" },
    ],
    bars: [60, 55, 64, 58, 70, 66, 74, 81],
  },
  {
    key: "branches",
    label: "Branch Management",
    title: "Branches & Departments",
    caption: "Branch hierarchy, departments and branch-level performance.",
    metrics: [
      { label: "Branches", value: "9", delta: "+2" },
      { label: "Departments", value: "31", delta: "+4" },
      { label: "Staff Mapped", value: "418", delta: "+27" },
    ],
    rows: [
      {
        name: "Pune (HQ)",
        meta: "6 departments · 142 staff",
        status: "Active",
        value: "34 projects",
      },
      { name: "Nashik", meta: "4 departments · 68 staff", status: "Active", value: "12 projects" },
      { name: "Nagpur", meta: "5 departments · 74 staff", status: "Active", value: "15 projects" },
      {
        name: "Satara",
        meta: "3 departments · 41 staff",
        status: "Onboarding",
        value: "5 projects",
      },
    ],
    bars: [40, 47, 55, 62, 58, 71, 77, 84],
  },
  {
    key: "access",
    label: "User Access",
    title: "Users, Roles & Permissions",
    caption: "Role, module and action level permissions with branch scoping.",
    metrics: [
      { label: "Active Users", value: "418", delta: "+27" },
      { label: "Roles Defined", value: "16", delta: "+3" },
      { label: "Restricted Modules", value: "9", delta: "Configured" },
    ],
    rows: [
      {
        name: "Programme Manager",
        meta: "Projects, Beneficiaries",
        status: "Edit",
        value: "All branches",
      },
      {
        name: "Branch Coordinator",
        meta: "Beneficiaries, Volunteers",
        status: "Edit",
        value: "Nashik only",
      },
      {
        name: "Finance Officer",
        meta: "Donations, Reports",
        status: "Approve",
        value: "All branches",
      },
      { name: "Field Volunteer", meta: "Beneficiaries", status: "View", value: "Assigned project" },
    ],
    bars: [35, 42, 49, 56, 61, 68, 73, 80],
  },
];

export const viewIcons: Record<ViewKey, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  projects: ClipboardList,
  donations: Coins,
  beneficiaries: HeartHandshake,
  volunteers: UsersRound,
  inventory: Package,
  branches: Building2,
  access: Lock,
};

export function DashboardMock({ view = "dashboard" }: { view?: ViewKey }) {
  const data = views.find((v) => v.key === view) ?? views[0]!;
  const Icon = viewIcons[data.key];
  const navigationViews =
    view === "access" ? views.filter((item) => item.key !== "branches") : views.slice(0, 6);

  return (
    <div className="surface-card overflow-hidden rounded-2xl">
      <div className="flex items-center gap-2 border-b border-border bg-surface-2 px-4 py-3">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
          <span className="h-2.5 w-2.5 rounded-full bg-chart-3/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-teal/70" />
        </span>
        <span className="mx-auto truncate rounded-md border border-border bg-background px-3 py-1 text-[0.7rem] text-muted-foreground">
          app.ngohivemanagement.system/{data.key}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[8.5rem_minmax(0,1fr)]">
        <aside className="hidden flex-col gap-1 border-r border-border bg-surface p-3 sm:flex">
          {navigationViews.map((v) => {
            const VIcon = viewIcons[v.key];
            return (
              <span
                key={v.key}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-2.5 py-2 text-[0.72rem] font-medium",
                  v.key === data.key ? "bg-accent text-accent-foreground" : "text-muted-foreground",
                )}
              >
                <VIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{v.label}</span>
              </span>
            );
          })}
        </aside>

        <div className="min-w-0 p-4 sm:p-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="brand-gradient grid h-8 w-8 shrink-0 place-items-center rounded-lg text-brand-foreground">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold">{data.title}</p>
              <p className="truncate text-[0.7rem] text-muted-foreground">{data.caption}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {data.metrics.map((metric) => (
              <div key={metric.label} className="rounded-xl border border-border bg-surface-2 p-3">
                <p className="truncate text-[0.68rem] text-muted-foreground">{metric.label}</p>
                <p className="mt-1 font-display text-lg font-bold">{metric.value}</p>
                <p className="text-[0.68rem] font-medium text-teal">{metric.delta}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 flex h-24 items-end gap-1.5 rounded-xl border border-border bg-surface-2 p-3">
            {data.bars.map((height, index) => (
              <span
                key={index}
                className="brand-gradient w-full rounded-t-sm opacity-90"
                style={{ height: `${height}%` }}
                aria-hidden="true"
              />
            ))}
          </div>

          <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
            {data.rows.map((row) => (
              <li key={row.name} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">{row.name}</p>
                  <p className="truncate text-[0.68rem] text-muted-foreground">{row.meta}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xs font-semibold">{row.value}</p>
                  <p className="text-[0.68rem] text-muted-foreground">{row.status}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
