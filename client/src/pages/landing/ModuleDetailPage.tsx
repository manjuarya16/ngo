import { ArrowLeft, ArrowRight, Check, Layers3 } from "lucide-react";
import { Navigate, useParams } from "react-router-dom";
import { Link } from "../../components/site/next-compat";
import { Reveal } from "../../components/site/reveal";
import { modules } from "../../lib/site-data";
import { getModuleSlug } from "./module-utils";
import "./module-detail.css";

function ModuleWorkspacePreview({
  module,
}: {
  module: (typeof modules)[number];
}) {
  return (
    <div className="module-detail-workspace" aria-label={`${module.title} workspace preview`}>
      <div className="module-detail-workspace-chrome">
        <span><i /><i /><i /></span>
        <b>NGOHive / {module.title}</b>
        <span className="module-detail-workspace-status">Module preview</span>
      </div>
      <div className="module-detail-workspace-body">
        <aside className="module-detail-workspace-sidebar">
          <strong>NGO<span>Hive</span></strong>
          <span>Overview</span>
          <span className="is-active">{module.title}</span>
          <span>Projects</span>
          <span>People</span>
          <span>Reports</span>
        </aside>
        <div className="module-detail-workspace-main">
          <div className="module-detail-workspace-heading">
            <div><small>MODULE OVERVIEW</small><b>{module.title}</b></div>
            <span>{module.items.length} capabilities</span>
          </div>
          <div className="module-detail-workspace-columns">
            {module.benefits.map((benefit, index) => (
              <section className="module-detail-workspace-column" key={benefit.title}>
                <header>
                  <b>{benefit.title}</b>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                </header>
                <article>
                  <Check aria-hidden="true" />
                  <span>{module.items[index * 2] ?? benefit.title}</span>
                  <small>{benefit.description}</small>
                </article>
                {module.items[index * 2 + 1] ? (
                  <article className="module-detail-workspace-mini-card">
                    <Check aria-hidden="true" />
                    <span>{module.items[index * 2 + 1]}</span>
                  </article>
                ) : null}
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ModuleDetailPage() {
  const { moduleSlug } = useParams<{ moduleSlug: string }>();
  const moduleIndex = modules.findIndex((entry) => getModuleSlug(entry.title) === moduleSlug);
  const module = modules[moduleIndex];

  if (!module) return <Navigate to="/modules" replace />;

  const Icon = module.icon;
  const relatedModules = modules.filter((entry) => entry.title !== module.title);
  const relatedStart = moduleIndex % relatedModules.length;
  const visibleRelated = Array.from(
    { length: 3 },
    (_, offset) => relatedModules[(relatedStart + offset) % relatedModules.length],
  );

  return (
    <main className="module-detail-page">
      <div className="module-detail-container">
        <section className="module-detail-hero">
          <Reveal className="module-detail-copy">
            <div className="module-detail-pill">
              <span><Icon aria-hidden="true" /></span>
              Modules
            </div>
            <h1>
              {module.title}
              <span>Module</span>
            </h1>
            <p className="module-detail-description">{module.summary}</p>
            {/* <div className="module-detail-highlights">
              {module.benefits.slice(0, 2).map((benefit) => (
                <div key={benefit.title}>
                  <span><Layers3 aria-hidden="true" /></span>
                  <div>
                    <b>{benefit.title}</b>
                    <small>{benefit.description}</small>
                  </div>
                </div>
              ))}
            </div> */}
            <div className="module-detail-actions">
              <Link href="/book-a-demo" className="module-detail-primary">
                Talk to Sales <ArrowRight aria-hidden="true" />
              </Link>
              <Link href="/pricing" className="module-detail-secondary">
                View Pricing
              </Link>
            </div>
          </Reveal>

          <Reveal className="module-detail-visual" delay={100}>
            <div className="module-detail-visual-blob" aria-hidden="true" />
            <ModuleWorkspacePreview module={module} />
          </Reveal>
        </section>

        <section className="module-detail-about" aria-labelledby="module-about-title">
          <div className="module-detail-about-board">
            <div className="module-detail-about-board-heading">
              <div><small>ABOUT THE MODULE</small><b>{module.title}</b></div>
              <span>{module.items.length} features</span>
            </div>
            <div className="module-detail-about-list">
              {module.items.slice(0, 5).map((item, index) => (
                <div key={item}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <b>{item}</b>
                  <Check aria-hidden="true" />
                </div>
              ))}
            </div>
            <div className="module-detail-about-footer">
              <Layers3 aria-hidden="true" />
              Shared across your organisation
            </div>
          </div>
          <Reveal className="module-detail-about-copy">
            <div className="module-detail-eyebrow"><i /> About the module</div>
            <h2 id="module-about-title">Bring structure to your everyday work.</h2>
            <p>{module.description}</p>
            <div className="module-detail-about-goals">
              {module.benefits.map((benefit) => (
                <div key={benefit.title}>
                  <span><Check aria-hidden="true" /></span>
                  <b>{benefit.title}</b>
                </div>
              ))}
            </div>
          </Reveal>
        </section>

        <section className="module-detail-benefits" aria-labelledby="module-benefits-title">
          <Reveal className="module-detail-section-heading">
            <div className="module-detail-eyebrow"><i /> How it helps</div>
            <h2 id="module-benefits-title">Make everyday work clearer.</h2>
            <p>
              Keep {module.title.toLowerCase()} organised and connected to the people and
              programmes your team supports.
            </p>
          </Reveal>
          <div className="module-detail-benefit-grid">
            {module.benefits.map((benefit, index) => (
              <Reveal className="module-detail-benefit-reveal" key={benefit.title} delay={index * 80}>
                <article className="module-detail-benefit">
                  <span className="module-detail-benefit-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3>{benefit.title}</h3>
                  <p>{benefit.description}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="module-detail-capabilities" aria-labelledby="module-capabilities-title">
          <Reveal className="module-detail-section-heading">
            <div className="module-detail-eyebrow"><i /> What’s included</div>
            <h2 id="module-capabilities-title">A closer look at the capabilities.</h2>
            <p>
              These tools work together to support the day-to-day tasks involved in{" "}
              {module.title.toLowerCase()}.
            </p>
          </Reveal>
          <div className="module-detail-capability-grid">
            {module.items.map((item, index) => (
              <Reveal className="module-detail-capability-reveal" key={item} delay={index * 55}>
                <article className="module-detail-capability">
                  <span><Check aria-hidden="true" /></span>
                  <b>{item}</b>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="module-detail-related" aria-labelledby="related-modules-title">
          <div className="module-detail-related-heading">
            <div>
              <div className="module-detail-eyebrow"><i /> Work better together</div>
              <h2 id="related-modules-title">Explore connected modules</h2>
            </div>
            <Link href="/modules" className="module-detail-view-all">
              View all modules <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <div className="module-detail-related-grid">
            {visibleRelated.map((related) => {
              const RelatedIcon = related.icon;
              return (
                <Link
                  className="module-detail-related-card"
                  href={`/modules/${getModuleSlug(related.title)}`}
                  key={related.title}
                >
                  <span><RelatedIcon aria-hidden="true" /></span>
                  <div><b>{related.title}</b><p>{related.description}</p></div>
                  <ArrowRight aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
