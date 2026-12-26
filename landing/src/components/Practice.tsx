import { useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { BRAND } from "../brand";
import Section from "./Section";

const P = BRAND.practice;

export default function Practice() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <Section id="practice" index={P.index} eyebrow={P.eyebrow}>
      <div className="grid gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-16">
        <div className="lg:sticky lg:top-28">
          <h2 className="font-podium text-[clamp(2rem,4.6vw,3.5rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.02em] text-white">
            {P.heading}
          </h2>
          <p className="mt-7 font-inter text-base leading-relaxed text-paper sm:text-lg">
            {P.lead}
          </p>
          <div className="mt-6 space-y-4">
            {P.body.map((para) => (
              <p
                key={para}
                className="font-inter text-sm leading-relaxed text-paper/75 sm:text-base"
              >
                {para}
              </p>
            ))}
          </div>
        </div>

        {/* Facts accordion: smooth grid-template-rows reveal, one row pinned open at a time */}
        <dl className="border-t border-white/15">
          {P.facts.map((fact, i) => {
            const isOpen = open === i;
            const panelId = `practice-fact-${i}`;
            return (
              <div
                key={fact.k}
                className={`border-b border-white/15 transition-colors duration-300 ${
                  isOpen ? "bg-ink-elevated/60" : "hover:bg-white/[0.025]"
                }`}
              >
                <dt>
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className="group flex w-full items-center gap-4 px-3 py-5 text-left sm:px-4"
                  >
                    <span className="w-24 shrink-0 font-inter text-[10px] uppercase tracking-[0.25em] text-paper/60 transition-colors group-hover:text-paper/80 sm:w-28">
                      {fact.k}
                    </span>
                    <span className="flex-1 font-inter text-sm font-medium text-paper sm:text-base">
                      {fact.v}
                    </span>
                    <Plus
                      className={`h-4 w-4 shrink-0 text-crimson-bright transition-transform duration-300 ${
                        isOpen ? "rotate-45" : "group-hover:rotate-90"
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </dt>
                <dd
                  id={panelId}
                  className="accordion-panel"
                  data-open={isOpen ? "true" : "false"}
                  aria-hidden={!isOpen}
                >
                  <div className="accordion-inner">
                    <p className="px-3 pb-5 pl-3 font-inter text-sm leading-relaxed text-paper/75 sm:px-4 sm:pl-[8.5rem]">
                      {fact.d}{" "}
                      {"href" in fact && fact.href && (
                        <a
                          href={fact.href}
                          tabIndex={isOpen ? undefined : -1}
                          target={fact.href.startsWith("http") ? "_blank" : undefined}
                          rel={fact.href.startsWith("http") ? "noopener noreferrer" : undefined}
                          className="inline-flex items-center gap-1 whitespace-nowrap text-crimson-bright underline decoration-crimson-bright/60 underline-offset-4 transition-colors hover:text-white hover:decoration-white"
                        >
                          {fact.linkLabel}
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </p>
                  </div>
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    </Section>
  );
}
