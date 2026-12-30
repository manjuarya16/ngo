import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "./next-compat";
import "./home-hero-banner.css";

type IconName =
  | "users"
  | "layers"
  | "heart"
  | "chart"
  | "rupee"
  | "book"
  | "cap"
  | "box"
  | "grid"
  | "gear"
  | "calendar";

type ProgressRow = {
  icon: IconName;
  name: string;
  detail: string;
  progress: number;
};

type ChartSpec =
  | { type: "line" | "bars"; values: number[]; max: number }
  | { type: "multi"; values: [number[], number[]]; max: number };

type DashboardTab = {
  name: string;
  title: string;
  subtitle: string;
  kpis: { icon: IconName; label: string; value: string; change: string }[];
  cards: [
    { title: string; rows?: ProgressRow[]; chart?: ChartSpec },
    { title: string; rows?: ProgressRow[]; chart?: ChartSpec },
  ];
};

const iconShapes: Record<IconName, ReactNode> = {
  users: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
      <circle cx="17" cy="9" r="2.4" />
      <path d="M17 14.5c2.4 0 4 1.7 4 4" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 4.5-9 4.5-9-4.5z" />
      <path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5" />
    </>
  ),
  heart: <path d="M12 20s-8-4.8-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.2 12 20 12 20Z" />,
  chart: <path d="M5 20v-7M10 20V6M15 20v-9M20 20H3" />,
  rupee: <path d="M7 5h10M7 9h10M7 5c6 0 7 7 0 7H7l8 7" />,
  book: <path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14" />,
  cap: <path d="m2 9 10-5 10 5-10 5zM6 11.5V16c3 2.5 9 2.5 12 0v-4.5" />,
  box: <path d="m4 8 8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9" />,
  grid: (
    <>
      <rect x="4" y="4" width="6" height="6" rx="1" />
      <rect x="14" y="4" width="6" height="6" rx="1" />
      <rect x="4" y="14" width="6" height="6" rx="1" />
      <rect x="14" y="14" width="6" height="6" rx="1" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
    </>
  ),
  calendar: <path d="M4 5h16v15H4zM4 10h16M9 3v4M15 3v4" />,
};

function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg
      className={`hbb-icon ${className}`}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      {iconShapes[name]}
    </svg>
  );
}

const featureCards = [
  { icon: "users", title: "Beneficiaries", detail: "Manage & track records" },
  { icon: "layers", title: "Projects", detail: "Plan, monitor & report" },
  { icon: "heart", title: "Donations", detail: "Track contributions" },
  { icon: "chart", title: "Reports", detail: "Generate impact insights" },
] satisfies { icon: IconName; title: string; detail: string }[];

const dashboardTabs: DashboardTab[] = [
  {
    name: "Dashboard",
    title: "Good Morning!",
    subtitle: "Here's what's happening with your NGO today.",
    kpis: [
      { icon: "rupee", label: "Donations (MTD)", value: "₹18.4L", change: "↑ +12.4%" },
      { icon: "users", label: "Beneficiaries", value: "12,480", change: "↑ +318" },
      { icon: "layers", label: "Active Projects", value: "36", change: "↑ +4" },
      { icon: "users", label: "Volunteers", value: "842", change: "↑ +28" },
    ],
    cards: [
      {
        title: "Project Progress",
        rows: [
          { icon: "heart", name: "Nutrition Program", detail: "Pune · Health", progress: 72 },
          { icon: "book", name: "School Kits Drive", detail: "Nashik · Education", progress: 64 },
          { icon: "cap", name: "Skill Training", detail: "Nagpur · Livelihood", progress: 41 },
        ],
      },
      { title: "Donations Trend", chart: { type: "line", values: [2.2, 5, 6, 9.4, 10.6, 16], max: 18 } },
    ],
  },
  {
    name: "Projects",
    title: "Projects",
    subtitle: "Plan, monitor and report on every programme.",
    kpis: [
      { icon: "layers", label: "Active", value: "36", change: "↑ +4" },
      { icon: "chart", label: "Completed", value: "128", change: "↑ +9" },
      { icon: "rupee", label: "Budget Used", value: "₹2.4Cr", change: "↑ +6.2%" },
      { icon: "chart", label: "On Track", value: "91%", change: "↑ +3%" },
    ],
    cards: [
      {
        title: "Project Progress",
        rows: [
          { icon: "heart", name: "Clean Water Camps", detail: "Thane · Health", progress: 88 },
          { icon: "book", name: "Digital Classrooms", detail: "Pune · Education", progress: 79 },
          { icon: "cap", name: "Women Livelihood", detail: "Nagpur · Livelihood", progress: 56 },
        ],
      },
      { title: "Spend by Month", chart: { type: "bars", values: [4, 6, 5, 8, 7, 9], max: 10 } },
    ],
  },
  {
    name: "Donations",
    title: "Donations",
    subtitle: "Track every contribution as it comes in.",
    kpis: [
      { icon: "rupee", label: "Collected (MTD)", value: "₹18.4L", change: "↑ +12.4%" },
      { icon: "heart", label: "Donors", value: "2,340", change: "↑ +86" },
      { icon: "rupee", label: "Avg. Gift", value: "₹7,850", change: "↑ +4.1%" },
      { icon: "heart", label: "Recurring", value: "61%", change: "↑ +5%" },
    ],
    cards: [
      { title: "Monthly Donations (₹L)", chart: { type: "bars", values: [6.1, 7.4, 9.8, 8.9, 12.6, 18.4], max: 20 } },
      { title: "Online vs Offline", chart: { type: "multi", values: [[1, 3, 4.5, 6, 8, 11], [1.4, 2.5, 3, 4, 3.8, 5.4]], max: 12 } },
    ],
  },
  {
    name: "Beneficiaries",
    title: "Beneficiaries",
    subtitle: "Manage and track every person you serve.",
    kpis: [
      { icon: "users", label: "Registered", value: "12,480", change: "↑ +318" },
      { icon: "users", label: "New This Month", value: "318", change: "↑ +22%" },
      { icon: "layers", label: "Programmes", value: "36", change: "↑ +4" },
      { icon: "heart", label: "Satisfaction", value: "96%", change: "↑ +2%" },
    ],
    cards: [
      {
        title: "Reach by Sector",
        rows: [
          { icon: "heart", name: "Health", detail: "Pune · 5,120", progress: 82 },
          { icon: "book", name: "Education", detail: "Nashik · 4,310", progress: 68 },
          { icon: "cap", name: "Livelihood", detail: "Nagpur · 3,050", progress: 47 },
        ],
      },
      { title: "Beneficiaries Growth", chart: { type: "line", values: [6.4, 7.9, 9.1, 10.2, 11.5, 12.5], max: 14 } },
    ],
  },
  {
    name: "Volunteers",
    title: "Volunteers",
    subtitle: "Keep your community engaged and organised.",
    kpis: [
      { icon: "users", label: "Active", value: "842", change: "↑ +28" },
      { icon: "calendar", label: "Hours Given", value: "3,260", change: "↑ +340" },
      { icon: "box", label: "Tasks Done", value: "1,120", change: "↑ +64" },
      { icon: "heart", label: "Retention", value: "88%", change: "↑ +3%" },
    ],
    cards: [
      { title: "Hours per Month", chart: { type: "bars", values: [380, 460, 520, 590, 640, 670], max: 720 } },
      { title: "Volunteer Growth", chart: { type: "line", values: [610, 650, 700, 742, 790, 842], max: 900 } },
    ],
  },
  {
    name: "Inventory",
    title: "Inventory",
    subtitle: "Know what is in stock at every branch.",
    kpis: [
      { icon: "box", label: "Items", value: "1,846", change: "↑ +112" },
      { icon: "box", label: "Low Stock", value: "14", change: "↓ -3" },
      { icon: "layers", label: "Branches", value: "9", change: "↑ +1" },
      { icon: "rupee", label: "Stock Value", value: "₹32L", change: "↑ +5%" },
    ],
    cards: [
      {
        title: "Stock Levels",
        rows: [
          { icon: "book", name: "School Kits", detail: "Nashik", progress: 74 },
          { icon: "heart", name: "Food Packs", detail: "Pune", progress: 52 },
          { icon: "box", name: "Medical Supplies", detail: "Thane", progress: 31 },
        ],
      },
      { title: "Items Dispatched", chart: { type: "bars", values: [210, 260, 240, 320, 300, 380], max: 420 } },
    ],
  },
  {
    name: "Reports",
    title: "Reports",
    subtitle: "Generate impact insights in a click.",
    kpis: [
      { icon: "chart", label: "Reports", value: "64", change: "↑ +8" },
      { icon: "chart", label: "Impact Score", value: "94%", change: "↑ +6 pts" },
      { icon: "layers", label: "Programmes", value: "36", change: "↑ +4" },
      { icon: "calendar", label: "Next Audit", value: "12 Jan", change: "On time" },
    ],
    cards: [
      {
        title: "Report Completion",
        rows: [
          { icon: "chart", name: "Annual Impact", detail: "FY 2026", progress: 92 },
          { icon: "rupee", name: "Donor Statements", detail: "Quarterly", progress: 78 },
          { icon: "users", name: "Field Survey", detail: "In progress", progress: 55 },
        ],
      },
      { title: "Outcomes vs Spend", chart: { type: "multi", values: [[5, 8, 9, 12, 13, 18], [8, 10, 14, 15, 19, 22]], max: 24 } },
    ],
  },
];

const navigation: { icon: IconName; label: string }[] = [
  { icon: "grid", label: "Dashboard" },
  { icon: "layers", label: "Projects" },
  { icon: "heart", label: "Donations" },
  { icon: "users", label: "Beneficiaries" },
  { icon: "users", label: "Volunteers" },
  { icon: "box", label: "Inventory" },
  { icon: "chart", label: "Reports" },
  { icon: "gear", label: "Settings" },
];

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const chartWidth = 400;
const chartHeight = 190;
const chartPadding = { left: 12, right: 20, top: 16, bottom: 30 };

function xAt(index: number, count: number) {
  return chartPadding.left + (index * (chartWidth - chartPadding.left - chartPadding.right)) / (count - 1);
}

function yAt(value: number, max: number) {
  return chartHeight - chartPadding.bottom - (value / max) * (chartHeight - chartPadding.top - chartPadding.bottom);
}

function smoothPath(points: [number, number][]) {
  if (!points.length) return "";
  let path = `M${points[0][0]},${points[0][1]}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[index - 1] || points[index];
    const start = points[index];
    const end = points[index + 1];
    const next = points[index + 2] || end;
    path += ` C${start[0] + (end[0] - previous[0]) / 6},${start[1] + (end[1] - previous[1]) / 6},${end[0] - (next[0] - start[0]) / 6},${end[1] - (next[1] - start[1]) / 6},${end[0]},${end[1]}`;
  }
  return path;
}

function Chart({ spec, tabIndex, panelIndex }: { spec: ChartSpec; tabIndex: number; panelIndex: number }) {
  const gradientId = `hbb-area-${tabIndex}-${panelIndex}`;
  const lines = spec.type === "multi" ? spec.values : [spec.values];
  const linePaths = lines.map((values) => {
    const points = values.map((value, index) => [xAt(index, values.length), yAt(value, spec.max)] as [number, number]);
    return { points, path: smoothPath(points) };
  });
  const barSpacing = (chartWidth - chartPadding.left - chartPadding.right) / 6;

  return (
    <svg className="hbb-chart" viewBox={`0 0 ${chartWidth} ${chartHeight}`} role="img" aria-label={`${spec.type} chart`}>
      {months.map((month, index) => {
        const x =
          spec.type === "bars"
            ? chartPadding.left + barSpacing * (index + 0.5)
            : xAt(index, 6);
        return (
          <text className="hbb-chart-label" key={month} x={x} y={chartHeight - 8} textAnchor="middle">
            {month}
          </text>
        );
      })}
      {spec.type === "bars" ? (
        spec.values.map((value, index) => {
          const x = chartPadding.left + barSpacing * (index + 0.5) - (barSpacing * 0.5) / 2;
          const y = yAt(value, spec.max);
          return (
            <rect
              className="hbb-bar"
              key={`${index}-${value}`}
              style={{ animationDelay: `${index * 0.08}s` }}
              x={x}
              y={y}
              width={barSpacing * 0.5}
              height={chartHeight - chartPadding.bottom - y}
              rx="8"
              fill={index === 5 ? "var(--brand-soft)" : "var(--brand)"}
              opacity={index === 5 ? 1 : 0.85}
            />
          );
        })
      ) : (
        <>
          {spec.type === "line" && (
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--brand)" stopOpacity=".3" />
                <stop offset="1" stopColor="var(--brand)" stopOpacity="0" />
              </linearGradient>
            </defs>
          )}
          {linePaths.map(({ points, path }, index) => {
            const last = points[points.length - 1];
            const areaPath =
              `${path} L${last[0]},${chartHeight - chartPadding.bottom} ` +
              `L${points[0][0]},${chartHeight - chartPadding.bottom}Z`;
            return (
              <g className={`hbb-line-series${index === 1 ? " is-secondary" : ""}`} key={index}>
                {spec.type === "line" && index === 0 && (
                  <path className="hbb-area" fill={`url(#${gradientId})`} d={areaPath} />
                )}
                <path className="hbb-line" pathLength="1" d={path} />
                <circle className="hbb-chart-dot" cx={last[0]} cy={last[1]} r="6" />
              </g>
            );
          })}
        </>
      )}
    </svg>
  );
}

function DashboardCard({
  card,
  activeTab,
  panelIndex,
}: {
  card: DashboardTab["cards"][number];
  activeTab: number;
  panelIndex: number;
}) {
  return (
    <section className="hbb-dashboard-card">
      <h3>{card.title}</h3>
      {card.rows ? (
        card.rows.map((row, index) => (
          <div className="hbb-progress-row" key={row.name} style={{ "--row-index": index } as CSSProperties}>
            <span className="hbb-row-icon">
              <Icon name={row.icon} />
            </span>
            <span className="hbb-row-copy">
              <b>{row.name}</b>
              <small>{row.detail}</small>
            </span>
            <span className="hbb-track">
              <span className="hbb-fill" style={{ "--fill-width": `${row.progress}%`, "--row-index": index } as CSSProperties} />
            </span>
            <em>{row.progress}%</em>
          </div>
        ))
      ) : card.chart ? (
        <Chart key={`${activeTab}-${panelIndex}`} spec={card.chart} tabIndex={activeTab} panelIndex={panelIndex} />
      ) : null}
    </section>
  );
}

type OrbPlacement = { left: number; top: number; path: string };

export function HomeHeroBanner() {
  const [activeTab, setActiveTab] = useState(0);
  const [animationKey, setAnimationKey] = useState(0);
  const [sideLayout, setSideLayout] = useState<{
    width: number;
    height: number;
    placements: (OrbPlacement | null)[];
  }>({ width: 0, height: 0, placements: [null, null] });
  const heroRef = useRef<HTMLElement>(null);
  const featuresRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const tabButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pillRef = useRef<HTMLSpanElement>(null);
  const tab = dashboardTabs[activeTab];

  useLayoutEffect(() => {
    const hero = heroRef.current;
    const features = featuresRef.current;
    if (!hero || !features) return;

    const positionSideElements = () => {
      const cards = features.querySelectorAll<HTMLElement>(".hbb-feature");
      if (!cards.length) return;

      const heroRect = hero.getBoundingClientRect();
      const placements = [cards[0], cards[cards.length - 1]].map((card, index) => {
        const cardRect = card.getBoundingClientRect();
        const leftSide = index === 0;
        const edge = leftSide ? cardRect.left - heroRect.left : cardRect.right - heroRect.left;
        const room = leftSide ? edge : hero.clientWidth - edge;
        if (room < 120) return null;

        const left = leftSide
          ? Math.max(60, edge - Math.min(room / 2, 170))
          : Math.min(hero.clientWidth - 60, edge + Math.min(room / 2, 170));
        const centerY = cardRect.top - heroRect.top + cardRect.height / 2;
        const top = Math.max(70, centerY - 260);
        const direction = leftSide ? 1 : -1;
        const path = `M${left} ${top + 48}V${centerY - 24}Q${left} ${centerY} ${left + 24 * direction} ${centerY}H${edge}`;
        return { left, top, path };
      });

      setSideLayout({
        width: hero.clientWidth,
        height: hero.clientHeight,
        placements,
      });
    };

    positionSideElements();
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(positionSideElements);
      observer.observe(hero);
      observer.observe(features);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", positionSideElements);
    return () => window.removeEventListener("resize", positionSideElements);
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveTab((current) => (current + 1) % dashboardTabs.length);
      setAnimationKey((current) => current + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useLayoutEffect(() => {
    const positionActiveTab = () => {
      const tabButton = tabButtonRefs.current[activeTab];
      const pill = pillRef.current;
      const tabs = tabsRef.current;
      if (!tabButton || !pill || !tabs) return;

      pill.style.width = `${tabButton.offsetWidth}px`;
      pill.style.transform = `translateX(${tabButton.offsetLeft}px)`;
      tabs.scrollTo({
        left: tabButton.offsetLeft - (tabs.clientWidth - tabButton.offsetWidth) / 2,
        behavior: "smooth",
      });
    };

    positionActiveTab();
    window.addEventListener("resize", positionActiveTab);
    return () => window.removeEventListener("resize", positionActiveTab);
  }, [activeTab]);

  const selectTab = (index: number) => {
    setActiveTab(index);
    setAnimationKey((current) => current + 1);
  };

  return (
    <section className="home-hero-banner" aria-label="NGO management system" ref={heroRef}>
      <div className="hbb-orbs" aria-hidden="true">
        <svg
          className="hbb-wires"
          viewBox={`0 0 ${sideLayout.width} ${sideLayout.height}`}
          preserveAspectRatio="none"
        >
          {sideLayout.placements.map((placement, index) =>
            placement ? (
              <g key={index}>
                <path d={placement.path} />
                <circle r="5">
                  <animateMotion dur="2s" repeatCount="indefinite" path={placement.path} />
                </circle>
              </g>
            ) : null,
          )}
        </svg>
        {sideLayout.placements.map((placement, index) =>
          placement ? (
            <div
              className="hbb-orb"
              key={index}
              style={{ left: `${placement.left}px`, top: `${placement.top}px` }}
            >
              <span>
                <svg className="hbb-orb-icon" viewBox="0 0 24 24">
                  {index === 0 ? (
                    <>
                      <circle cx="9" cy="8" r="3" />
                      <path d="M3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6" />
                    </>
                  ) : (
                    <path d="M4 20h16M7 17v-6M12 17V5M17 17v-9" />
                  )}
                </svg>
              </span>
            </div>
          ) : null,
        )}
      </div>
      <div className="hbb-content">
        <div className="hbb-badge hbb-fade">
          <i />
          ALL-IN-ONE NGO MANAGEMENT SYSTEM
        </div>
        <h1 className="hbb-title">
          <span className="hbb-title-line"><span>Manage Your Entire</span></span>
          <span className="hbb-title-line">
            <span><span className="hbb-highlight">NGO Operations</span> in One <span className="hbb-place">Place.<svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M1 8 C30 8 60 6 99 1" /></svg></span></span>
          </span>
        </h1>
        <p className="hbb-subtitle hbb-fade">
          Bring beneficiaries, donors, projects, volunteers, inventory, branches and reporting together in one secure platform.
        </p>
        <div className="hbb-cta hbb-fade">
          <Link className="hbb-button is-solid" href="/book-a-demo">
            Book a Demo
            <svg className="hbb-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 17 17 7M8 7h9v9" />
            </svg>
          </Link>
          <Link className="hbb-button is-ghost" href="/features">Explore Features</Link>
        </div>
        <div className="hbb-features hbb-fade" ref={featuresRef}>
          {featureCards.map((feature, index) => (
            <article
              className="hbb-feature"
              key={feature.title}
              style={{ "--feature-index": index } as CSSProperties}
            >
              <span className="hbb-feature-tile">
                <Icon name={feature.icon} />
              </span>
              <span>
                <b>{feature.title}</b>
                <small>{feature.detail}</small>
              </span>
            </article>
          ))}
        </div>
        <div className="hbb-tabs-wrap hbb-fade">
          <div className="hbb-tabs" role="tablist" aria-label="Dashboard preview" ref={tabsRef}>
            <span className="hbb-tab-pill" ref={pillRef} aria-hidden="true" />
            {dashboardTabs.map((item, index) => (
              <button
                className="hbb-tab"
                key={item.name}
                ref={(element) => { tabButtonRefs.current[index] = element; }}
                id={`hbb-tab-${index}`}
                type="button"
                role="tab"
                aria-selected={activeTab === index}
                aria-controls="hbb-dashboard-view"
                onClick={() => selectTab(index)}
              >
                {item.name}
              </button>
            ))}
          </div>
        </div>
        <div className="hbb-shell hbb-fade">
          <div className="hbb-dashboard">
            <aside className="hbb-sidebar" aria-label="Dashboard navigation">
              <img
                className="hbb-sidebar-logo"
                src="/logo/logo-2.png"
                alt="NGO Hive Management System"
              />
              {navigation.map((item, index) => (
                <div className={`hbb-nav${index === activeTab ? " is-active" : ""}`} key={item.label}>
                  <Icon name={item.icon} />
                  {item.label}
                </div>
              ))}
            </aside>
            <div className="hbb-main">
              <div className="hbb-dashboard-top">
                <div>
                  <h2>{tab.title}</h2>
                  <p>{tab.subtitle}</p>
                </div>
                <div className="hbb-range">
                  <Icon name="calendar" />
                  This Month
                  <svg className="hbb-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </div>
              </div>
              <div className="hbb-view" id="hbb-dashboard-view" role="tabpanel" aria-labelledby={`hbb-tab-${activeTab}`} key={animationKey}>
                <div className="hbb-kpis">
                  {tab.kpis.map((kpi, index) => (
                    <article className="hbb-kpi" key={kpi.label} style={{ "--kpi-index": index } as CSSProperties}>
                      <span className="hbb-kpi-tile"><Icon name={kpi.icon} /></span>
                      <span>
                        <small>{kpi.label}</small>
                        <b>{kpi.value}</b>
                        <em className={kpi.change.startsWith("↓") ? "is-down" : ""}>{kpi.change}</em>
                      </span>
                    </article>
                  ))}
                </div>
                <div className="hbb-cards">
                  {tab.cards.map((card, index) => (
                    <DashboardCard key={`${activeTab}-${card.title}`} card={card} activeTab={activeTab} panelIndex={index} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
