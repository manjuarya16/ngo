import React from "react";
import { Link } from "../../components/site/next-compat";
import {
  ArrowRight,
  Building2,
  HeartHandshake,
  ShieldCheck,
  TrendingUp,
  Cloud,
  CheckCircle2,
  Coins,
  FileText,
  Clock,
  HelpCircle,
  Settings,
  TriangleAlert,
  Layers3,
  LockKeyhole,
  Package,
  UsersRound,
  Zap,
  X,
} from "lucide-react";
import { HomeHeroBanner } from "../../components/site/home-hero-banner";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../../components/ui/accordion";
import { Section, SectionHeading } from "../../components/site/section";
import { Reveal } from "../../components/site/reveal";
import { Counter } from "../../components/site/counter";
import { PricingCards } from "../../components/site/pricing-cards";
import { ProductTour } from "../../components/site/product-tour";
import { HomeFeatures } from "../../components/site/home-features";
import { HomeProblem } from "../../components/site/home-problem";
import { faqs, modules,features, stats } from "../../lib/site-data";

const problems = [
  "Scattered beneficiary records",
  "Manual paperwork",
  "Delayed reporting",
  "Disconnected departments",
  "Donor reporting done manually",
  "No branch-level visibility",
  "Stock tracking problems",
  "Volunteer coordination challenges",
];

const problemIcons = [
  UsersRound,
  FileText,
  Clock,
  Building2,
  Coins,
  // BarChart3,
  Package,
  HeartHandshake,
];

const outcomes = [
  {
    icon: HeartHandshake,
    title: "Increase Donor Confidence",
    body: "Real-time reports and transparent documentation.",
  },
  {
    icon: TrendingUp,
    title: "Improve Operational Efficiency",
    body: "Reduce paperwork and repetitive administrative work.",
  },
  {
    icon: ShieldCheck,
    title: "Strengthen Compliance",
    body: "Generate reports for trustees, CSR partners, auditors and authorities.",
  },
  {
    icon: Building2,
    title: "Scale Without Complexity",
    body: "Manage branches, departments and users from one platform.",
  },
];

const securityFeatures = [
  { icon: UsersRound, title: "Role-Based Access Control" },
  { icon: Layers3, title: "Module-Level Permissions" },
  { icon: Zap, title: "Action-Level Permissions" },
  { icon: Building2, title: "Branch-Level Visibility" },
  { icon: Cloud, title: "Secure Cloud Platform" },
  { icon: ShieldCheck, title: "Centralized User Management" },
];

const securityNavigation = [
  // { icon: BarChart3, label: "Executive" },
  { icon: Building2, label: "Projects" },
  { icon: Coins, label: "Donations" },
  { icon: HeartHandshake, label: "Beneficiaries" },
  { icon: UsersRound, label: "Volunteers" },
  { icon: Package, label: "Inventory" },
  { icon: LockKeyhole, label: "Users & Access", active: true },
];

const faqPreviewIcons = [UsersRound, UsersRound, Settings, // BarChart3,
 FileText, Layers3];

const securityRoles = [
  { name: "Programme Manager", modules: "Projects, Beneficiaries", scope: "All Branches" },
  { name: "Branch Coordinator", modules: "Beneficiaries, Volunteers", scope: "Nashik Only" },
  { name: "Finance Officer", modules: "Donations, Reports", scope: "All Branches" },
  { name: "Field Volunteer", modules: "Beneficiaries", scope: "Assigned Project" },
];

export default function HomePage() {
  return (
    <>
      <HomeHeroBanner />
      <HomeFeatures />
      <HomeProblem />
      {/* <HomeHowItWorks /> */}

      {/* TRUST */}
      <Section tone="surface" className="home-trust-section">
        <div className="home-trust-heading">
          <span className="home-trust-badge">Trusted by NGOs</span>
          <h2>Powering Impact Across the Social Sector</h2>
          <p>Trusted by growing NGOs, trusts and social impact organisations across India.</p>
        </div>
        <div className="home-trust-metrics">
          {stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 60}>
              <div className="home-trust-metric">
                <span className="home-trust-icon">
                  <s.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="home-trust-value">
                  <Counter value={s.value} suffix={s.suffix} />
                </p>
                <p className="home-trust-label">{s.label}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* MODULES PREVIEW */}
      <Section
        id="modules-preview"
        tone="surface"
        className="module-preview min-h-[100svh] overflow-hidden py-10 sm:py-12"
      >
        <div className="module-preview-decor module-preview-decor-top" aria-hidden="true" />
        <div className="module-preview-decor module-preview-decor-bottom" aria-hidden="true" />
        <div className="module-preview-content">
          <Reveal className="module-preview-heading">
            <span className="module-preview-pill">
              <Layers3 aria-hidden="true" />
              Modules
            </span>
            <h2>
              Modules That Cover Every Corner of{" "}
              <span className="module-preview-highlight">
                Your Organisation
              </span>
            </h2>
            <p>
              A selection of the most-used modules, designed to work together and give you complete
              control over your NGO operations.
            </p>
          </Reveal>

          <div className="module-preview-grid">
            {modules.slice(0, 6).map((module, index) => (
              <Reveal key={module.title} delay={index * 50}>
                <Link
                  href="/modules"
                  className={`module-preview-card${index === 0 ? " module-preview-card-first" : ""}`}
                >
                  <span className={`module-preview-icon${index % 2 ? " is-secondary" : ""}`}>
                    <module.icon aria-hidden="true" />
                  </span>
                  <span className="module-preview-card-body">
                    <span className="module-preview-card-title">{module.title}</span>
                    <span className="module-preview-card-description">{module.summary}</span>
                  </span>
                  <span className="module-preview-arrow" aria-hidden="true">
                    <ArrowRight />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>

          <div className="module-preview-cta-wrap">
            <Link href="/modules" className="module-preview-cta">
              Explore All Modules <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </Section>

      {/* SCREENSHOTS */}
      <Section tone="surface">
        <SectionHeading
          eyebrow="Product tour"
          title="See Your NGO From Every Angle"
          description="Switch between the workspaces your team uses every day."
        />
        <ProductTour />
      </Section>

      {/* SECURITY */}
      <Section
        id="security"
        className="security-section min-h-[100svh] overflow-hidden py-12 sm:py-16"
      >
        <div className="security-layout">
          <Reveal className="security-copy">
            <span className="security-eyebrow">
              <ShieldCheck aria-hidden="true" />
              Security &amp; Access Control
            </span>
            <h2 className="security-heading">
              Right People. Right Data.
              <br />
              Right <span>Permissions.</span>
            </h2>
            <p className="security-description">
              Keep sensitive beneficiary and donor information secure with role-based, flexible
              access — across every branch and department.
            </p>
            <div className="security-features">
              {securityFeatures.map((feature) => (
                <div className="security-feature" key={feature.title}>
                  <span className="security-feature-icon">
                    <feature.icon aria-hidden="true" />
                  </span>
                  <span>{feature.title}</span>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal className="security-visual" delay={90}>
            <div className="security-dashboard-shell">
              <div className="security-dashboard">
                <aside className="security-dashboard-sidebar">
                  <div className="security-dashboard-brand">
                    NGO<span>Hive</span>
                  </div>
                  <nav aria-label="Dashboard sections">
                    {securityNavigation.map(({ icon: Icon, label, active }) => (
                      <span
                        key={label}
                        className={`security-dashboard-nav${active ? " is-active" : ""}`}
                      >
                        <Icon aria-hidden="true" />
                        {label}
                      </span>
                    ))}
                  </nav>
                </aside>

                <div className="security-dashboard-main">
                  <div className="security-dashboard-heading">
                    <span className="security-dashboard-heading-icon">
                      <UsersRound aria-hidden="true" />
                    </span>
                    <div>
                      <h3>Users, Roles &amp; Permissions</h3>
                      <p>Role, module and action-level permissions with branch scoping.</p>
                    </div>
                  </div>

                  <div className="security-dashboard-metrics">
                    <div>
                      <span>Active Users</span>
                      <strong>418</strong>
                      <small>+27</small>
                    </div>
                    <div>
                      <span>Roles Defined</span>
                      <strong>16</strong>
                      <small>+3</small>
                    </div>
                    <div>
                      <span>Restricted Modules</span>
                      <strong>9</strong>
                      <small className="is-configured">Configured</small>
                    </div>
                  </div>

                  <div className="security-dashboard-chart" aria-hidden="true">
                    {[26, 32, 40, 48, 56, 64, 72, 82].map((height, index) => (
                      <span key={index} style={{ height: `${height}px` }} />
                    ))}
                  </div>

                  <div className="security-dashboard-table">
                    <div className="security-dashboard-table-head">
                      <span>Role</span>
                      <span>Access Scope</span>
                    </div>
                    {securityRoles.map((role) => (
                      <div className="security-dashboard-table-row" key={role.name}>
                        <span className="security-role-avatar">
                          <UsersRound aria-hidden="true" />
                        </span>
                        <span className="security-role-details">
                          <strong>{role.name}</strong>
                          <small>{role.modules}</small>
                        </span>
                        <span className="security-role-scope">{role.scope}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="security-role-card">
                <strong>Role Access</strong>
                {["View", "Create", "Edit", "Delete"].map((permission, index) => (
                  <div className="security-role-permission" key={permission}>
                    <span className={index < 3 ? "is-enabled" : ""}>
                      {index < 3 ? <CheckCircle2 aria-hidden="true" /> : null}
                    </span>
                    {permission}
                  </div>
                ))}
              </div>
              <span className="security-lock-badge" aria-hidden="true">
                <LockKeyhole />
              </span>
            </div>
          </Reveal>
        </div>
      </Section>

      {/* OUTCOMES */}
      <Section tone="surface">
        <SectionHeading eyebrow="Outcomes" title="Outcomes Your Board and Donors Will Notice" />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {outcomes.map((o, i) => (
            <Reveal key={o.title} delay={i * 70}>
              <article className="surface-card h-full rounded-2xl p-7">
                <span className="brand-gradient grid h-11 w-11 place-items-center rounded-xl text-brand-foreground">
                  <o.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-[17px] font-semibold">{o.title}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{o.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* PRICING PREVIEW */}
      <Section>
        <SectionHeading
          eyebrow="Pricing"
          title="Simple Plans for Every Size of Organisation"
          description="Starter for smaller NGOs, Professional for growing teams and Enterprise for multi-branch organisations."
        />
        <div className="mt-14">
          <PricingCards />
        </div>
        <div className="mt-10 text-center">
          <Link
            href="/pricing"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-6 py-3.5 text-[16px] font-semibold transition-colors hover:bg-accent"
          >
            View Full Pricing <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Section>

      {/* FAQ PREVIEW */}
      <Section tone="surface">
        <div className="faq-preview-layout">
          <Reveal className="faq-preview-intro">
            <span className="faq-preview-eyebrow">
              <HelpCircle aria-hidden="true" />
              FAQ
            </span>
            <h2 className="faq-preview-title">
              Questions Before
              <br />
              You Talk to <span>Sales?</span>
            </h2>
            <p className="faq-preview-description">
              Find quick answers to common questions about NGOHive — features, setup, access and
              more.
            </p>
          </Reveal>

          <div className="faq-preview-content">
            <Reveal>
              <Accordion
                type="single"
                collapsible
                defaultValue="home-faq-0"
                className="faq-preview-accordion"
              >
                {faqs
                  .flatMap((group) => group.items)
                  .slice(0, 6)
                  .map((item, i) => {
                    const FaqIcon = faqPreviewIcons[i % faqPreviewIcons.length];

                    return (
                      <AccordionItem
                        key={item.q}
                        value={`home-faq-${i}`}
                        className="faq-preview-item"
                      >
                        <AccordionTrigger className="faq-preview-trigger">
                          <span className="faq-preview-trigger-content">
                            <span className="faq-preview-icon">
                              <FaqIcon aria-hidden="true" />
                            </span>
                            <span className="faq-preview-question">{item.q}</span>
                          </span>
                        </AccordionTrigger>
                        <AccordionContent className="faq-preview-answer">
                          <p>{item.a}</p>
                        </AccordionContent>
                      </AccordionItem>
                    );
                  })}
              </Accordion>
            </Reveal>

            <Reveal className="faq-preview-cta-wrap" delay={100}>
              <Link href="/faq" className="faq-preview-cta">
                View All FAQs <ArrowRight aria-hidden="true" />
              </Link>
            </Reveal>
          </div>
        </div>
      </Section>
    </>
  );
}
