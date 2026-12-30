import React from "react";
import { CalendarCheck, Layers, Rocket } from "lucide-react";
import { Reveal } from "../../components/site/reveal";
import { DemoHeroVisual } from "../../components/site/demo-hero-visual";
import { DemoForm } from "./DemoForm";
import "./pricing.css";
import "./book-demo.css";

const demoHighlights = [
  { id: "tailored-walkthrough", icon: CalendarCheck, label: <>Tailored<br />walkthrough</> },
  { id: "module-recommendations", icon: Layers, label: <>Module<br />recommendations</> },
  { id: "go-live", icon: Rocket, label: <>Go live<br />in weeks</> },
];

export default function BookDemoPage() {
  return (
    <>
      <div className="pricing-page demo-pricing-page">
        <div className="pricing-container">
          <section className="pricing-hero demo-pricing-hero">
            <Reveal className="pricing-hero-copy">
              <div className="pricing-eyebrow pricing-hero-eyebrow">
                <i />
                Talk to sales
              </div>
              <h1>
                See How the Ngo Hive
                <br />
                Management System
                <br />
                Can Work For Your
                <br />
                <span className="pricing-script">
                  Organization
                  <svg viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true">
                    <path pathLength="1" d="M4 13Q150 1 296 11" />
                  </svg>
                </span>
              </h1>
              <p className="pricing-lead">
                Tell us a little about your NGO and we'll tailor the demo to your programmes,
                branches and reporting needs — no generic slide decks.
              </p>
              <div className="pricing-highlights">
                {demoHighlights.map(({ id, icon: Icon, label }) => (
                  <div className="pricing-highlight" key={id}>
                    <span><Icon aria-hidden="true" /></span>
                    <b>{label}</b>
                  </div>
                ))}
              </div>
            </Reveal>
            <Reveal className="pricing-hero-dashboard" delay={120}>
              <DemoHeroVisual />
            </Reveal>
          </section>
        </div>
      </div>
      <DemoForm />
    </>
  );
}
