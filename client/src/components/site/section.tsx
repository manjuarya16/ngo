import React from "react";
import { cn } from "../../lib/utils";
import { Reveal } from "./reveal";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: string;
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <Reveal
      className={cn(
        "max-w-3xl",
        align === "center" ? "mx-auto text-center" : "text-left",
        className,
      )}
    >
      {eyebrow ? (
        <span className="inline-flex items-center rounded-full border border-border bg-accent px-3 py-1 text-[15px] font-semibold tracking-wide text-accent-foreground uppercase">
          {eyebrow}
        </span>
      ) : null}
      <h2 className="mt-4 text-3xl leading-tight font-bold text-balance sm:text-4xl">{title}</h2>
      {description ? (
        <p className="mt-4 text-[17px] leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
    </Reveal>
  );
}

export function Section({
  children,
  className,
  id,
  tone = "default",
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
  tone?: "default" | "surface";
}) {
  return (
    <section
      id={id}
      className={cn(
        "py-10 sm:py-5",
        tone === "surface" && "border-y border-border bg-surface",
        className,
      )}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">{children}</div>
    </section>
  );
}

export function PageHero({
  eyebrow,
  title,
  description,
  children,
  visual,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: React.ReactNode;
  visual?: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden pt-32 pb-20 sm:pb-24 sm:pt-40">
      <div
        className="halo pointer-events-none absolute inset-x-0 top-0 h-[26rem]"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {visual ? (
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_45%]">
            <Reveal className="" style={{ "--reveal-x": "-24px" } as React.CSSProperties}>
              <span className="inline-flex items-center rounded-full border border-border bg-accent px-3 py-1 text-xs font-semibold tracking-wide text-accent-foreground uppercase">
                {eyebrow}
              </span>
              <h1 className="mt-5 text-4xl leading-[1.20] font-bold text-balance ">
                {title}
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
                {description}
              </p>
              {children ? <div className="mt-8">{children}</div> : null}
            </Reveal>
            <Reveal delay={150}>{visual}</Reveal>
          </div>
        ) : (
          <Reveal className="max-w-3xl">
            <span className="inline-flex items-center rounded-full border border-border bg-accent px-3 py-1 text-xs font-semibold tracking-wide text-accent-foreground uppercase">
              {eyebrow}
            </span>
            <h1 className="mt-5 text-4xl leading-[1.08] font-bold text-balance sm:text-5xl lg:text-[3.4rem]">
              {title}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
              {description}
            </p>
            {children ? <div className="mt-8">{children}</div> : null}
          </Reveal>
        )}
      </div>
    </section>
  );
}
