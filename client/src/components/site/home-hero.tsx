import type { CSSProperties } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  ChartNoAxesColumnIncreasing,
  ChevronDown,
  Coins,
  Download,
  FileText,
  HeartHandshake,
  Layers3,
  LayoutDashboard,
  MapPin,
  Package,
  ShieldCheck,
  UserRound,
  UsersRound,
} from "lucide-react";
import { Link } from "./next-compat";

const heroStats = [
  {
    icon: Coins,
    label: "Donations (MTD)",
    value: "₹18.4L",
    change: "+12.4%",
    tone: "gold",
  },
  {
    icon: UsersRound,
    label: "Beneficiaries",
    value: "12,480",
    change: "+318",
    tone: "accent",
  },
  {
    icon: Layers3,
    label: "Active Projects",
    value: "36",
    change: "+4",
    tone: "gold",
  },
  {
    icon: UsersRound,
    label: "Volunteers",
    value: "842",
    change: "+28",
    tone: "gold",
  },
];

const projectProgress = [
  {
    icon: Package,
    name: "Nutrition Programme",
    detail: "Pune · Health",
    progress: 72,
  },
  {
    icon: LayoutDashboard,
    name: "School Kits Drive",
    detail: "Nashik · Education",
    progress: 64,
  },
  {
    icon: FileText,
    name: "Skill Training",
    detail: "Nagpur · Livelihood",
    progress: 41,
  },
];

const dashboardNav = [
  { icon: LayoutDashboard, label: "Dashboard" },
  { icon: FileText, label: "Projects" },
  { icon: ShieldCheck, label: "Donations" },
  { icon: HeartHandshake, label: "Beneficiaries" },
  { icon: UserRound, label: "Volunteers" },
  { icon: Package, label: "Inventory" },
  { icon: ChartNoAxesColumnIncreasing, label: "Reports" },
];

export function HomeHero() {
  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      <span
        className="home-hero-square home-hero-square-one"
        aria-hidden="true"
      />
      <span
        className="home-hero-square home-hero-square-two"
        aria-hidden="true"
      />
      <span
        className="home-hero-square home-hero-square-three"
        aria-hidden="true"
      />
      <span
        className="home-hero-square home-hero-square-four"
        aria-hidden="true"
      />
      <span
        className="home-hero-square home-hero-square-five"
        aria-hidden="true"
      />
      <span className="home-hero-glow" aria-hidden="true" />

      <aside className="home-hero-side home-hero-side-left" aria-hidden="true">
        <article
          className="home-hero-side-card"
          style={{ "--card-index": 0 } as CSSProperties}
        >
          <div className="home-hero-side-motion">
            <div className="home-hero-side-header">
              <span className="home-hero-side-icon">
                <Coins />
              </span>
              <div>
                <strong>New donation</strong>
                <small>Sunrise Foundation · just now</small>
              </div>
              <span className="home-hero-side-live" />
            </div>
            <strong className="home-hero-side-big">₹25,000</strong>
            <small>Receipt generated automatically</small>
          </div>
        </article>
        <article
          className="home-hero-side-card"
          style={{ "--card-index": 1 } as CSSProperties}
        >
          <div className="home-hero-side-motion">
            <div className="home-hero-funds">
              <svg viewBox="0 0 44 44" aria-hidden="true">
                <circle
                  className="home-hero-ring-track"
                  cx="22"
                  cy="22"
                  r="18"
                  pathLength="100"
                />
                <circle
                  className="home-hero-ring-value"
                  cx="22"
                  cy="22"
                  r="18"
                  pathLength="100"
                />
              </svg>
              <div>
                <strong>Funds utilised</strong>
                <span className="home-hero-side-big">82%</span>
                <small>Across 36 projects</small>
              </div>
            </div>
          </div>
        </article>
        <article
          className="home-hero-side-card"
          style={{ "--card-index": 2 } as CSSProperties}
        >
          <div className="home-hero-side-motion">
            <div className="home-hero-side-header">
              <span className="home-hero-side-icon home-hero-side-icon-soft">
                <UsersRound />
              </span>
              <div>
                <strong>Volunteers on duty</strong>
                <small>48 checked in today</small>
              </div>
            </div>
            <div className="home-hero-volunteers">
              <span className="home-hero-avatar">AS</span>
              <span className="home-hero-avatar">RK</span>
              <span className="home-hero-avatar">PN</span>
              <strong>+45</strong>
              <span className="home-hero-equalizer" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((bar) => (
                  <i
                    key={bar}
                    style={{ "--bar-index": bar } as CSSProperties}
                  />
                ))}
              </span>
            </div>
          </div>
        </article>
      </aside>

      <aside className="home-hero-side home-hero-side-right" aria-hidden="true">
        <article
          className="home-hero-side-card"
          style={{ "--card-index": 0 } as CSSProperties}
        >
          <div className="home-hero-side-motion">
            <div className="home-hero-side-header">
              <span className="home-hero-side-icon">
                <FileText />
              </span>
              <div>
                <strong>Impact report</strong>
                <small>FY 2025-26 · Donor-ready</small>
              </div>
            </div>
            <div className="home-hero-report-progress">
              <i />
            </div>
            <div className="home-hero-report-ready">
              <span>
                <Check /> Report ready
              </span>
              <span className="home-hero-report-export">
                <Download /> Export PDF
              </span>
            </div>
          </div>
        </article>
        <article
          className="home-hero-side-card"
          style={{ "--card-index": 1 } as CSSProperties}
        >
          <div className="home-hero-side-motion">
            <div className="home-hero-side-header">
              <span className="home-hero-side-icon home-hero-side-icon-soft">
                <Layers3 />
              </span>
              <div>
                <strong>Branch reach</strong>
                <small>4 branches live</small>
              </div>
              <span className="home-hero-side-live" />
            </div>
            <div className="home-hero-branch-map">
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M30 22 22 62 36 84M30 22 78 30" />
              </svg>
              {[
                { name: "Nashik", x: 30, y: 22 },
                { name: "Pune", x: 22, y: 62 },
                { name: "Satara", x: 36, y: 84 },
                { name: "Nagpur", x: 78, y: 30, left: true },
              ].map(({ name, x, y, left }) => (
                <span
                  className={`home-hero-map-pin${left ? " is-left" : ""}`}
                  key={name}
                  style={
                    { "--pin-x": `${x}%`, "--pin-y": `${y}%` } as CSSProperties
                  }
                >
                  <MapPin />
                  <small>{name}</small>
                </span>
              ))}
            </div>
          </div>
        </article>
        <article
          className="home-hero-side-card"
          style={{ "--card-index": 2 } as CSSProperties}
        >
          <div className="home-hero-side-motion">
            <div className="home-hero-side-header">
              <span className="home-hero-side-icon home-hero-side-icon-warm">
                <Package />
              </span>
              <div>
                <strong>Stock alert</strong>
                <small>School kits · 120 of 500 left</small>
              </div>
              <span className="home-hero-stock-label">LOW</span>
            </div>
            <div className="home-hero-stock-progress">
              <i />
            </div>
            <small>Reorder suggested for Nashik branch</small>
          </div>
        </article>
      </aside>

      <div className="home-hero-copy">
        <span className="home-hero-badge">
          <Layers3 aria-hidden="true" />
          ALL-IN-ONE PLATFORM
        </span>
        <h1 id="home-hero-title">
          <span className="home-hero-line">
            <span>Manage Your Entire</span>
          </span>
          <span className="home-hero-line">
            <span>NGO Operations</span>
          </span>
          <span className="home-hero-line">
            <span className="home-hero-highlight">in One Place.</span>
          </span>
        </h1>
        <p className="home-hero-description">
          Bring beneficiaries, donors, projects, volunteers, inventory, branches
          and reporting together in one secure platform.
        </p>
        {/* <form className="home-hero-form" action="/book-a-demo" method="get">
          <input
            type="email"
            name="email"
            placeholder="Enter your work email"
            aria-label="Work email"
            autoComplete="email"
            required
          />
          <button type="submit" className="home-hero-button">
            Book a Demo <ArrowUpRight aria-hidden="true" />
          </button>
        </form> */}
        <div className="home-hero-trust">
          <span>Trusted by growing NGOs across India</span>
          <span className="home-hero-trust-divider" aria-hidden="true" />
          <span className="home-hero-avatars" aria-hidden="true">
            <span>NG</span>
            <span>SH</span>
            <span>IM</span>
          </span>
          <span className="home-hero-trust-pill">2,000+ NGOs</span>
        </div>
      </div>

      <div className="home-hero-stage">
        <div
          className="home-hero-float home-hero-float-projects"
          aria-hidden="true"
        >
          <div className="home-hero-float-heading">
            <span className="home-hero-icon home-hero-icon-gold">
              <Layers3 />
            </span>
            Active Projects
          </div>
          <strong>36</strong>
          <span className="home-hero-growth">↑ +4 new</span>
        </div>
        <div
          className="home-hero-float home-hero-float-beneficiaries"
          aria-hidden="true"
        >
          <span className="home-hero-live" />
          <div className="home-hero-float-heading">
            <span className="home-hero-icon home-hero-icon-accent">
              <UsersRound />
            </span>
            Total Beneficiaries
          </div>
          <div className="home-hero-beneficiary-row">
            <div>
              <strong>12,480</strong>
              <span className="home-hero-growth">
                ↑ +26% <small>vs last month</small>
              </span>
            </div>
            <svg viewBox="0 0 105 46" role="presentation" aria-hidden="true">
              <path d="M2 40 18 26 28 33 44 14 56 24 70 12 84 20 103 2" />
            </svg>
          </div>
        </div>

        <div className="home-hero-dashboard">
          <div className="home-hero-app">
            <aside
              className="home-hero-sidebar"
              aria-label="Dashboard preview navigation"
            >
              <div className="home-hero-wordmark">
                NG<span>●</span>
                <em>Hive</em>
              </div>
              {dashboardNav.map(({ icon: Icon, label }, index) => (
                <span className={index === 0 ? "is-active" : ""} key={label}>
                  <Icon aria-hidden="true" />
                  {label}
                </span>
              ))}
            </aside>
            <div className="home-hero-dashboard-main">
              <div className="home-hero-dashboard-header">
                <div>
                  <h2>Good Morning!</h2>
                  <p>Here’s what’s happening with your NGO today.</p>
                </div>
                <span className="home-hero-date">
                  <CalendarDays aria-hidden="true" /> This Month{" "}
                  <ChevronDown aria-hidden="true" />
                </span>
              </div>
              <div className="home-hero-stats">
                {heroStats.map(
                  ({ icon: Icon, label, value, change, tone }, index) => (
                    <article
                      className="home-hero-stat"
                      style={{ "--item": index } as CSSProperties}
                      key={label}
                    >
                      <span className={`home-hero-icon home-hero-icon-${tone}`}>
                        <Icon aria-hidden="true" />
                      </span>
                      <span className="home-hero-stat-copy">
                        <small>{label}</small>
                        <strong>{value}</strong>
                        <em>↑ {change}</em>
                      </span>
                    </article>
                  ),
                )}
              </div>
              <div className="home-hero-dashboard-columns">
                <section className="home-hero-panel">
                  <h3>Project Progress</h3>
                  {projectProgress.map(
                    ({ icon: Icon, name, detail, progress }, index) => (
                      <div className="home-hero-project" key={name}>
                        <span
                          className={`home-hero-icon ${index === 2 ? "home-hero-icon-secondary" : "home-hero-icon-accent"}`}
                        >
                          <Icon aria-hidden="true" />
                        </span>
                        <span className="home-hero-project-info">
                          <strong>{name}</strong>
                          <small>{detail}</small>
                        </span>
                        <span className="home-hero-progress">
                          <i
                            style={
                              {
                                "--progress": `${progress}%`,
                                "--item": index,
                              } as CSSProperties
                            }
                          />
                        </span>
                        <b>{progress}%</b>
                      </div>
                    ),
                  )}
                </section>
                <section className="home-hero-panel home-hero-chart">
                  <h3>Donations Trend</h3>
                  <svg
                    viewBox="0 0 300 130"
                    role="img"
                    aria-label="Donations trend rising from January to June"
                  >
                    <defs>
                      <linearGradient
                        id="home-hero-area"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0"
                          stopColor="var(--brand)"
                          stopOpacity=".4"
                        />
                        <stop
                          offset="1"
                          stopColor="var(--brand)"
                          stopOpacity="0"
                        />
                      </linearGradient>
                    </defs>
                    <path
                      className="home-hero-gridline"
                      d="M0 20H300M0 60H300M0 100H300"
                    />
                    <path
                      className="home-hero-area"
                      d="M4 115C22 113 32 100 52 98S82 82 102 76s28-10 46-16 44-8 66-22 46-30 76-30V120H4z"
                    />
                    <path
                      className="home-hero-chart-line"
                      d="M4 115C22 113 32 100 52 98S82 82 102 76s28-10 46-16 44-8 66-22 46-30 76-30"
                    />
                    <circle
                      className="home-hero-chart-pulse"
                      cx="290"
                      cy="8"
                      r="4"
                    />
                    <circle
                      className="home-hero-chart-dot"
                      cx="290"
                      cy="8"
                      r="5"
                    />
                  </svg>
                  <div className="home-hero-months">
                    {["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((month) => (
                      <span key={month}>{month}</span>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
