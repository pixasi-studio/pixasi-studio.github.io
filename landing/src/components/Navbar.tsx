import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { BRAND } from "../brand";
import { useCurrentSection } from "../hooks/useInView";

const IDS = BRAND.links.map((l) => l.href.slice(1));

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const active = useCurrentSection(IDS);

  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number; show: boolean }>({
    left: 0,
    width: 0,
    show: false,
  });

  const targetId = hovered ?? active;

  const measureIndicator = useCallback(() => {
    const nav = navRef.current;
    const el = targetId ? linkRefs.current[targetId] : null;
    if (!nav || !el) {
      setIndicator((prev) => (prev.show ? { ...prev, show: false } : prev));
      return;
    }
    const navRect = nav.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    setIndicator({
      left: elRect.left - navRect.left,
      width: elRect.width,
      show: true,
    });
  }, [targetId]);

  useLayoutEffect(() => {
    measureIndicator();
  }, [measureIndicator]);

  useEffect(() => {
    window.addEventListener("resize", measureIndicator);
    return () => window.removeEventListener("resize", measureIndicator);
  }, [measureIndicator]);

  /* Once the page begins to scroll, give the bar a translucent ground so
     nav links stay legible over the hero headline and every section below. */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 56);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Escape closes the mobile menu and locks scroll behind it.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const wordmark = "font-podium font-extrabold uppercase tracking-[0.06em] text-paper";

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 flex items-center justify-between px-6 transition-all duration-500 sm:px-10 lg:px-16 ${
          scrolled
            ? "border-b border-white/10 bg-ink-deep/85 py-4 backdrop-blur-md lg:py-4"
            : "border-b border-transparent py-5 lg:py-7"
        }`}
      >
        <a
          href="#top"
          className={`${wordmark} group flex items-center gap-3 text-lg sm:text-xl lg:text-2xl`}
        >
          <span
            aria-hidden="true"
            className="inline-block h-2 w-2 rotate-45 bg-crimson-bright transition-transform duration-300 group-hover:rotate-90"
          />
          <span>{BRAND.logo}</span>
        </a>

        <nav
          ref={navRef}
          aria-label="Primary"
          onMouseLeave={() => setHovered(null)}
          className="relative hidden items-center gap-8 font-inter text-xs uppercase tracking-[0.2em] md:flex lg:gap-10"
        >
          {BRAND.links.map((link) => {
            const id = link.href.slice(1);
            const on = active === id;
            return (
              <a
                key={link.label}
                ref={(node) => {
                  linkRefs.current[id] = node;
                }}
                href={link.href}
                aria-current={on ? "true" : undefined}
                onMouseEnter={() => setHovered(id)}
                onFocus={() => setHovered(id)}
                onBlur={() => setHovered(null)}
                className={`relative py-1.5 transition-colors duration-300 hover:text-white ${
                  on ? "text-white" : "text-paper/80"
                }`}
              >
                {link.label}
              </a>
            );
          })}
          {/* One mark that physically glides between items */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-[1.5px] bg-crimson-bright transition-all duration-300 ease-out"
            style={{
              width: indicator.width,
              transform: `translateX(${indicator.left}px)`,
              opacity: indicator.show ? 1 : 0,
            }}
          />
        </nav>

        <a
          href={BRAND.cta.href}
          className="btn-fill btn-fill-crimson group hidden items-center gap-2 border border-white/30 px-5 py-2.5 font-inter text-[11px] uppercase tracking-[0.2em] text-white transition-colors duration-300 hover:border-crimson-bright md:flex lg:px-6 lg:py-3"
        >
          {BRAND.cta.label}
          <ArrowUpRight
            className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </a>

        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          className="flex flex-col items-end space-y-1.5 p-1 md:hidden"
        >
          <span className="block h-0.5 w-6 bg-paper" />
          <span className="block h-0.5 w-6 bg-paper" />
          <span className="block h-0.5 w-4 bg-crimson-bright" />
        </button>
      </header>

      <div
        className={`fixed inset-0 z-50 bg-ink-deep/95 backdrop-blur-md transition-all duration-500 md:hidden ${
          menuOpen ? "visible opacity-100" : "invisible opacity-0"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5 sm:px-10">
          <span className={`${wordmark} flex items-center gap-3 text-lg sm:text-xl`}>
            <span aria-hidden="true" className="inline-block h-2 w-2 rotate-45 bg-crimson-bright" />
            {BRAND.logo}
          </span>
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
            className="p-1 text-paper transition-colors hover:text-crimson-bright"
          >
            <X className="h-7 w-7" aria-hidden="true" />
          </button>
        </div>

        <div className="flex h-[calc(100%-4.75rem)] flex-col px-6 pb-6 sm:px-10">
          <div className="my-auto flex flex-col gap-5">
            {BRAND.links.map((link, i) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="flex items-baseline gap-4 font-podium text-4xl font-extrabold uppercase tracking-tight text-paper transition-colors hover:text-crimson-bright sm:text-5xl"
                style={{
                  opacity: menuOpen ? 1 : 0,
                  transform: menuOpen ? "translateY(0)" : "translateY(18px)",
                  transition:
                    "opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1), transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), color 0.2s ease",
                  transitionDelay: `${i * 65 + 80}ms`,
                }}
              >
                <span className="font-inter text-xs font-semibold tabular-nums tracking-[0.2em] text-crimson-bright">
                  0{i + 1}
                </span>
                {link.label}
              </a>
            ))}

            <a
              href={BRAND.cta.href}
              onClick={() => setMenuOpen(false)}
              className="mt-5 inline-flex w-fit items-center gap-2 border border-white/30 bg-crimson px-6 py-3.5 font-inter text-xs uppercase tracking-[0.2em] text-white"
              style={{
                opacity: menuOpen ? 1 : 0,
                transform: menuOpen ? "translateY(0)" : "translateY(18px)",
                transition:
                  "opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1), transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)",
                transitionDelay: `${BRAND.links.length * 65 + 100}ms`,
              }}
            >
              {BRAND.cta.label}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>

            <p
              className="font-inter text-xs uppercase tracking-[0.2em] text-paper/70"
              style={{
                opacity: menuOpen ? 1 : 0,
                transition: "opacity 0.5s ease",
                transitionDelay: `${BRAND.links.length * 65 + 160}ms`,
              }}
            >
              {BRAND.email}
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-white/15 pt-5 font-inter text-[10px] uppercase tracking-[0.2em] text-paper/60">
            <span>{BRAND.menuFoot}</span>
            <span className="tabular-nums">&copy; {new Date().getFullYear()}</span>
          </div>
        </div>
      </div>
    </>
  );
}
