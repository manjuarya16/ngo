import { ArrowRight, BarChart3, Layers3, Rocket, ShieldCheck } from "lucide-react";
import { Link } from "../../components/site/next-compat";
import { Reveal } from "../../components/site/reveal";
import { modules } from "../../lib/site-data";
import { ModulesList } from "./ModulesList";
import "./modules.css";

const moduleBenefits = [
  { icon: Rocket, label: "Operational Efficiency" },
  { icon: Layers3, label: "Centralised Management" },
  { icon: ShieldCheck, label: "Better Governance" },
  { icon: BarChart3, label: "Greater Impact" },
];

function ModulesDashboard() {
  return (
    <div className="modules-laptop" aria-label="NGOHive module dashboard preview">
      <div className="modules-laptop-blob" aria-hidden="true" />
      <svg className="modules-laptop-spark" viewBox="0 0 56 50" aria-hidden="true">
        <path d="M8 4v18M38 8 26 27M54 32 36 40" />
      </svg>
      <img className="modules-laptop-frame" src="/home/problem-laptop-2.png" alt="" aria-hidden="true" />
      <div className="modules-laptop-screen">
        <aside className="modules-laptop-sidebar">
          <b>NGO<em>Hive</em></b>
          <span>Dashboard</span>
          <span>Projects</span>
          <span>Beneficiaries</span>
          <span>Donations</span>
          <span>Volunteers</span>
          <span className="is-active">Modules</span>
          <span>Reports</span>
        </aside>
        <div className="modules-laptop-main">
          <div className="modules-laptop-heading">
            <b>Module Directory</b>
            <span>All active</span>
          </div>
          <div className="modules-laptop-grid">
            {modules.slice(0, 6).map((module, index) => {
              const Icon = module.icon;
              return (
                <div
                  className="modules-laptop-tile"
                  key={module.title}
                  style={{ animationDelay: `${0.2 + index * 0.12}s` }}
                >
                  <Icon aria-hidden="true" />
                  <b>{module.title}</b>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ModulesPage() {
  return (
    <main className="modules-page">
      <section className="modules-hero modules-container">
        <Reveal className="modules-hero-copy">
          <div className="modules-eyebrow">
            <i />
            Modules
          </div>
          <h1>
            Complete NGO Management
            <span className="modules-title-accent">
              &nbsp; Modules
              <svg viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true">
                <path pathLength="1" d="M4 13Q150 1 296 11" />
              </svg>
            </span>
          </h1>
          <p>
            Everything your NGO needs to manage people, programmes, funding, operations and
            governance from one connected platform.
          </p>
          <div className="modules-hero-actions">
            <Link className="modules-primary-button" href="/book-a-demo">
              Talk to Sales <ArrowRight aria-hidden="true" />
            </Link>
            <Link className="modules-secondary-button" href="/pricing">
              <Layers3 aria-hidden="true" /> View Pricing
            </Link>
          </div>
        </Reveal>
        <Reveal className="modules-hero-visual" delay={100}>
          <ModulesDashboard />
        </Reveal>
      </section>
      <section className="modules-catalog" aria-labelledby="modules-directory-title">
        <div className="modules-benefits" aria-label="Platform benefits">
          {moduleBenefits.map(({ icon: Icon, label }) => (
            <div className="modules-benefit" key={label}>
              <span><Icon aria-hidden="true" /></span>
              <b>{label}</b>
            </div>
          ))}
        </div>
        <Reveal className="modules-directory-heading">
          <div className="modules-eyebrow modules-eyebrow-centered">
            <i />
            Module Directory
            <i />
          </div>
          <h1 id="modules-directory-title">
            Ten connected modules. <span>One data set.</span>
          </h1>
          <p>
            Select a module to see exactly what it covers. Every module shares the same
            beneficiaries, donors, branches and users, so nothing has to be entered twice.
          </p>
        </Reveal>
        <ModulesList />
      </section>
    </main>
  );
}
