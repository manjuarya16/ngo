import React from "react";
import { Link } from "../../components/site/next-compat";
import { ArrowRight, Check, UsersRound, Building2, Coins, HeartHandshake } from "lucide-react";
import { Section } from "../../components/site/section";
import { Reveal } from "../../components/site/reveal";
import { features } from "../../lib/site-data";

export default function FeaturesPage() {
  return (
    <>
      <section className="features-showcase-hero">
        <div className="features-showcase-inner">
          <Reveal className="features-showcase-copy" style={{ "--reveal-x": "-24px" } as React.CSSProperties}>
            <div className="features-showcase-eyebrow">
              <i />
              Features
            </div>
            <h1>
              <span className="features-title-line">Powerful Features.</span>
              <span className="features-title-line">Smarter NGO Management.</span>
            </h1>
            <p>
              Every feature is built around how NGOs actually work — field data capture,
              branch coordination, donor accountability and reporting that stands up to audit.
              One platform replaces the spreadsheets, chat groups and paper registers your teams
              juggle today.
            </p>
            <div className="features-showcase-actions">
              <Link href="/book-a-demo" className="features-showcase-primary">
                Talk to Sales <ArrowRight aria-hidden="true" />
              </Link>
              <Link href="/modules" className="features-showcase-secondary">
                Explore Modules
              </Link>
            </div>
          </Reveal>

          <Reveal className="features-showcase-visual" delay={150}>
            <div className="features-laptop" aria-label="NGO management organisation dashboard preview">
              <img
                className="features-laptop-frame"
                src="/home/problem-laptop-2.png"
                alt=""
                aria-hidden="true"
              />
              <div className="features-laptop-screen">
                <aside className="features-laptop-sidebar">
                  <div className="features-laptop-logo">
                    NGO<span>Hive</span>
                  </div>
                  {["Dashboard", "Beneficiaries", "Branches", "Reports", "Documents", "Settings"].map(
                    (item, index) => (
                      <div
                        className={`features-laptop-nav${index === 0 ? " is-active" : ""}`}
                        key={item}
                      >
                        <i />
                        {item}
                      </div>
                    ),
                  )}
                </aside>
                <div className="features-laptop-main">
                  <div className="features-laptop-heading">
                    <strong>Organisation Overview</strong>
                    <small>This Month⌄</small>
                  </div>
                  <div className="features-laptop-stats">
                    <div>
                      <span><Building2 aria-hidden="true" /> Total Beneficiaries</span>
                      <strong>2,450</strong>
                      <small>+12.4%</small>
                    </div>
                    <div>
                      <span><HeartHandshake aria-hidden="true" /> Active Projects</span>
                      <strong>18</strong>
                      <small>+4</small>
                    </div>
                    <div>
                      <span><Coins aria-hidden="true" /> Total Donations</span>
                      <strong>₹12.4L</strong>
                      <small>+18%</small>
                    </div>
                    <div>
                      <span><UsersRound aria-hidden="true" /> Volunteers</span>
                      <strong>186</strong>
                      <small>+27</small>
                    </div>
                  </div>
                  <div className="features-laptop-chart">
                    {[46, 54, 48, 68, 59, 74, 66, 84, 72, 91].map((height, index) => (
                      <i key={index} style={{ height: `${height}%` }} />
                    ))}
                  </div>
                  <div className="features-laptop-activity">
                    <strong>Recent Activity</strong>
                    {[
                      "New beneficiary registered",
                      "Donation received — ₹25,000",
                      "Project milestone updated",
                      "Volunteer onboarded",
                    ].map((item) => (
                      <span key={item}><i />{item}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="features-laptop-pedestal" aria-hidden="true" />
          </Reveal>
        </div>
      </section>

      <Section className="features-capability-section">
        <div className="features-capability-shape" aria-hidden="true" />
        <div className="features-capability-heading">
          <span>Capability Map</span>
          <h2>Ten capabilities that replace a dozen tools</h2>
          <p>
            Each capability works on its own and gets stronger when combined — because every module
            writes to the same connected data set.
          </p>
        </div>
        <div className="features-capability-grid">
          {features.map((feature, index) => (
            <Reveal
              key={feature.title}
              delay={index * 45}
              className={index === 9 ? "features-capability-wide" : "features-capability-item"}
            >
              <article className={`features-capability-card${index === 9 ? " is-wide" : ""}`}>
                <div className="features-capability-card-heading">
                  <span className="features-capability-icon">
                    <feature.icon aria-hidden="true" />
                  </span>
                  <h3>{feature.title}</h3>
                  <ArrowRight className="features-capability-arrow" aria-hidden="true" />
                </div>
                <p>{feature.description}</p>
                <ul>
                  {feature.benefits.map((benefit) => (
                    <li key={benefit}>
                      <Check aria-hidden="true" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </Reveal>
          ))}
        </div>
      </Section>
    </>
  );
}
