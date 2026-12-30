import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Reveal } from "./reveal";
import { viewIcons, views, type ViewKey } from "./dashboard-mock";
import { cn } from "../../lib/utils";

function ProductTourDashboardPreview({ view }: { view: ViewKey }) {
  const data = views.find((item) => item.key === view) ?? views[0]!;
  const Icon = viewIcons[data.key];
  const chartPoints = data.bars
    .map((height, index) => {
      const x = data.bars.length > 1 ? (index / (data.bars.length - 1)) * 240 : 120;
      return `${x},${100 - height}`;
    })
    .join(" ");

  return (
    <div className="tour-dashboard-frame">
      <div className="tour-dashboard">
        <aside className="tour-dashboard-sidebar" aria-label="Product dashboard navigation">
          <div className="tour-dashboard-brand">
            NGO<span>Hive</span>
          </div>
          <nav>
            {views.map((item) => {
              const ItemIcon = viewIcons[item.key];

              return (
                <span
                  key={item.key}
                  className={cn("tour-dashboard-nav", item.key === data.key && "is-active")}
                >
                  <ItemIcon aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
              );
            })}
          </nav>
        </aside>

        <div className="tour-dashboard-main">
          <div className="tour-dashboard-heading">
            <div className="tour-dashboard-heading-icon">
              <Icon aria-hidden="true" />
            </div>
            <div className="tour-dashboard-heading-copy">
              <h3>{data.title}</h3>
              <p>{data.caption}</p>
            </div>
            <span className="tour-dashboard-period">
              This month
              <ChevronDown aria-hidden="true" />
            </span>
          </div>

          <div className="tour-dashboard-metrics">
            {data.metrics.map((metric, index) => (
              <div className={`tour-dashboard-metric metric-${index + 1}`} key={metric.label}>
                <span>{metric.label}</span>
                <strong>{metric.value}</strong>
                <small>{metric.delta}</small>
              </div>
            ))}
          </div>

          <div className="tour-dashboard-charts">
            <section className="tour-dashboard-chart-card">
              <h4>Activity trend</h4>
              <div className="tour-dashboard-line-chart" aria-hidden="true">
                <svg viewBox="0 0 240 110" preserveAspectRatio="none">
                  <polyline points={chartPoints} />
                </svg>
                {["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((month) => (
                  <span key={month}>{month}</span>
                ))}
              </div>
            </section>
            <section className="tour-dashboard-chart-card">
              <h4>Progress by period</h4>
              <div className="tour-dashboard-bar-chart" aria-hidden="true">
                {data.bars.map((height, index) => (
                  <span key={index} style={{ height: `${height}%` }} />
                ))}
              </div>
            </section>
          </div>

          <section className="tour-dashboard-records">
            <h4>Recent activity</h4>
            <ul>
              {data.rows.map((row) => (
                <li key={row.name}>
                  <div>
                    <strong>{row.name}</strong>
                    <span>{row.meta}</span>
                  </div>
                  <div>
                    <strong>{row.value}</strong>
                    <span>{row.status}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

export function ProductTour() {
  const [tab, setTab] = useState<ViewKey>("dashboard");

  return (
    <>
      <Reveal className="product-tour-tabs-reveal mt-8">
        <div
          role="tablist"
          aria-label="Product views"
          className="product-tour-tabs"
        >
          {views.map((v) => {
            const Icon = viewIcons[v.key];
            const active = tab === v.key;

            return (
              <button
                key={v.key}
                id={`product-tour-tab-${v.key}`}
                role="tab"
                type="button"
                aria-controls="product-tour-panel"
                aria-selected={active}
                onClick={() => setTab(v.key)}
                className={cn("product-tour-tab", active && "is-active")}
              >
                <Icon className="product-tour-tab-icon" aria-hidden="true" />
                <span>{v.label}</span>
              </button>
            );
          })}
        </div>
      </Reveal>
      <Reveal className="mt-8" key={tab}>
        <div
          id="product-tour-panel"
          role="tabpanel"
          aria-labelledby={`product-tour-tab-${tab}`}
          className="mx-auto max-w-6xl"
        >
          <ProductTourDashboardPreview view={tab} />
        </div>
      </Reveal>
    </>
  );
}
