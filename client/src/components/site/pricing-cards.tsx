import React from "react";
import { Link } from "./next-compat";
import { ArrowRight, Check, Star } from "lucide-react";
import { Reveal } from "./reveal";
import { plans } from "../../lib/site-data";
import { cn } from "../../lib/utils";

type PlanItem = {
  name: string;
  audience: string;
  price?: string;
  period?: string;
  description: string;
  features: string[];
  cta: string;
  popular: boolean;
};

export function PricingCards() {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {(plans as PlanItem[]).map((plan, i) => (
        <Reveal key={plan.name} delay={i * 70} className="h-full">
          <article
            className={cn(
              "surface-card relative flex h-full flex-col rounded-2xl p-7",
              plan.popular && "border-brand/60 shadow-lift lg:-mt-4 lg:pb-11",
            )}
          >
            {plan.popular ? (
              <span className="brand-gradient absolute -top-3 left-7 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.7rem] font-semibold text-brand-foreground">
                <Star className="h-3 w-3" aria-hidden="true" /> Most Popular
              </span>
            ) : null}
            <h3 className="font-display text-lg font-bold">{plan.name}</h3>
            <p className="mt-1 text-[15px] text-muted-foreground">{plan.audience}</p>
            {plan.price ? (
              <p className="mt-5 font-display text-4xl font-bold">
                {plan.price}
                {plan.period ? (
                  <span className="text-base font-medium text-muted-foreground">{plan.period}</span>
                ) : null}
              </p>
            ) : null}
            <p className="mt-3 text-[16px] leading-relaxed text-muted-foreground">
              {plan.description}
            </p>
            <ul className="mt-6 space-y-2.5">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-[16px]">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            {plan.cta === "Talk to Our Team" ? (
              <a
                href="tel:+918956308346"
                className={cn(
                  "mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-[16px] font-semibold transition-transform hover:-translate-y-0.5",
                  "border border-border bg-card hover:bg-accent",
                )}
              >
                {plan.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : (
              <Link
                href="/book-a-demo"
                className={cn(
                  "mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-[16px] font-semibold transition-transform hover:-translate-y-0.5",
                  plan.popular
                    ? "brand-gradient text-brand-foreground shadow-soft"
                    : "border border-border bg-card hover:bg-accent",
                )}
              >
                {plan.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </article>
        </Reveal>
      ))}
    </div>
  );
}
