import {
  Building2,
  CalendarDays,
  ClipboardList,
  Coins,
  Database,
  FileText,
  Gauge,
  GitBranch,
  HandHeart,
  HeartHandshake,
  KanbanSquare,
  Layers,
  LineChart,
  Lock,
  Package,
  ShieldCheck,
  Users,
  UsersRound,
  Workflow,
  CloudCog,
  FolderTree,
  BadgeCheck,
} from "lucide-react";

export const nav = [
  { label: "Home", to: "/" },
  { label: "Features", to: "/features" },
  { label: "Modules", to: "/modules" },
  { label: "Pricing", to: "/pricing" },
  { label: "About", to: "/about" },
  { label: "FAQ", to: "/faq" },
  // { label: "Contact", to: "/contact" },
] as const;

export const features = [
  {
    icon: Layers,
    title: "Centralized NGO Management",
    short: "Run people, programmes and funding from a single connected workspace.",
    description:
      "Bring organisational information, teams, programmes and records into one platform so every department works from the same, always-current data set.",
    benefits: [
      "Single source of truth across departments",
      "No duplicate registers or parallel spreadsheets",
      "Faster onboarding for new staff",
    ],
  },
  {
    icon: GitBranch,
    title: "Multi-Branch Management",
    short: "Manage every branch, unit and department with clear ownership.",
    description:
      "Create branches and departments, map an organisational hierarchy and give leadership branch-level visibility without losing local control.",
    benefits: [
      "Branch-level dashboards and reporting",
      "Department-wise ownership of records",
      "Consolidated head-office view",
    ],
  },
  {
    icon: ShieldCheck,
    title: "Role-Based Access Control",
    short: "Control access at role, module and action level.",
    description:
      "Define exactly who can view, create, edit or approve within each module, and restrict sensitive beneficiary or donor data to the right people.",
    benefits: [
      "Module and action level permissions",
      "Branch-restricted user accounts",
      "Reduced risk of accidental data exposure",
    ],
  },
  {
    icon: Gauge,
    title: "Real-Time Dashboard",
    short: "Instant overview of donations, projects, beneficiaries and teams.",
    description:
      "Executive dashboards summarise programme progress, funding, beneficiary reach and operational activity the moment data is entered in the field.",
    benefits: [
      "Live programme and funding metrics",
      "Drill-down from summary to record",
      "Board-ready snapshots at any time",
    ],
  },
  {
    icon: HandHeart,
    title: "Donor Management",
    short: "Complete donor records and contribution history in one place.",
    description:
      "Maintain donor and CSR partner profiles, compliance details, donation categories, receipts and the full contribution timeline for each supporter.",
    benefits: [
      "Donor and CSR partner profiles",
      "Receipt and category tracking",
      "Transparent contribution history",
    ],
  },
  {
    icon: LineChart,
    title: "Reporting & Analytics",
    short: "Operational, financial and impact reporting on demand.",
    description:
      "Generate the reports trustees, CSR partners and auditors ask for — by branch, project, period or donor — without rebuilding spreadsheets each time.",
    benefits: [
      "Programme and impact reports",
      "Funding utilisation summaries",
      "Exportable, audit-ready formats",
    ],
  },
  {
    icon: CloudCog,
    title: "Cloud-Based Access",
    short: "Secure access from office, field or branch locations.",
    description:
      "A cloud platform your team can reach from any device, so field teams record data where the work happens instead of at the end of the month.",
    benefits: [
      "Works on desktop, tablet and mobile",
      "No local server maintenance",
      "Always up to date",
    ],
  },
  {
    icon: BadgeCheck,
    title: "Audit-Friendly Records",
    short: "Traceable, structured records that stand up to scrutiny.",
    description:
      "Structured data capture and record history make it straightforward to evidence how funds were used and how beneficiaries were served.",
    benefits: ["Traceable record history", "Consistent data capture", "Faster audit preparation"],
  },
  {
    icon: FolderTree,
    title: "Document Management",
    short: "Keep critical documents organised and accessible.",
    description:
      "Attach documents to beneficiaries, donors, projects and staff, and keep shared organisational files in a single structured library.",
    benefits: [
      "Documents linked to records",
      "Central shared file library",
      "Controlled access by role",
    ],
  },
  {
    icon: Workflow,
    title: "Workflow Management",
    short: "Coordinate tasks and approvals across departments.",
    description:
      "Assign tasks, track status on a Kanban board and keep programme, finance and field teams aligned on what happens next.",
    benefits: [
      "Task assignment and tracking",
      "Kanban workflow views",
      "Clear cross-team coordination",
    ],
  },
];

export const modules = [
  {
    icon: Coins,
    title: "Donor & Donation Management",
    summary: "Donor profiles, CSR details, donation tracking and receipts.",
    description:
      "Keep donor relationships and contributions organised from the first commitment through receipt and reporting.",
    benefits: [
      { title: "Build a complete donor picture", description: "Keep donor, CSR and compliance details together instead of across separate records." },
      { title: "Trace contributions clearly", description: "Review donation categories and contribution history when preparing updates or reports." },
      { title: "Keep receipts accessible", description: "Connect receipt records to donations so your team can find supporting information when needed." },
    ],
    items: [
      "Donor profiles",
      "CSR details",
      "Compliance information",
      "Donation tracking",
      "Receipt management",
      "Donation categories",
    ],
  },
  {
    icon: HeartHandshake,
    title: "Beneficiary Management",
    summary: "Complete beneficiary records with documents and history.",
    description:
      "Build a consistent record for every person your organisation serves. Bring personal, family, education and bank details together with supporting documents and status history, helping authorised teams understand each beneficiary's needs and engagement over time.",
    benefits: [
      { title: "Understand individual needs", description: "Bring personal, family, education and bank details into one beneficiary profile." },
      { title: "Keep supporting documents close", description: "Store relevant documents alongside the record they belong to." },
      { title: "Follow beneficiary history", description: "Use status and history details to understand how a beneficiary's engagement changes over time." },
    ],
    items: [
      "Personal information",
      "Family details",
      "Education details",
      "Bank details",
      "Documents",
      "Beneficiary history",
      "Status tracking",
    ],
  },
  {
    icon: UsersRound,
    title: "Volunteer Management",
    summary: "Registration, skills, attendance, shifts and assignments.",
    description:
      "Coordinate volunteers from registration to their day-to-day contribution. Keep skills, assignments, attendance, shifts, leave and overtime in one place so coordinators can plan coverage, recognise capacity and keep activities moving.",
    benefits: [
      { title: "Match skills to activities", description: "Use volunteer skills and assignments to coordinate the right support for planned work." },
      { title: "Plan schedules with context", description: "Keep shifts, attendance, leave and overtime visible to volunteer coordinators." },
      { title: "Maintain participation records", description: "Review a volunteer's registration and activity details from one place." },
    ],
    items: [
      "Volunteer registration",
      "Skills",
      "Task assignments",
      "Attendance",
      "Shifts",
      "Leave",
      "Overtime",
    ],
  },
  {
    icon: ClipboardList,
    title: "Project Management",
    summary: "Budgets, teams, milestones and beneficiary linkage.",
    description:
      "Plan and monitor programmes with their budgets, teams, milestones and tasks connected in one workspace. Link project activity to beneficiaries and documents, then follow progress against the work your organisation set out to deliver.",
    benefits: [
      { title: "Plan work and budgets together", description: "Keep project budgets, teams and milestones connected to the plan." },
      { title: "Connect projects to people", description: "Link beneficiaries and documents to the projects they relate to." },
      { title: "See progress as work moves", description: "Use tasks and progress tracking to follow delivery beyond the initial project setup." },
    ],
    items: [
      "Project creation",
      "Project budgets",
      "Teams",
      "Milestones",
      "Beneficiary linking",
      "Tasks",
      "Documents",
      "Progress tracking",
    ],
  },
  {
    icon: Package,
    title: "Stock & Asset Management",
    summary: "Stock movement, donor-linked inventory and assets.",
    description:
      "Track supplies and organisational assets from receipt to allocation and movement. Connect donated inventory to its source, keep item and asset categories structured, and maintain a usable history of where resources have gone.",
    benefits: [
      { title: "Follow stock movement", description: "Record stock-in, stock-out and item movement to keep inventory changes visible." },
      { title: "Connect donations to inventory", description: "Retain donor links for donated items and supplies." },
      { title: "Keep asset records structured", description: "Organise assets by category and maintain their movement history." },
    ],
    items: [
      "Stock-in",
      "Stock-out",
      "Item tracking",
      "Donor-linked inventory",
      "Asset management",
      "Asset categories",
      "Movement history",
    ],
  },
  {
    icon: Building2,
    title: "Branch & Department Management",
    summary: "Multiple branches, departments and reporting hierarchy.",
    description:
      "Reflect your organisation's structure with branches and departments that have clear ownership and relationships. Maintain addresses and hierarchy centrally while giving leadership a consolidated view and teams the context they need for branch-level reporting.",
    benefits: [
      { title: "Represent your organisation", description: "Maintain branches, departments and their organisational relationships in one place." },
      { title: "Keep location details together", description: "Manage branch addresses alongside the structure they describe." },
      { title: "Report with branch context", description: "Use the hierarchy to support branch-level and organisation-wide views." },
    ],
    items: [
      "Multiple branches",
      "Departments",
      "Address management",
      "Organizational hierarchy",
      "Branch-level reporting",
    ],
  },
  {
    icon: Lock,
    title: "Users, Roles & Access",
    summary: "Granular RBAC down to module and action level.",
    description:
      "Give staff access that matches their responsibilities instead of relying on shared accounts or broad permissions. Manage users and define module-, action- and branch-specific access so sensitive information stays limited to the people who need it.",
    benefits: [
      { title: "Set clear responsibilities", description: "Manage user accounts and roles around how staff work in the organisation." },
      { title: "Control access by action", description: "Define which modules and actions users can access." },
      { title: "Respect branch boundaries", description: "Scope access by branch where teams should only work with local records." },
    ],
    items: [
      "User management",
      "RBAC",
      "Module permissions",
      "Action permissions",
      "Branch-specific access",
    ],
  },
  {
    icon: CalendarDays,
    title: "Calendar & Events",
    summary: "Shared organisational calendar and scheduling.",
    description:
      "Keep organisational events and important dates visible in a shared calendar. Coordinate schedules across teams and branches so programme activities, meetings and deadlines are easier to plan around.",
    benefits: [
      { title: "Keep dates in one shared view", description: "Make organisational events and important dates easier for teams to find." },
      { title: "Coordinate schedules", description: "Use a shared calendar to plan meetings and activities across teams." },
      { title: "Stay ahead of upcoming work", description: "Keep deadlines and planned activities visible alongside other events." },
    ],
    items: ["Shared calendar", "Events", "Scheduling", "Important dates"],
  },
  {
    icon: KanbanSquare,
    title: "Task / Kanban Management",
    summary: "Assign work and track it through a visual workflow.",
    description:
      "Turn follow-up work into clear, assigned tasks and move it through a visual workflow. Teams can see ownership and status at a glance, making it easier to coordinate hand-offs and identify what needs attention next.",
    benefits: [
      { title: "Make ownership clear", description: "Assign tasks so the person responsible for the next step is easy to identify." },
      { title: "See work status quickly", description: "Track tasks through a visual Kanban workflow." },
      { title: "Coordinate hand-offs", description: "Keep task status visible as work moves between people and teams." },
    ],
    items: ["Task creation", "Assignments", "Status tracking", "Kanban workflow"],
  },
  {
    icon: FileText,
    title: "File Management",
    summary: "Centralised, organised access to shared documents.",
    description:
      "Give teams a reliable place to organise and find shared files. Centralised access keeps documents easier to locate and reuse, reducing the time spent searching across personal folders and disconnected storage.",
    benefits: [
      { title: "Organise shared documents", description: "Keep common files in a central location for your team." },
      { title: "Find files more easily", description: "Use organised file access instead of relying on scattered personal folders." },
      { title: "Make information reusable", description: "Help staff locate existing documents when they need them for ongoing work." },
    ],
    items: ["Shared documents", "File organization", "Centralized document access"],
  },
];

export const faqs: { category: string; items: { q: string; a: string }[] }[] = [
  {
    category: "General",
    items: [
      {
        q: "What is the Ngo Hive Management System?",
        a: "It is a cloud-based NGO management platform that brings beneficiaries, donors, projects, volunteers, inventory, branches and reporting into one connected system, replacing scattered spreadsheets and paper registers.",
      },
      {
        q: "Who is the platform built for?",
        a: "NGOs, trusts, foundations, non-profits, CSR teams, multi-branch organisations and social impact organisations of any size.",
      },
      {
        q: "Do we need technical staff to run it?",
        a: "No. The platform is cloud-hosted and designed for programme and administrative staff. Your team only needs a browser and login credentials.",
      },
    ],
  },
  {
    category: "Features",
    items: [
      {
        q: "Can we see live data across the organisation?",
        a: "Yes. Real-time dashboards summarise donations, beneficiaries, projects and volunteer activity as soon as records are created in the field.",
      },
      {
        q: "Can reports be exported for trustees and donors?",
        a: "Yes. Operational, financial and impact reports can be generated by branch, project, period or donor and exported in audit-friendly formats.",
      },
    ],
  },
  {
    category: "Modules",
    items: [
      {
        q: "Can we start with only a few modules?",
        a: "Yes. Most organisations begin with beneficiary, donor and project management, then enable volunteer, inventory and workflow modules as they scale.",
      },
      {
        q: "Are modules connected to each other?",
        a: "Yes. Donations link to donors and inventory, beneficiaries link to projects, and tasks link to teams, so data entered once is available everywhere it is relevant.",
      },
    ],
  },
  {
    category: "Security",
    items: [
      {
        q: "How is sensitive beneficiary data protected?",
        a: "Access is controlled by role-based permissions at module and action level, so staff only see the records and operations their role allows.",
      },
      {
        q: "Can we restrict users to a single branch?",
        a: "Yes. User accounts can be scoped to specific branches or departments while leadership retains a consolidated view.",
      },
    ],
  },
  {
    category: "Multi-Branch",
    items: [
      {
        q: "Does the platform support multiple branches?",
        a: "Yes. You can create unlimited branches and departments, map your organisational hierarchy and report at branch or organisation level.",
      },
      {
        q: "Can each branch manage its own programmes?",
        a: "Yes. Branch teams manage their own beneficiaries, projects and stock while head office sees consolidated performance.",
      },
    ],
  },
  {
    category: "Pricing",
    items: [
      {
        q: "How is pricing structured?",
        a: "Plans are based on organisation size, number of users and the modules you enable. Starter suits smaller NGOs, Professional suits growing organisations and Enterprise suits multi-branch operations.",
      },
      {
        q: "Are there discounts for registered non-profits?",
        a: "Yes. Share your registration details during the demo and our team will recommend the most cost-effective plan for your organisation.",
      },
    ],
  },
  {
    category: "Implementation",
    items: [
      {
        q: "How long does implementation take?",
        a: "A typical single-branch rollout goes live within two to four weeks, including configuration, data import and staff training. Multi-branch rollouts are phased branch by branch.",
      },
      {
        q: "Can existing records be imported?",
        a: "Yes. Beneficiary, donor and inventory data can be imported from your existing spreadsheets during onboarding.",
      },
    ],
  },
];

export const plans = [
  {
    name: "Starter",
    audience: "For smaller NGOs",
    // price: "₹9,999",
    // period: "/Year",
    description: "Core records and reporting for a single-branch organisation getting started.",
    features: [
      "Up to 10 users",
      "Single branch",
      "Beneficiary & donor management",
      "Project management",
      "Standard reports",
      "Email support",
    ],
    cta: "Talk to sales",
    popular: false,
  },
  {
    name: "Professional",
    audience: "For growing NGOs",
    // price: "₹19,999",
    // period: "/Year",
    description: "The full operational stack for organisations running multiple programmes.",
    features: [
      "Up to 50 users",
      "Up to 5 branches",
      "All Starter modules",
      "Volunteer, stock & asset management",
      "Role-based access control",
      "Advanced dashboards & analytics",
      "Priority support",
    ],
    cta: "Talk to sales",
    popular: true,
  },
  // {
  //   name: "Enterprise",
  //   audience: "For large & multi-branch NGOs",
  //   price: "Custom",
  //   period: "",
  //   description: "Governance, scale and control for federated and multi-state organisations.",
  //   features: [
  //     "Unlimited users",
  //     "Unlimited branches",
  //     "All 20+ modules",
  //     "Custom workflows & reports",
  //     "Data migration & onboarding",
  //     "Dedicated success manager",
  //     "SLA-backed support",
  //   ],
  //   cta: "Talk to Our Team",
  //   popular: false,
  // },
];

export const comparison: { label: string; starter: string; pro: string; enterprise: string }[] = [
  { label: "Users", starter: "10", pro: "50", enterprise: "Unlimited" },
  { label: "Branches", starter: "1", pro: "5", enterprise: "Unlimited" },
  { label: "Beneficiary management", starter: "Yes", pro: "Yes", enterprise: "Yes" },
  { label: "Donor & donation management", starter: "Yes", pro: "Yes", enterprise: "Yes" },
  { label: "Project management", starter: "Yes", pro: "Yes", enterprise: "Yes" },
  { label: "Volunteer management", starter: "—", pro: "Yes", enterprise: "Yes" },
  { label: "Stock & asset management", starter: "—", pro: "Yes", enterprise: "Yes" },
  { label: "Role-based access control", starter: "Basic", pro: "Advanced", enterprise: "Advanced" },
  { label: "Custom reports", starter: "—", pro: "Limited", enterprise: "Unlimited" },
  { label: "Data migration", starter: "—", pro: "Assisted", enterprise: "Managed" },
  { label: "Support", starter: "Email", pro: "Priority", enterprise: "Dedicated + SLA" },
];

export const stats = [
  { value: 20, suffix: "+", label: "Integrated Modules", icon: Layers },
  { value: 100, suffix: "%", label: "Cloud-Based Platform", icon: Database },
  { value: 24, suffix: "/7", label: "Real-Time Reporting", icon: LineChart },
  { value: 5, suffix: "x", label: "Faster Reporting Cycles", icon: Gauge },
  { value: 2000, suffix: "+", label: "NGOs Onboarded", icon: Users },
];
