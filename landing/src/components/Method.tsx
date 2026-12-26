import { BRAND } from "../brand";
import Section from "./Section";

const M = BRAND.method;

export default function Method() {
  return (
    <Section id="method" index={M.index} eyebrow={M.eyebrow}>
      <h2 className="max-w-[16ch] font-podium text-[clamp(2rem,4.6vw,3.5rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.02em] text-white">
        {M.heading}
      </h2>
      <p className="mt-5 max-w-2xl font-inter text-sm leading-relaxed text-paper/75 sm:text-base">
        {M.lead}
      </p>

      <div className="mt-14 grid gap-px border border-white/[0.12] bg-white/[0.12] md:grid-cols-3">
        {M.items.map((item, i) => (
          <article
            key={item.idx}
            style={{ ["--stagger-delay" as string]: `${i * 110}ms` }}
            className="reveal-stagger group relative flex flex-col bg-ink p-7 transition-colors duration-300 hover:bg-ink-elevated lg:p-9"
          >
            {/* Subtle top hairline sweep on hover */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-crimson-bright transition-transform duration-500 ease-out group-hover:scale-x-100"
            />

            <div className="flex items-baseline justify-between">
              <span
                aria-hidden="true"
                className="font-podium text-5xl font-extrabold leading-none text-crimson-bright transition-colors duration-300 group-hover:text-white lg:text-6xl"
              >
                {item.idx}
              </span>
              <span
                aria-hidden="true"
                className="font-inter text-[10px] tabular-nums uppercase tracking-[0.26em] text-paper/40 transition-colors group-hover:text-paper/70"
              >
                0{i + 1} / 0{M.items.length}
              </span>
            </div>

            <h3 className="mt-6 font-podium text-xl font-extrabold uppercase tracking-wide text-white lg:text-2xl">
              {item.t}
            </h3>
            <p className="mt-4 flex-1 font-inter text-sm leading-relaxed text-paper/75">
              {item.d}
            </p>
            <ul className="mt-7 space-y-2.5 border-t border-white/[0.12] pt-5">
              {item.bullets.map((b) => (
                <li
                  key={b}
                  className="flex items-start gap-3 font-inter text-xs text-paper/75 transition-colors group-hover:text-paper/90"
                >
                  <span
                    aria-hidden="true"
                    className="mt-[6px] h-1 w-1 shrink-0 rotate-45 bg-crimson-bright"
                  />
                  {b}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </Section>
  );
}
