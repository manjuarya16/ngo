import { CreditCard, GitBranch, HelpCircle, Layers, Rocket, Shield } from "lucide-react";

const categories = [
  { icon: HelpCircle, label: "General", count: 3 },
  { icon: Layers, label: "Features", count: 2 },
  { icon: Layers, label: "Modules", count: 2 },
  { icon: Shield, label: "Security", count: 2 },
  { icon: GitBranch, label: "Multi-Branch", count: 2 },
  { icon: CreditCard, label: "Pricing", count: 2 },
  { icon: Rocket, label: "Implementation", count: 2 },
];

export function FaqHeroDashboard() {
  return (
    <div className="about-laptop faq-laptop" aria-hidden="true">
      <img className="about-laptop-frame" src="/home/problem-laptop-2.png" alt="" />
      <div className="about-laptop-screen faq-laptop-screen">
        <aside className="about-laptop-sidebar">
          <b>
            NGO<em>Hive</em>
          </b>
          <span className="is-active">FAQ Overview</span>
          <span>Categories</span>
          <span>Questions</span>
          <span>Security</span>
          <span>Pricing</span>
          <span>Implementation</span>
        </aside>
        <div className="about-laptop-main faq-laptop-main">
          <div className="faq-laptop-heading">
            <div>
              <small>Help Centre</small>
              <b>Frequently Asked Questions</b>
            </div>
            <span>15 Q&amp;As</span>
          </div>
          <div className="faq-laptop-stats">
            {[
              { label: "Categories", value: "7" },
              { label: "Questions", value: "15" },
              { label: "Topics", value: "6" },
            ].map((stat) => (
              <div key={stat.label}>
                <b>{stat.value}</b>
                <small>{stat.label}</small>
              </div>
            ))}
          </div>
          <div className="faq-laptop-categories">
            <b className="faq-laptop-categories-heading">Categories</b>
            {categories.map((category) => {
              const Icon = category.icon;
              return (
                <div className="faq-laptop-category" key={category.label}>
                  <span className="faq-laptop-category-label">
                    <Icon aria-hidden="true" />
                    {category.label}
                  </span>
                  <span className="faq-laptop-track">
                    <i style={{ width: `${(category.count / 3) * 100}%` }} />
                  </span>
                  <b>{category.count}</b>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
