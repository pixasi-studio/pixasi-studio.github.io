import { ArrowUp, ArrowUpRight } from "lucide-react";
import { BRAND } from "../brand";

const F = BRAND.footer;

export default function Footer() {
  return (
    <footer className="relative z-10 border-t border-white/10 bg-ink-deep px-6 py-16 sm:px-10 lg:px-16">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <a
              href="#top"
              className="group inline-flex items-center gap-3 font-podium text-2xl font-extrabold uppercase tracking-[0.06em] text-paper sm:text-3xl"
            >
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 rotate-45 bg-crimson-bright transition-transform duration-300 group-hover:rotate-90"
              />
              {BRAND.logo}
            </a>
            <p className="mt-2 font-inter text-[11px] uppercase tracking-[0.26em] text-paper/55">
              {BRAND.publication}
            </p>
            <p className="mt-4 max-w-xs font-inter text-sm leading-relaxed text-paper/75">
              {F.line}
            </p>
          </div>

          <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-3">
            {BRAND.links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="font-inter text-[11px] uppercase tracking-[0.2em] text-paper/70 transition-colors hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* The notebook remains its own self-contained page */}
          <a
            href={BRAND.notebook}
            className="group relative block max-w-xs border border-white/20 bg-ink p-5 transition-colors duration-300 hover:border-crimson-bright hover:bg-ink-elevated"
          >
            <span className="flex items-center justify-between gap-4 font-inter text-[11px] font-medium uppercase tracking-[0.2em] text-paper group-hover:text-white">
              <span>{F.notebook}</span>
              <ArrowUpRight
                className="h-4 w-4 text-crimson-bright transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
            <span className="mt-2.5 block font-inter text-xs leading-relaxed text-paper/70">
              {F.notebookNote}
            </span>
          </a>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/[0.12] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-inter text-[11px] uppercase tracking-[0.2em] text-paper/60">
            {BRAND.name} · {F.rights}
          </p>
          <a
            href="#top"
            className="group inline-flex items-center gap-2 font-inter text-[11px] uppercase tracking-[0.2em] text-paper/65 transition-colors hover:text-white"
          >
            {F.top}
            <ArrowUp
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </a>
        </div>
      </div>
    </footer>
  );
}
