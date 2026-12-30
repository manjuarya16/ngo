import {
  ArrowRight,
  BarChart3,
  Check,
  FileCheck2,
  Heart,
  Leaf,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Link } from "./next-compat";
import { features } from "../../lib/site-data";
import "./home-features.css";

type HomeFeature = (typeof features)[number];
type FeatureVisual = "dashboard" | "audit" | "analytics" | "donors" | "access";

function getFeature(title: string): HomeFeature {
  const feature = features.find((item) => item.title === title);
  if (!feature) {
    throw new Error(`Missing home page feature: ${title}`);
  }
  return feature;
}

const cards: { feature: HomeFeature; visual: FeatureVisual; size: "wide" | "compact" }[] = [
  { feature: getFeature("Real-Time Dashboard"), visual: "dashboard", size: "wide" },
  { feature: getFeature("Audit-Friendly Records"), visual: "audit", size: "wide" },
  { feature: getFeature("Reporting & Analytics"), visual: "analytics", size: "compact" },
  { feature: getFeature("Donor Management"), visual: "donors", size: "compact" },
  { feature: getFeature("Role-Based Access Control"), visual: "access", size: "compact" },
];

function DashboardVisual() {
  const bars = [18, 24, 22, 30, 28, 36, 34, 42, 40, 48, 46, 54, 52, 62];

  return (
    <div className="hf-art hf-art--dashboard" aria-hidden="true">
      <div className="hf-dashboard-window">
        <div className="hf-dashboard-heading">
          <span className="hf-dashboard-icon">
            <BarChart3 size={15} />
          </span>
          <div>
            <div className="hf-dashboard-title">Organisation Overview</div>
            <div className="hf-dashboard-subtitle">
              Overview of funding, programmes and reach across all branches
            </div>
          </div>
        </div>
        <div className="hf-dashboard-metrics">
          {[
            ["Donations (FY)", "₹18.4L", "+12.4%"],
            ["Beneficiaries", "12,480", "+8%"],
            ["Active Projects", "36", "+4"],
          ].map(([label, value, change]) => (
            <div className="hf-dashboard-metric" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
              <em>{change}</em>
            </div>
          ))}
        </div>
        <div className="hf-dashboard-bars">
          {bars.map((height, index) => (
            <span key={index} style={{ height }} />
          ))}
        </div>
      </div>
      <div className="hf-art-fade" />
    </div>
  );
}

function AuditVisual() {
  return (
    <div className="hf-art hf-art--audit" aria-hidden="true">
      <div className="hf-audit-stack">
        <div className="hf-audit-row hf-audit-row--muted">
          <span className="hf-audit-check" />
          <span>Donor receipt issued</span>
        </div>
        <div className="hf-audit-row hf-audit-row--active">
          <span className="hf-audit-check">
            <Check size={14} />
          </span>
          <span>Beneficiary record verified</span>
          <em>23/04</em>
        </div>
        <div className="hf-audit-row hf-audit-row--soft">
          <span className="hf-audit-check" />
          <span>Utilisation report</span>
        </div>
        <div className="hf-audit-row hf-audit-row--faint">
          <span className="hf-audit-check" />
          <span>Audit trail export</span>
        </div>
      </div>
      <div className="hf-art-fade" />
    </div>
  );
}

function AnalyticsVisual() {
  return (
    <div className="hf-art hf-art--analytics" aria-hidden="true">
      <div className="hf-report-page">
        <span className="hf-report-icon">
          <FileCheck2 size={17} />
        </span>
        <span className="hf-report-line hf-report-line--long" />
        <span className="hf-report-line hf-report-line--medium" />
        <span className="hf-report-line" />
        <span className="hf-report-line" />
        <span className="hf-report-line hf-report-line--short" />
        <div className="hf-report-scan">
          <span />
        </div>
      </div>
      <div className="hf-art-fade" />
    </div>
  );
}

function DonorVisual() {
  return (
    <div className="hf-art hf-art--donors" aria-hidden="true">
      <div className="hf-donor-back hf-donor-back--one" />
      <div className="hf-donor-back hf-donor-back--two" />
      <div className="hf-donor-timeline">
        <div className="hf-donor-event">
          <span className="hf-donor-event-icon">
            <Heart size={14} />
          </span>
          <div className="hf-donor-event-copy">
            <small>Contribution</small>
            <span>Donation received</span>
          </div>
          <Heart className="hf-donor-heart" size={16} fill="currentColor" />
        </div>
        <div className="hf-donor-event hf-donor-event--next">
          <span className="hf-donor-timeline-line" />
          <div className="hf-donor-event-copy">
            <small>Donor record</small>
            <span>Receipt issued</span>
            <em>Contribution history</em>
          </div>
        </div>
      </div>
      <div className="hf-art-fade hf-art-fade--donors" />
    </div>
  );
}

function AccessVisual() {
  return (
    <div className="hf-art hf-art--access" aria-hidden="true">
      <div className="hf-access-orbit hf-access-orbit--outer" />
      <div className="hf-access-orbit hf-access-orbit--middle" />
      <div className="hf-access-orbit hf-access-orbit--inner" />
      <div className="hf-access-ripple hf-access-ripple--one" />
      <div className="hf-access-ripple hf-access-ripple--two" />
      <span className="hf-access-lock">
        <ShieldCheck size={25} />
      </span>
      <span className="hf-access-role hf-access-role--one">
        <UserRound size={15} /> Programme Manager
      </span>
      <span className="hf-access-role hf-access-role--two">
        <UserRound size={15} /> Finance Officer
      </span>
      <span className="hf-access-role hf-access-role--three">
        <UserRound size={15} /> Field Volunteer
      </span>
      <div className="hf-art-fade hf-art-fade--access" />
    </div>
  );
}

function FeatureArtwork({ visual }: { visual: FeatureVisual }) {
  switch (visual) {
    case "dashboard":
      return <DashboardVisual />;
    case "audit":
      return <AuditVisual />;
    case "analytics":
      return <AnalyticsVisual />;
    case "donors":
      return <DonorVisual />;
    case "access":
      return <AccessVisual />;
  }
}

function FeatureCard({
  feature,
  visual,
  size,
}: {
  feature: HomeFeature;
  visual: FeatureVisual;
  size: "wide" | "compact";
}) {
  return (
    <article className={`hf-card hf-card--${size}`}>
      <FeatureArtwork visual={visual} />
      <div className="hf-card-content">
        <h3>{feature.title}</h3>
        <p>{feature.short}</p>
        <Link href="/features" className="hf-card-link">
          Learn more <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export function HomeFeatures() {
  return (
    <section className="home-features" aria-labelledby="home-features-title">
      <div className="hf-intro">
        <span className="hf-eyebrow">
          <Leaf size={14} aria-hidden="true" />
          Features
        </span>
        <h2 id="home-features-title">Powerful Features Built Around Your NGO</h2>
        <p>A preview of what the platform does. The full breakdown lives on the features page.</p>
      </div>

      <div className="hf-grid">
        <div className="hf-row hf-row--two">
          {cards.slice(0, 2).map((card) => (
            <FeatureCard key={card.feature.title} {...card} />
          ))}
        </div>
        <div className="hf-row hf-row--three">
          {cards.slice(2).map((card) => (
            <FeatureCard key={card.feature.title} {...card} />
          ))}
        </div>
      </div>

      <Link href="/features" className="hf-all-features">
        View All Features <ArrowRight size={17} aria-hidden="true" />
      </Link>
    </section>
  );
}
