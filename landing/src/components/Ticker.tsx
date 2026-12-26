import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { BRAND } from "../brand";

/**
 * The band under the hero. The list is rendered twice and the strip is
 * translated by exactly half its width, so the loop closes seamlessly.
 * Includes hover pause and an explicit Pause/Play button for WCAG 2.2.2.
 */
export default function Ticker() {
  const [paused, setPaused] = useState(false);
  const run = [...BRAND.ticker, ...BRAND.ticker];

  return (
    <div className="ticker-wrap relative z-10 flex items-center overflow-hidden border-y border-white/10 bg-ink-deep py-4 sm:py-5">
      <div className="flex-1 overflow-hidden" aria-hidden="true">
        <div
          className="animate-ticker flex w-max items-center"
          data-paused={paused ? "true" : "false"}
        >
          {run.map((word, i) => (
            <span key={i} className="flex items-center">
              <span className="whitespace-nowrap px-6 font-podium text-lg font-extrabold uppercase tracking-[0.08em] text-paper sm:px-9 sm:text-2xl">
                {word}
              </span>
              <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-crimson-bright" />
            </span>
          ))}
        </div>
      </div>

      <div className="relative z-10 flex shrink-0 items-center bg-ink-deep pl-4 pr-4 sm:pl-6 sm:pr-6">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Resume marquee" : "Pause marquee"}
          className="inline-flex h-8 w-8 items-center justify-center border border-white/15 bg-ink-deep text-paper/75 transition-colors hover:border-white/40 hover:text-white"
        >
          {paused ? (
            <Play className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Pause className="h-3 w-3" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
