import { BarChart3, SlidersHorizontal } from "lucide-react";
import "./home-how-it-works.css";

const steps = [
  {
    title: (
      <>
        Set up your
        <br />
        organisation
      </>
    ),
    description: "Add branches, departments and roles with clear ownership.",
  },
  {
    title: (
      <>
        Bring in donors and
        <br />
        beneficiaries
      </>
    ),
    description: "Keep donor records, contributions and beneficiary history together.",
  },
  {
    title: (
      <>
        Run projects and
        <br />
        volunteers
      </>
    ),
    description: "Track budgets, milestones, volunteers and stock in one workspace.",
  },
  {
    title: (
      <>
        Report to trustees
        <br />
        and donors
      </>
    ),
    description: "Real-time dashboards and audit-ready reports, on demand.",
  },
];

export function HomeHowItWorks() {
  return (
    <section className="home-how-it-works" aria-labelledby="how-it-works-title">
      <header className="hiw-intro">
        <span className="hiw-eyebrow">
          <SlidersHorizontal size={15} aria-hidden="true" />
          Process
        </span>
        <h2 id="how-it-works-title">How NGO Hive Works</h2>
      </header>

      <div className="hiw-timeline">
        <svg
          className="hiw-curve"
          aria-hidden="true"
          viewBox="0 0 1120 360"
          preserveAspectRatio="none"
        >
          <path d="M24 70 C110 44, 210 150, 304 148 C398 146, 476 58, 584 51 C662 46, 760 150, 864 148 C950 146, 1010 230, 1060 140 C1085 95, 1085 60, 1060 44" />
        </svg>
        <span className="hiw-travel-dot" aria-hidden="true" />

        <ol className="hiw-steps">
          {steps.map((step, index) => (
            <li className={`hiw-step hiw-step--${index + 1}`} key={index}>
              <span className="hiw-dot">
                {index < 3 ? index + 1 : <BarChart3 size={22} aria-hidden="true" />}
              </span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
