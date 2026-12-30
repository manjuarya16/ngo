import {
  ArrowRight,
  Building2,
  Check,
  Headphones,
  Layers3,
  ShieldCheck,
  Star,
  UsersRound,
} from "lucide-react";
import { Link } from "../../components/site/next-compat";
import { Reveal } from "../../components/site/reveal";
import { comparison } from "../../lib/site-data";
import "./pricing.css";

const plans = [
  {
    name: "Starter",
    audience: "For smaller NGOs",
    // price: "₹9,999",
    // period: "/yr",
    description: "Core records and reporting for a single-branch organisation getting started.",
    icon: Layers3,
    features: [
      "Up to 10 users",
      "Single branch",
      "Beneficiary & donor management",
      "Project management",
      "Standard reports",
      "Email support",
    ],
  },
  {
    name: "Professional",
    audience: "For growing NGOs",
    // price: "₹19,999",
    // period: "/yr",
    description: "The full operational stack for organisations running multiple programmes.",
    icon: UsersRound,
    popular: true,
    features: [
      "Up to 50 users",
      "Up to 5 branches",
      "All Starter modules",
      "Volunteer, stock & asset management",
      "Role-based access control",
      "Advanced dashboards & analytics",
      "Priority support",
    ],
  },
  {
    name: "Enterprise",
    audience: "For large & multi-branch organisations",
    // price: "Custom",
    // period: "",
    description: "Governance, scale and control for federated and multi-state organisations.",
    icon: Building2,
    features: [
      "Unlimited users",
      "Unlimited branches",
      "All Professional modules",
      "Custom workflows & reporting",
      "Data migration & implementation",
      "Dedicated support + SLA",
    ],
  },
];

const dashboardBars = [28, 42, 48, 66, 36, 46, 66, 95, 46, 62, 90, 46, 70, 100];

function PricingDashboard() {
  return (
    <div className="pricing-visual" aria-label="Preview of the NGOHive management dashboard">
      <div className="pricing-visual-blob" />
      <svg className="pricing-visual-spark" viewBox="0 0 56 50" aria-hidden="true">
        <path d="M8 4v18M38 8 26 27M54 32 36 40" />
      </svg>
      <div className="pricing-laptop">
        <div className="pricing-laptop-screen">
          <aside className="pricing-laptop-sidebar">
            <b>NGO<span>Hive</span></b>
            <span className="is-active">Dashboard</span>
            <span>Projects</span>
            <span>Beneficiaries</span>
            <span>Donations</span>
            <span>Volunteers</span>
            <span>Inventory</span>
            <span>Reports</span>
          </aside>
          <div className="pricing-laptop-main">
            <b className="pricing-dashboard-title">Organisation Overview</b>
            <div className="pricing-dashboard-kpis">
              <div><small>Donations (MTD)</small><b>₹18.4L</b><em>↑ +12.4%</em></div>
              <div><small>Beneficiaries</small><b>12,480</b><em>↑ +318</em></div>
              <div><small>Active Projects</small><b>36</b><em>↑ +4</em></div>
            </div>
            <div className="pricing-dashboard-chart" aria-label="Donation activity chart">
              {dashboardBars.map((height, index) => (
                <i
                  key={index}
                  style={{ height: `${height}%`, transitionDelay: `${0.4 + index * 0.06}s` }}
                />
              ))}
            </div>
            <b className="pricing-progress-title">Programme Progress</b>
            <div className="pricing-dashboard-progress">
              <span><b>Nutrition Programme</b><small>Pune - Health</small></span>
              <i><span /></i>
              <b>72%</b>
            </div>
          </div>
        </div>
        <img src="/home/problem-laptop-2.png" alt="" aria-hidden="true" />
      </div>
    </div>
  );
}

export default function PricingPage() {
  return (
    <main className="pricing-page">
      <div className="pricing-decor pricing-decor-one" aria-hidden="true" />
      <div className="pricing-decor pricing-decor-two" aria-hidden="true" />
      <div className="pricing-container">
        <section className="pricing-hero">
          <Reveal className="pricing-hero-copy">
            <div className="pricing-eyebrow pricing-hero-eyebrow">
              <i />
              Pricing
            </div>
            <h1>
              Plans That Scale
              <br />
              With <span className="pricing-script">Your Mission
                <svg viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true">
                  <path pathLength="1" d="M4 13Q150 1 296 11" />
                </svg>
              </span>
            </h1>
            <p className="pricing-lead">
              Flexible, transparent pricing built for NGOs of every size — from single-branch
              organisations to large, multi-branch networks.
            </p>
            <div className="pricing-highlights">
              <div className="pricing-highlight">
                <span><ShieldCheck aria-hidden="true" /></span>
                <b>Non-profit<br />friendly</b>
              </div>
              <div className="pricing-highlight">
                <span><Layers3 aria-hidden="true" /></span>
                <b>Modular<br />&amp; flexible</b>
              </div>
              <div className="pricing-highlight">
                <span><Headphones aria-hidden="true" /></span>
                <b>Expert<br />onboarding</b>
              </div>
            </div>
          </Reveal>
          <Reveal className="pricing-hero-dashboard" delay={120}>
            <PricingDashboard />
          </Reveal>
        </section>

        <section className="pricing-plans" aria-label="Available pricing plans">
          {plans.map((plan, planIndex) => {
            const Icon = plan.icon;
            return (
              <Reveal
                key={plan.name}
                className="pricing-plan-reveal"
                delay={planIndex * 100}
              >
                <article className={`pricing-plan${plan.popular ? " is-popular" : ""}`}>
                  {plan.popular && <span className="pricing-popular"><Star aria-hidden="true" /> Most Popular</span>}
                  <header className="pricing-plan-header">
                    <span className="pricing-plan-icon"><Icon aria-hidden="true" /></span>
                    <div>
                      <h2>{plan.name}</h2>
                      <p>{plan.audience}</p>
                    </div>
                  </header>
                  {/*
                  <div className="pricing-plan-price">
                    {plan.price}<small>{plan.period}</small>
                  </div>
                  */}
                  <p className="pricing-plan-description">{plan.description}</p>
                  <ul>
                    {plan.features.map((feature, index) => (
                      <li key={feature} style={{ transitionDelay: `${0.3 + index * 0.08}s` }}>
                        <Check aria-hidden="true" />{feature}
                      </li>
                    ))}
                  </ul>
                  <Link className="pricing-plan-cta" href="/book-a-demo">
                    Talk to Sales <span><ArrowRight aria-hidden="true" /></span>
                  </Link>
                </article>
              </Reveal>
            );
          })}
        </section>

        <section className="pricing-comparison" aria-labelledby="pricing-comparison-title">
          <Reveal className="pricing-comparison-heading">
            <span className="pricing-eyebrow">Compare Plans</span>
            <h2 id="pricing-comparison-title">Plan Comparison</h2>
            <p className="text-[18px]">A detailed view of what’s included in each plan.</p>
          </Reveal>
          <Reveal className="pricing-table-reveal">
            <div className="pricing-table-wrap">
              <table>
                <caption className="sr-only">NGOHive pricing plan feature comparison</caption>
                <thead>
                  <tr>
                    <th className="pricing-table-feature-heading" scope="col">Features</th>
                    <th scope="col">
                      <span className="pricing-table-plan-heading">
                        <Layers3 aria-hidden="true" /> <span>Starter</span>
                      </span>
                    </th>
                    <th scope="col">
                      <span className="pricing-table-plan-heading">
                        <UsersRound aria-hidden="true" /> <span>Professional</span>
                      </span>
                    </th>
                    <th scope="col">
                      <span className="pricing-table-plan-heading">
                        <Building2 aria-hidden="true" /> <span>Enterprise</span>
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.map((row) => (
                    <tr key={row.label}>
                      <th scope="row">{row.label}</th>
                      {[row.starter, row.pro, row.enterprise].map((value, index) => (
                        <td className={index === 1 ? "is-pro" : ""} key={`${row.label}-${index}`}>
                          {value === "Yes" ? <span className="pricing-table-check"><Check aria-label="Included" /></span> : value}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
        </section>
      </div>
    </main>
  );
}
