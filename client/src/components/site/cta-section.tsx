import React from "react";
import { Link } from "./next-compat";
import { ArrowRight } from "lucide-react";
import { Reveal } from "./reveal";

export function CtaSection() {
  return (
    <section className="px-4 py-18 sm:px-6 sm:py-24 lg:px-8">
      <Reveal className="mx-auto max-w-7xl">
        <div className="brand-gradient relative overflow-hidden rounded-3xl px-6 py-14 text-center shadow-lift sm:px-12 sm:py-20">
          <div
            className="pointer-events-none absolute inset-0 rounded-3xl backdrop-blur-2xl"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-3xl text-brand-foreground">
            <h2 className="text-3xl leading-tight font-bold text-balance sm:text-4xl">
              Ready to Bring Your NGO Operations Into One Platform?
            </h2>
            <p className="mt-4 text-base leading-relaxed opacity-90">
              See how the Ngo Hive Management System can simplify your operations, improve
              visibility and help your team focus more on impact.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/book-a-demo"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-background px-6 py-3.5 text-sm font-semibold text-foreground shadow-soft transition-transform hover:-translate-y-0.5"
              >
                Talk to sales <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="tel:+918956308346"
                className="inline-flex items-center justify-center rounded-xl border border-white/40 px-6 py-3.5 text-sm font-semibold text-brand-foreground transition-colors hover:bg-white/15"
              >
                Talk to Our Team
              </a>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
