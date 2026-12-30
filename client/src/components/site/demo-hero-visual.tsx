import { CalendarCheck, Layers, MessageSquare, Rocket } from "lucide-react";

const steps = [
  {
    icon: MessageSquare,
    step: "01",
    title: "Tell us about your NGO",
    body: "Share your programmes, branches and current process.",
  },
  {
    icon: CalendarCheck,
    step: "02",
    title: "We schedule your demo",
    body: "A live walkthrough tailored to your workflows.",
  },
  {
    icon: Layers,
    step: "03",
    title: "Module recommendations",
    body: "We shortlist the modules worth enabling in phase one.",
  },
  {
    icon: Rocket,
    step: "04",
    title: "Go live in weeks",
    body: "Data import, config and training — handled with you.",
  },
];

export function DemoHeroVisual() {
  return (
    <div className="pricing-visual demo-pricing-visual" aria-hidden="true">
      <div className="pricing-laptop demo-pricing-laptop">
        <div className="pricing-laptop-screen demo-laptop-screen">
          <aside className="pricing-laptop-sidebar">
            <b>
              NGO<span>Hive</span>
            </b>
            <span className="is-active">Demo journey</span>
            <span>Discovery</span>
            <span>Walkthrough</span>
            <span>Modules</span>
            <span>Go live</span>
          </aside>
          <div className="pricing-laptop-main demo-laptop-main">
            <div className="demo-laptop-heading">
              <div>
                <small>How it works</small>
                <b>From request to go-live</b>
              </div>
              <span>4 steps</span>
            </div>
            <div className="demo-laptop-steps">
              {steps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div
                    className={`demo-laptop-step${index === 0 ? " is-active" : ""}`}
                    key={step.step}
                  >
                    <span className="demo-laptop-step-icon">
                      <Icon aria-hidden="true" />
                    </span>
                    <div className="demo-laptop-step-card">
                      <div>
                        <b>{step.title}</b>
                        <small>{step.step}</small>
                      </div>
                      <p>{step.body}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="demo-laptop-cta">
              <b>Ready to start? Fill the form →</b>
              <small>Our team responds within 1 working day</small>
            </div>
          </div>
        </div>
        <img src="/home/problem-laptop-2.png" alt="" aria-hidden="true" />
      </div>
    </div>
  );
}
