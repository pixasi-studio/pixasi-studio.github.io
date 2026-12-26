import { useEffect, useRef } from "react";
import { ArrowUpRight, Award, Crown } from "lucide-react";
import { BRAND } from "../brand";

const H = BRAND.hero;

export default function Hero() {
  const innerRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);

  /* Subtle compositor-only scroll parallax as the hero leaves view. */
  useEffect(() => {
    const el = innerRef.current;
    const cue = cueRef.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const y = Math.min(window.scrollY, window.innerHeight);
      const t = y / Math.max(1, window.innerHeight);
      el.style.transform = `translate3d(0, ${t * 32}px, 0)`;
      el.style.opacity = `${Math.max(0.2, 1 - t * 0.85)}`;
      if (cue) {
        const cueOpacity = Math.max(0, 1 - t * 6.5);
        cue.style.opacity = `${cueOpacity}`;
        cue.style.pointerEvents = cueOpacity < 0.1 ? "none" : "";
      }
    };

    const onScroll = () => {
      if (reduce.matches) {
        el.style.transform = "";
        el.style.opacity = "";
        if (cue) {
          cue.style.opacity = "";
          cue.style.pointerEvents = "";
        }
        return;
      }
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section
      id="top"
      className="relative z-10 flex min-h-[100svh] flex-col justify-center overflow-hidden px-6 pb-20 pt-28 sm:px-10 sm:pb-28 lg:px-16 lg:pt-32"
    >
      <div ref={innerRef} className="max-w-7xl will-change-transform">
        {/* Eyebrow tagline */}
        <div className="animate-fade-up mb-6 flex items-center gap-3 lg:mb-8">
          <Crown className="h-4 w-4 shrink-0 text-paper/80" aria-hidden="true" />
          <p className="font-inter text-[11px] uppercase tracking-[0.32em] text-paper/85 sm:text-xs">
            {H.tagline}
          </p>
          <span className="hidden h-px w-10 bg-paper/30 sm:inline-block" aria-hidden="true" />
          <span className="hidden font-inter text-[10px] uppercase tracking-[0.26em] text-paper/70 sm:inline">
            {BRAND.publication}
          </span>
        </div>

        {/* Masked display headline */}
        <h1 className="font-podium font-extrabold uppercase leading-[0.9] tracking-[-0.03em] text-white">
          {H.heading.map((line, i) => (
            <span key={line} className="block overflow-hidden pb-[0.04em]">
              <span
                className="hero-line-inner block text-[clamp(3rem,8.4vw,7.4rem)]"
                style={{ ["--hero-delay" as string]: `${0.08 + i * 0.1}s` }}
              >
                {line}
              </span>
            </span>
          ))}
        </h1>

        {/* Subtext */}
        <p className="animate-fade-up-delay-2 mt-7 max-w-md font-inter text-sm leading-relaxed text-paper/85 sm:text-base lg:mt-9">
          {H.subtextLine1}
          <br />
          {H.subtextLine2}{" "}
          <strong className="font-semibold text-white">{H.subtextStrong}</strong>
        </p>

        {/* Actions */}
        <div className="animate-fade-up-delay-3 mt-8 flex flex-wrap items-center gap-4 sm:gap-6 lg:mt-10">
          <a
            href={H.action.href}
            className="btn-fill btn-fill-light group inline-flex items-center gap-2.5 border border-white/25 bg-ink-deep px-6 py-3.5 font-inter text-[11px] uppercase tracking-[0.22em] text-white shadow-2xl transition-colors duration-300 hover:border-paper hover:text-ink-deep sm:px-8 sm:py-4 sm:text-xs"
          >
            {H.action.label}
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </a>

          <a
            href={BRAND.notebook}
            className="group inline-flex items-center gap-2 border-b border-paper/40 pb-1 font-inter text-[11px] uppercase tracking-[0.22em] text-paper/90 transition-colors duration-300 hover:border-white hover:text-white"
          >
            {BRAND.footer.notebook}
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </a>

          <div className="hidden items-center gap-3 border-l border-paper/25 pl-6 lg:flex">
            <Award className="h-7 w-7 shrink-0 text-paper/75" aria-hidden="true" />
            <p className="font-inter text-[11px] uppercase leading-snug tracking-[0.18em] text-paper/80">
              {H.badge[0]}
              <br />
              {H.badge[1]}
            </p>
          </div>
        </div>

        {/* Hairline-topped facts row */}
        <dl className="animate-fade-up-delay-4 mt-10 grid max-w-2xl grid-cols-3 gap-5 border-t border-paper/25 pt-6 sm:mt-12 sm:gap-10 lg:mt-14">
          {H.stats.map((stat) => (
            <div key={stat.label}>
              <dt className="sr-only">{stat.label}</dt>
              <dd>
                <span className="block font-podium text-2xl font-extrabold tabular-nums tracking-tight text-white sm:text-4xl lg:text-5xl">
                  {stat.value}
                </span>
                <span
                  aria-hidden="true"
                  className="mt-1.5 block font-inter text-[9px] uppercase tracking-[0.18em] text-paper/80 sm:text-[11px]"
                >
                  {stat.label}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Scroll cue — wrapped so the scroll fade opacity is never overridden by the fade-in animation's fill-mode */}
      <div
        ref={cueRef}
        className="absolute bottom-6 left-6 hidden sm:left-10 sm:block lg:left-16"
      >
        <a
          href="#practice"
          className="animate-fade-in-delay flex items-center gap-3 font-inter text-[10px] uppercase tracking-[0.3em] text-paper/80 transition-colors hover:text-white"
        >
          <span className="scroll-cue-line block h-8 w-px bg-paper/60" aria-hidden="true" />
          {H.scrollCue}
        </a>
      </div>
    </section>
  );
}
