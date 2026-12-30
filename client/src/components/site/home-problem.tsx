import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./home-problem.css";

const STAGE_WIDTH = 1672;
const STAGE_CONTENT_BOTTOM = 875;
const STAGE_BOTTOM_SPACING = 80;

type ComparisonSymbol = "tb" | "wa" | "dc" | "ly" | "dl" | "bs" | "nd" | "sh";
type ComparisonItem = { label: string; symbol: ComparisonSymbol };

const problems = [
  "Scattered beneficiary records",
  "Manual paperwork",
  "Delayed reporting",
  "Disconnected departments",
  "Donor reporting done manually",
  "No branch-level visibility",
  "Stock tracking problems",
  "Volunteer coordination challenges",
];

const beforeItems: ComparisonItem[] = [
  { label: "Spreadsheets", symbol: "tb" },
  { label: "WhatsApp", symbol: "wa" },
  { label: "Paper Registers", symbol: "dc" },
  { label: "Disconnected Data", symbol: "ly" },
  { label: "Manual Reports", symbol: "dl" },
];

const afterItems: ComparisonItem[] = [
  { label: "Centralized Platform", symbol: "ly" },
  { label: "Real-Time Data", symbol: "bs" },
  { label: "Connected Departments", symbol: "nd" },
  { label: "Automated Reports", symbol: "tb" },
  { label: "Role-Based Access", symbol: "sh" },
];

const navigation = [
  "Dashboard",
  "Projects",
  "Beneficiaries",
  "Donations",
  "Volunteers",
  "Inventory",
  "Reports",
];

const baseChart = [12, 10, 18, 28, 12, 12, 20, 34, 22, 18, 26, 38, 22, 30, 26, 46];
const programs = [
  { name: "Nutrition Programme", details: "Pune - Health", progress: 72 },
  { name: "Education Support", details: "Nashik - Learning", progress: 58 },
  { name: "Rural Health Camps", details: "Thane - Health", progress: 85 },
];

function ComparisonPanel({
  title,
  items,
  tone,
  activeRow,
  firstRowDelay,
}: {
  title: string;
  items: ComparisonItem[];
  tone: "before" | "after";
  activeRow: number;
  firstRowDelay: number;
}) {
  return (
    <div className={`hp-panel hp-panel--${tone}`}>
      <h3>{title}</h3>
      {items.map(({ label, symbol }, index) => (
        <div
          className={`hp-row${activeRow === index ? " hp-row--highlight" : ""}`}
          key={label}
          style={{ animationDelay: `${firstRowDelay + index * 0.15}s` }}
        >
          <svg aria-hidden="true">
            <use href={`#hp-${symbol}`} />
          </svg>
          {label}
        </div>
      ))}
    </div>
  );
}

export function HomeProblem() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [stageFit, setStageFit] = useState({ scale: 0, left: 0 });
  const [entered, setEntered] = useState(false);
  const [activeCard, setActiveCard] = useState(-1);
  const [activeRow, setActiveRow] = useState(-1);
  const [activeNavigation, setActiveNavigation] = useState(0);
  const [numbers, setNumbers] = useState({ donations: "0.0", beneficiaries: "0", projects: "0" });
  const [chartHeights, setChartHeights] = useState(() => Array(baseChart.length).fill(4));
  const [programIndex, setProgramIndex] = useState(0);
  const [programVisible, setProgramVisible] = useState(true);
  const [progressWidth, setProgressWidth] = useState(0);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const fit = () => {
      const nextScale = wrap.clientWidth / STAGE_WIDTH;
      const nextLeft = (wrap.clientWidth - STAGE_WIDTH * nextScale) / 2;
      setStageFit((current) =>
        Math.abs(current.scale - nextScale) < 0.0001 &&
        Math.abs(current.left - nextLeft) < 0.01
          ? current
          : { scale: nextScale, left: nextLeft },
      );
    };

    fit();
    window.addEventListener("resize", fit);
    if (typeof ResizeObserver === "undefined") {
      return () => window.removeEventListener("resize", fit);
    }

    const observer = new ResizeObserver(fit);
    observer.observe(wrap);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  useEffect(() => {
    const timeouts = new Set<number>();
    const intervals = new Set<number>();
    const frames = new Set<number>();
    let tick = 0;
    let programPosition = 0;

    const later = (callback: () => void, delay: number) => {
      const id = window.setTimeout(() => {
        timeouts.delete(id);
        callback();
      }, delay);
      timeouts.add(id);
    };

    const count = (
      target: number,
      decimals: number,
      duration: number,
      update: (value: string) => void,
    ) => {
      const start = performance.now();
      let frameId = 0;
      const frame = (now: number) => {
        if (frameId) frames.delete(frameId);
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = target * eased;
        update(
          decimals
            ? value.toFixed(decimals)
            : Math.round(value).toLocaleString("en-IN"),
        );
        if (progress < 1) {
          frameId = window.requestAnimationFrame(frame);
          frames.add(frameId);
        }
      };
      frameId = window.requestAnimationFrame(frame);
      frames.add(frameId);
    };

    const animateBars = (randomize: boolean) => {
      baseChart.forEach((base, index) => {
        const height = Math.max(
          6,
          Math.min(48, base + (randomize ? Math.random() * 14 - 5 : 0)),
        );
        later(
          () =>
            setChartHeights((current) =>
              current.map((value, i) => (i === index ? height : value)),
            ),
          index * 60,
        );
      });
    };

    const animateProgram = () => {
      const nextIndex = programPosition % programs.length;
      const nextProgram = programs[nextIndex];
      programPosition += 1;
      setProgramVisible(false);
      later(() => {
        setProgramIndex(nextIndex);
        setProgressWidth(0);
        setProgramVisible(true);
        later(() => setProgressWidth(nextProgram.progress), 80);
      }, 400);
    };

    const runDashboard = () => {
      count(18.4, 1, 1800, (donations) => setNumbers((current) => ({ ...current, donations })));
      count(12480, 0, 1800, (beneficiaries) =>
        setNumbers((current) => ({ ...current, beneficiaries })),
      );
      count(36, 0, 1400, (projectsCount) =>
        setNumbers((current) => ({ ...current, projects: projectsCount })),
      );
      animateBars(false);
      animateProgram();
    };

    runDashboard();
    later(() => setEntered(true), 100);

    const dashboardInterval = window.setInterval(() => {
      tick += 1;
      animateBars(true);
      if (tick % 3 === 0) animateProgram();
      setActiveNavigation(tick % navigation.length);
      if (tick % 6 === 0) runDashboard();
    }, 2800);
    intervals.add(dashboardInterval);

    later(() => {
      let highlight = 0;
      const highlightInterval = window.setInterval(() => {
        setActiveCard(highlight % problems.length);
        setActiveRow(highlight % beforeItems.length);
        highlight += 1;
      }, 1400);
      intervals.add(highlightInterval);
    }, 3200);

    return () => {
      timeouts.forEach((id) => window.clearTimeout(id));
      intervals.forEach((id) => window.clearInterval(id));
      frames.forEach((id) => window.cancelAnimationFrame(id));
    };
  }, []);

  return (
    <section className="home-problem" aria-labelledby="home-problem-title">
      <div
        className="hp-wrap"
        ref={wrapRef}
        style={{
          height: `${(STAGE_CONTENT_BOTTOM + STAGE_BOTTOM_SPACING) * stageFit.scale}px`,
        }}
      >
        <div
          className={`hp-stage${entered ? " hp-stage--entered" : ""}`}
          style={{
            left: `${stageFit.left}px`,
            transform: `scale(${stageFit.scale})`,
          }}
        >
          <svg className="hp-icon-defs" width="0" height="0" aria-hidden="true">
            <defs>
              <symbol id="hp-tb" viewBox="0 0 32 32">
                <rect x="3" y="5" width="26" height="22" rx="2" />
                <path d="M3 12h26M3 19h26M12 5v22M21 5v22" />
              </symbol>
              <symbol id="hp-wa" viewBox="0 0 32 32">
                <path d="M16 3.5a12.5 12.5 0 0 0-10.7 19L3.5 28.5l6.2-1.7A12.5 12.5 0 1 0 16 3.5z" />
                <path d="M11.5 10c.5 5 4.5 9 9.5 9.5l1.5-2.5-3-1.5-1.3 1c-1.5-.6-2.8-1.9-3.4-3.4l1-1.3-1.5-3z" />
              </symbol>
              <symbol id="hp-dc" viewBox="0 0 32 32">
                <path d="M8 3h11l6 6v20H8z" />
                <path d="M19 3v6h6M12 16h9M12 21h9" />
              </symbol>
              <symbol id="hp-ly" viewBox="0 0 32 32">
                <path d="M16 4l13 7-13 7-13-7z" />
                <path d="M3 17l13 7 13-7M3 23l13 7 13-7" />
              </symbol>
              <symbol id="hp-dl" viewBox="0 0 32 32">
                <path d="M7 3h13l6 6v20H7z" />
                <path d="M20 3v6h6M11 15h10M11 20h10M11 25h10" />
              </symbol>
              <symbol id="hp-bs" viewBox="0 0 32 32">
                <path d="M5 28V18M13 28V8M21 28V14M29 28V3" strokeWidth="3" />
                <path d="M3 28h27" />
              </symbol>
              <symbol id="hp-nd" viewBox="0 0 32 32">
                <circle cx="16" cy="16" r="3" />
                <circle cx="5" cy="7" r="2.5" />
                <circle cx="27" cy="7" r="2.5" />
                <circle cx="5" cy="25" r="2.5" />
                <circle cx="27" cy="25" r="2.5" />
                <path d="M7 9l7 5M25 9l-7 5M7 23l7-5M25 23l-7-5" />
              </symbol>
              <symbol id="hp-sh" viewBox="0 0 32 32">
                <path d="M16 3l11 4v8c0 7-5 12-11 14C10 27 5 22 5 15V7z" />
                <path d="M11 16l4 4 7-8" />
              </symbol>
            </defs>
          </svg>
          <div className="hp-eyebrow">
            <i />
            The Problem
          </div>
          <h2 className="hp-title" id="home-problem-title">
            NGO Operations
            <br />
            Shouldn’t Be Spread
            <br />
            Across <span>Spreadsheets</span>
          </h2>
          <p className="hp-lead">
            Most NGOs don’t lack data, they lack one place to keep it, causing staff hours and donor
            confidence to be lost.
          </p>

          <div className="hp-cards">
            {problems.map((problem, index) => (
              <article
                className={`hp-card${activeCard === index ? " hp-card--hot" : ""}`}
                key={problem}
                style={{
                  left: `${index % 2 === 0 ? 53 : 372}px`,
                  top: `${491 + Math.floor(index / 2) * 97}px`,
                  transitionDelay: `${index * 80}ms`,
                }}
              >
                <b>{String(index + 1).padStart(2, "0")}</b>
                <span>{problem}</span>
              </article>
            ))}
          </div>

          <div className="hp-laptop">
            <img
              className="hp-laptop-frame"
              src="/home/problem-laptop-2.png"
              alt=""
              aria-hidden="true"
            />
            <div className="hp-screen" aria-hidden="true">
              <aside className="hp-sidebar">
                <div className="hp-logo">
                  NGO<em>Hive</em>
                </div>
                {navigation.map((item, index) => (
                  <div
                    className={`hp-nav${activeNavigation === index ? " hp-nav--active" : ""}`}
                    key={item}
                  >
                    <i />
                    {item}
                  </div>
                ))}
              </aside>
              <div className="hp-main">
                <div className="hp-heading">
                  Organisation Overview
                  <small>This Month ⌄</small>
                </div>
                <div className="hp-stats">
                  <div className="hp-stat">
                    <p>
                      <i />
                      Donations (MTD)
                    </p>
                    <strong>
                      ₹<span>{numbers.donations}</span>L
                    </strong>
                    <span>↑ +12.4%</span>
                  </div>
                  <div className="hp-stat">
                    <p>
                      <i />
                      Beneficiaries
                    </p>
                    <strong>{numbers.beneficiaries}</strong>
                    <span>↑ +318</span>
                  </div>
                  <div className="hp-stat">
                    <p>
                      <i />
                      Active Projects
                    </p>
                    <strong>{numbers.projects}</strong>
                    <span>↑ +4</span>
                  </div>
                </div>
                <div className="hp-chart">
                  {chartHeights.map((height, index) => (
                    <i key={index} style={{ height: `${height}px` }} />
                  ))}
                </div>
                <div className="hp-progress-heading">
                  Programme Progress <small>View All →</small>
                </div>
                <div className="hp-program" style={{ opacity: programVisible ? 1 : 0 }}>
                  <span className="hp-program-icon" />
                  <div>
                    <b>{programs[programIndex].name}</b>
                    <small>{programs[programIndex].details}</small>
                  </div>
                  <span className="hp-program-bar">
                    <i style={{ width: `${progressWidth}%` }} />
                  </span>
                  <em>{programs[programIndex].progress}%</em>
                </div>
              </div>
            </div>
          </div>

          <h3 className="hp-tag">
            One Connected Platform.{" "}
            <span>
              One Source of Truth.
              <svg viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
                <path d="M2 8C60 3 200 2 298 4" />
              </svg>
            </span>
          </h3>

          <ComparisonPanel
            title="BEFORE"
            items={beforeItems}
            tone="before"
            activeRow={activeRow}
            firstRowDelay={1.8}
          />
          <span className="hp-arrow" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M4 12h16M13 5l7 7-7 7" />
            </svg>
          </span>
          <ComparisonPanel
            title="AFTER"
            items={afterItems}
            tone="after"
            activeRow={activeRow}
            firstRowDelay={2.1}
          />
        </div>
      </div>
    </section>
  );
}
