import React from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../../components/ui/accordion";
import {
  GitBranch,
  HelpCircle,
  Layers3,
  Puzzle,
  Rocket,
  Settings,
  ShieldCheck,
  Tag,
  type LucideIcon,
} from "lucide-react";
import { Section } from "../../components/site/section";
import { Reveal } from "../../components/site/reveal";
import { faqs } from "../../lib/site-data";
import { FaqHeroDashboard } from "../../components/site/faq-hero-dashboard";
import "./about.css";
import "./faq-page.css";

const categoryIcons: Record<string, LucideIcon> = {
  General: Settings,
  Features: Layers3,
  Modules: Puzzle,
  Security: ShieldCheck,
  "Multi-Branch": GitBranch,
  Pricing: Tag,
  Implementation: Rocket,
};

export default function FaqPage() {
  return (
    <>
      <section className="about-page about-hero about-section faq-page-hero">
        <Reveal className="about-hero-copy">
          <div className="about-eyebrow">
            <i />
            FAQ
          </div>
          <h1>
            Questions NGO Teams
            <span>Ask Us Most</span>
          </h1>
          <p className="about-hero-description">
            From modules and permissions to multi-branch rollouts and pricing — everything
            decision-makers usually check before booking a demo.
          </p>
          <div className="about-hero-benefits">
            <div>
              <span className="about-benefit-icon">
                <Layers3 aria-hidden="true" />
              </span>
              <div>
                <b>7 Categories</b>
                <small>General, Features, Modules and more</small>
              </div>
            </div>
            <div>
              <span className="about-benefit-icon">
                <HelpCircle aria-hidden="true" />
              </span>
              <div>
                <b>15 Questions</b>
                <small>Security, Multi-Branch, Pricing and more</small>
              </div>
            </div>
          </div>
        </Reveal>
        <Reveal className="about-hero-visual" delay={100}>
          <FaqHeroDashboard />
        </Reveal>
      </section>

      <Section className="faq-accordion-section">
        <div className="faq-accordion-content">
          <header className="faq-section-heading">
            <span className="faq-section-badge">
              <HelpCircle aria-hidden="true" />
              FAQ
            </span>
            <h2 id="faq-list-title">Frequently Asked Questions</h2>
            <p>Find quick answers to common questions about NGO Hive.</p>
          </header>
          <div className="faq-category-list">
            {faqs.map((group, gi) => {
              const CategoryIcon = categoryIcons[group.category];
              return (
                <Reveal className="faq-category-row" key={group.category} delay={gi * 50}>
                  <div className="faq-category-panel">
                    <span className="faq-category-icon">
                      <CategoryIcon aria-hidden="true" />
                    </span>
                    <h3>{group.category}</h3>
                  </div>
                  <div className="faq-question-panel">
                    <Accordion type="single" collapsible className="faq-question-list">
                      {group.items.map((item, i) => (
                        <AccordionItem
                          key={item.q}
                          value={`${group.category}-${i}`}
                          className="faq-question-item"
                        >
                          <AccordionTrigger className="faq-question-trigger">
                            {item.q}
                          </AccordionTrigger>
                          <AccordionContent className="faq-question-answer">
                            {item.a}
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </Section>
    </>
  );
}
