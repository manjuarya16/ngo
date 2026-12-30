import { ArrowRight } from "lucide-react";
import { Link } from "../../components/site/next-compat";
import { Reveal } from "../../components/site/reveal";
import { modules } from "../../lib/site-data";
import { getModuleSlug } from "./module-utils";

export function ModulesList() {
  return (
    <div className="modules-directory-grid">
      {modules.map((module, index) => {
        const Icon = module.icon;

        return (
          <Reveal className="modules-directory-card-reveal" key={module.title} delay={(index % 5) * 80}>
            <Link
              href={`/modules/${getModuleSlug(module.title)}`}
              className={`modules-directory-card${index === 0 ? " is-selected" : ""}`}
              aria-label={`View ${module.title} details`}
            >
              <span className="modules-directory-icon">
                <Icon aria-hidden="true" />
              </span>
              <span className="modules-directory-card-title">
                {index + 1}. {module.title}
              </span>
              <span className="modules-directory-card-rule" aria-hidden="true" />
              <span className="modules-directory-card-summary">{module.summary}</span>
              <span className="modules-directory-card-arrow" aria-hidden="true">
                <ArrowRight />
              </span>
            </Link>
          </Reveal>
        );
      })}
    </div>
  );
}
