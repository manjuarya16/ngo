import {
  Compass,
  Eye,
  HeartHandshake,
  Layers3,
  Rocket,
  ShieldCheck,
  Target,
  UsersRound,
} from "lucide-react";
import { Reveal } from "../../components/site/reveal";
import "./about.css";

const pillars = [
  {
    icon: Target,
    title: "Mission",
    body: "Give every NGO — regardless of size or budget — the operational clarity that large institutions take for granted.",
  },
  {
    icon: Eye,
    title: "Vision",
    body: "A sector where impact reporting is a by-product of daily work, not a month-end scramble across spreadsheets.",
  },
  {
    icon: HeartHandshake,
    title: "Values",
    body: "Beneficiary dignity, data privacy and honest reporting guide every design decision we make in the product.",
  },
];

const reasons = [
  {
    icon: Compass,
    title: "Built around NGO workflows",
    body: "Beneficiaries, donors, programmes and volunteers are first-class objects, not custom fields bolted onto a generic CRM.",
  },
  {
    icon: ShieldCheck,
    title: "Governance from day one",
    body: "Role, module and action level permissions plus branch scoping let you delegate work without exposing sensitive records.",
  },
  {
    icon: Rocket,
    title: "Fast, guided rollout",
    body: "Data import, configuration and staff training are handled with you — most single-branch NGOs are live within a month.",
  },
];

const impactSteps = [
  {
    icon: Layers3,
    number: "01",
    title: "Bring the work together",
    body: "Connect programmes, people and resources so teams can see how their work fits together.",
  },
  {
    icon: ShieldCheck,
    number: "02",
    title: "Build trust through clarity",
    body: "Keep records organised and make accountable reporting part of everyday operations.",
  },
  {
    icon: HeartHandshake,
    number: "03",
    title: "Keep focus on people",
    body: "Spend less time chasing information and more time supporting communities.",
  },
];

export default function AboutPage() {
  return (
    <main className="about-page">
      <section className="about-hero about-section">
        <Reveal className="about-hero-copy">
          <div className="about-eyebrow">
            <i />
            About NGO Hive
          </div>
          <h1>
            Software Designed for
            <span>Real Field Realities</span>
          </h1>
          <p className="about-hero-description">
            We started with a simple observation: most NGOs don't lack dedication, they lack tools
            built for how social sector organisations actually run.
          </p>
          <div className="about-hero-benefits">
            <div>
              <span className="about-benefit-icon">
                <Layers3 aria-hidden="true" />
              </span>
              <div>
                <b>Built for NGOs</b>
                <small>Purpose-built, not a generic CRM</small>
              </div>
            </div>
            <div>
              <span className="about-benefit-icon">
                <UsersRound aria-hidden="true" />
              </span>
              <div>
                <b>People-focused</b>
                <small>For programme, field and finance teams</small>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal className="about-hero-visual" delay={100}>
          <div className="about-laptop">
            <img
              className="about-laptop-frame"
              src="/home/problem-laptop-2.png"
              alt=""
              aria-hidden="true"
            />
            <div className="about-laptop-screen" aria-label="NGO Hive dashboard preview">
              <aside className="about-laptop-sidebar">
                <b>NGO<em>Hive</em></b>
                <span className="is-active">Executive</span>
                <span>Projects</span>
                <span>Donations</span>
                <span>Beneficiaries</span>
                <span>Volunteers</span>
                <span>Inventory</span>
              </aside>
              <div className="about-laptop-main">
                <div className="about-laptop-title">
                  <b>Organisation Overview</b>
                  <small>This Month</small>
                </div>
                <div className="about-laptop-metrics">
                  <div><small>Donations</small><b>₹18.4L</b><em>+12.4%</em></div>
                  <div><small>Beneficiaries</small><b>12,480</b><em>+318</em></div>
                  <div><small>Projects</small><b>36</b><em>+4</em></div>
                </div>
                <div className="about-laptop-chart">
                  {[26, 34, 30, 42, 38, 50, 44, 55].map((height, index) => (
                    <i key={index} style={{ height: `${height}px` }} />
                  ))}
                </div>
                <div className="about-laptop-progress">
                  <div>
                    <b>Nutrition Programme</b>
                    <small>Pune - Health</small>
                  </div>
                  <span><i /></span>
                  <b>72%</b>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="about-foundation" aria-labelledby="about-foundation-title">
        <div className="about-eyebrow about-eyebrow-light">
          <i />
          Our Foundation
          <i />
        </div>
        <h2 id="about-foundation-title">Guided by the Teams Doing the Work</h2>
        <p className="about-foundation-description">
          Every feature in the platform comes from time spent with programme officers, accountants,
          volunteer leads and trustees.
        </p>
        <div className="about-pillar-grid">
          {pillars.map((pillar, index) => (
            <Reveal key={pillar.title} delay={index * 150} className="about-pillar-reveal">
              <article className="about-pillar-card">
                <div className="about-pillar-heading">
                  <span className="about-pillar-icon">
                    <pillar.icon aria-hidden="true" />
                  </span>
                  <h3>{pillar.title}</h3>
                </div>
                <p>{pillar.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="about-how about-section">
        <Reveal className="about-how-copy">
          <div className="about-eyebrow">
            <i />
            How We Build
          </div>
          <h2>
            Why Teams Choose Us
            <span>Over Generic CRMs</span>
          </h2>
          <div className="about-reasons">
            {reasons.map((reason) => (
              <div className="about-reason" key={reason.title}>
                <span className="about-benefit-icon">
                  <reason.icon aria-hidden="true" />
                </span>
                <div>
                  <b>{reason.title}</b>
                  <p>{reason.body}</p>
                </div>
              </div>
            ))}
          </div>
        </Reveal>

        <Reveal className="about-dashboard" delay={100}>
          <div className="about-dashboard-chrome">
            <i />
            <i />
            <i />
          </div>
          <div className="about-dashboard-body">
            <aside className="about-dashboard-nav">
              <b>Executive Summary</b>
              <span>Project Management</span>
              <span>Donations</span>
              <span>Beneficiaries</span>
              <span>Volunteers</span>
              <span>Inventory</span>
            </aside>
            <div className="about-dashboard-main">
              <div className="about-dashboard-heading">
                <b>Organisation Overview</b>
                <small>Live view of funding, programmes and reach across all branches.</small>
              </div>
              <div className="about-dashboard-metrics">
                <div>
                  <small>Donations (MTD)</small>
                  <b>₹18.4L</b>
                  <em>↑ +12.4%</em>
                </div>
                <div>
                  <small>Beneficiaries</small>
                  <b>12,480</b>
                  <em>↑ +318</em>
                </div>
                <div>
                  <small>Active Projects</small>
                  <b>36</b>
                  <em>↑ +4</em>
                </div>
              </div>
              <div className="about-dashboard-chart">
                {[46, 62, 54, 76, 66, 90, 74, 98].map((height, index) => (
                  <i key={height} style={{ height: `${height}%`, animationDelay: `${0.5 + index * 0.07}s` }} />
                ))}
              </div>
              {[
                ["Nutrition Programme", "Pune - Health", 72],
                ["School Kits Drive", "Nashik - Education", 88],
                ["Skill Training", "Nagpur - Livelihood", 41],
                ["Water Access", "Satara - WASH", 64],
              ].map(([name, place, progress]) => (
                <div className="about-program" key={String(name)}>
                  <div>
                    <b>{name}</b>
                    <small>{place}</small>
                  </div>
                  <div className="about-program-track">
                    <i style={{ width: `${progress}%` }} />
                  </div>
                  <b>{progress}%</b>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      <section className="about-impact" aria-labelledby="about-impact-title">
        <Reveal className="about-impact-intro">
          <div className="about-eyebrow">
            <i />
            The Difference
          </div>
          <h2 id="about-impact-title">Better systems make room for better impact.</h2>
          <p>
            When the operational picture is clearer, teams can spend more energy on the people and
            programmes at the heart of their mission.
          </p>
        </Reveal>
        <div className="about-impact-grid">
          {impactSteps.map((step, index) => (
            <Reveal key={step.number} delay={index * 100}>
              <article className="about-impact-card">
                <div className="about-impact-card-top">
                  <span className="about-impact-icon">
                    <step.icon aria-hidden="true" />
                  </span>
                  <span className="about-impact-number">{step.number}</span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>
    </main>
  );
}
