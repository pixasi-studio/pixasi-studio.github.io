import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Maximize2, X } from "lucide-react";
import { BRAND } from "../brand";
import Section from "./Section";
import Plate from "./Plate";

const P = BRAND.plates;
type PlateItem = (typeof P.items)[number];

const EDITORIAL_SPANS = [
  "lg:col-span-7",
  "lg:col-span-5",
  "lg:col-span-5",
  "lg:col-span-7",
  "lg:col-span-6",
  "lg:col-span-6",
];

function formatIndex(n: number) {
  return String(n).padStart(2, "0");
}

function PlateCard({
  item,
  spanClass,
  featured,
  onOpen,
}: {
  item: PlateItem;
  spanClass: string;
  featured: boolean;
  onOpen: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const cardRef = useRef<HTMLButtonElement>(null);

  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "mouse") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (event.clientX - r.left) / r.width - 0.5;
    const py = (event.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateX(${(-py * 4.5).toFixed(2)}deg) rotateY(${(
      px * 5
    ).toFixed(2)}deg) translateY(-2px)`;
  };

  const resetTilt = () => {
    setHovered(false);
    if (cardRef.current) cardRef.current.style.transform = "";
  };

  return (
    <li className={spanClass}>
      <button
        ref={cardRef}
        type="button"
        onClick={onOpen}
        onPointerEnter={() => setHovered(true)}
        onPointerMove={onPointerMove}
        onPointerLeave={resetTilt}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        aria-label={`Inspect plate ${item.no}: ${item.t}`}
        className="plate-card-tilt group flex h-full w-full flex-col border border-white/[0.12] bg-ink text-left transition-[border-color,background-color,transform] duration-300 ease-out hover:border-crimson-bright hover:bg-ink-elevated"
      >
        <div
          className={`relative w-full overflow-hidden border-b border-white/10 ${
            featured ? "aspect-[4/3] lg:aspect-[16/9]" : "aspect-[4/3]"
          }`}
        >
          <Plate seed={item.seed} cat={item.cat} active={hovered} />
          <span className="plate-card-badge absolute left-3 top-3 border border-white/15 bg-ink-deep/85 px-2.5 py-1 font-inter text-[9px] font-medium tabular-nums uppercase tracking-[0.22em] text-paper backdrop-blur-sm">
            {item.no}
          </span>
          <span className="plate-card-badge absolute right-3 top-3 border border-white/15 bg-ink-deep/85 px-2.5 py-1 font-inter text-[9px] uppercase tracking-[0.22em] text-paper/85 backdrop-blur-sm">
            {item.format}
          </span>
          <span
            aria-hidden="true"
            className="plate-card-badge absolute bottom-3 right-3 inline-flex h-8 w-8 items-center justify-center border border-white/20 bg-ink-deep/85 text-paper opacity-0 transition-all duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </span>
        </div>

        <div className="flex flex-1 items-start justify-between gap-4 p-5 sm:p-6">
          <div>
            <p className="font-inter text-[10px] uppercase tracking-[0.25em] text-crimson-bright">
              {item.kind}
            </p>
            <h3 className="mt-1.5 font-podium text-lg font-extrabold uppercase tracking-wide text-paper transition-colors group-hover:text-white sm:text-xl">
              {item.t}
            </h3>
            <p className="mt-2.5 max-w-md font-inter text-xs leading-relaxed text-paper/75 sm:text-[13px]">
              {item.d}
            </p>
          </div>
          <ArrowUpRight
            className="mt-1 h-5 w-5 shrink-0 text-paper/45 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-crimson-bright"
            aria-hidden="true"
          />
        </div>
      </button>
    </li>
  );
}

export default function Plates() {
  const [filter, setFilter] = useState<string>("all");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const shown = P.items.filter((it) => filter === "all" || it.cat === filter);
  const selected =
    selectedIndex !== null && selectedIndex < shown.length ? shown[selectedIndex] : null;

  const dialogRef = useRef<HTMLDialogElement>(null);
  const filterBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState<{ left: number; width: number }>({ left: 0, width: 0 });

  const measurePill = useCallback(() => {
    const btn = filterBtnRefs.current[filter];
    if (!btn) return;
    setPill({ left: btn.offsetLeft, width: btn.offsetWidth });
  }, [filter]);

  useLayoutEffect(() => {
    measurePill();
  }, [measurePill]);

  useEffect(() => {
    window.addEventListener("resize", measurePill);
    return () => window.removeEventListener("resize", measurePill);
  }, [measurePill]);

  const openPlate = (idx: number) => {
    setSelectedIndex(idx);
    const dlg = dialogRef.current;
    if (dlg && !dlg.open) dlg.showModal();
  };

  const closePlate = () => {
    const dlg = dialogRef.current;
    if (dlg && dlg.open) dlg.close();
  };

  const stepPlate = useCallback(
    (delta: number) => {
      if (shown.length <= 1) return;
      setSelectedIndex((prev) => {
        if (prev === null) return 0;
        return (prev + delta + shown.length) % shown.length;
      });
    },
    [shown.length]
  );

  // Sync dialog close (Esc, light dismiss, close button) and fallback light dismiss for Safari
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;

    const onClose = () => {
      dlg.returnValue = "";
      setSelectedIndex(null);
    };
    dlg.addEventListener("close", onClose);

    // Fallback light dismiss where `closedby` is not yet supported
    let cleanupFallback: (() => void) | undefined;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const r = dlg.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e)) dlg.close();
      };
      dlg.addEventListener("pointerdown", onDown);
      dlg.addEventListener("pointerup", onUp);
      cleanupFallback = () => {
        dlg.removeEventListener("pointerdown", onDown);
        dlg.removeEventListener("pointerup", onUp);
      };
    }

    return () => {
      dlg.removeEventListener("close", onClose);
      cleanupFallback?.();
    };
  }, []);

  // Keyboard stepping inside the lightbox stays scoped to the filtered set
  useEffect(() => {
    if (selectedIndex === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        stepPlate(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepPlate(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedIndex, stepPlate]);

  return (
    <Section id="plates" index={P.index} eyebrow={P.eyebrow} surface="deep">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="font-podium text-[clamp(2rem,4.6vw,3.5rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.02em] text-white">
            {P.heading}
          </h2>
          <p className="mt-5 max-w-xl font-inter text-sm leading-relaxed text-paper/75 sm:text-base">
            {P.lead}
          </p>
        </div>

        {/* Discipline filter bar with sliding active indicator */}
        <div
          className="relative inline-flex w-fit flex-wrap border border-white/15 bg-ink p-1"
          role="group"
          aria-label="Filter plates by discipline"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 left-0 top-1 bg-crimson-bright transition-all duration-300 ease-out"
            style={{
              width: pill.width,
              transform: `translateX(${pill.left}px)`,
            }}
          />
          {P.filters.map((f) => {
            const on = filter === f.value;
            return (
              <button
                key={f.value}
                ref={(node) => {
                  filterBtnRefs.current[f.value] = node;
                }}
                type="button"
                onClick={() => {
                  setFilter(f.value);
                  setSelectedIndex(null);
                }}
                aria-pressed={on}
                className={`relative z-10 px-4 py-2 font-inter text-[10px] font-medium uppercase tracking-[0.2em] transition-colors duration-300 ${
                  on ? "text-white" : "text-paper/75 hover:text-white"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Editorial asymmetric grid on All (zero orphan rows); clean 2-up when filtered */}
      <ul
        className={`mt-12 grid gap-6 sm:grid-cols-2 lg:gap-7 ${
          filter === "all" ? "lg:grid-cols-12" : "lg:grid-cols-2"
        }`}
      >
        {shown.map((item, idx) => {
          const isAll = filter === "all";
          const spanClass = isAll ? EDITORIAL_SPANS[idx % EDITORIAL_SPANS.length] : "";
          const featured = isAll && (idx === 0 || idx === 3);
          return (
            <PlateCard
              key={item.no}
              item={item}
              spanClass={spanClass}
              featured={featured}
              onOpen={() => openPlate(idx)}
            />
          );
        })}
      </ul>

      {shown.length === 0 && (
        <p className="mt-12 font-inter text-sm text-paper/60">{P.empty}</p>
      )}

      {/* Native top-layer modal lightbox viewer */}
      <dialog
        ref={dialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="plate-dialog-title"
        className="plate-dialog"
      >
        {selected && (
          <div className="overflow-hidden border border-white/20 bg-ink-deep text-paper shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.12] px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3 font-inter text-[10px] uppercase tracking-[0.26em] text-paper/70">
                <span className="font-bold tabular-nums text-crimson-bright">
                  {formatIndex((selectedIndex ?? 0) + 1)} / {formatIndex(shown.length)}
                </span>
                <span aria-hidden="true" className="text-white/25">
                  ·
                </span>
                <span>{selected.kind}</span>
                <span aria-hidden="true" className="hidden text-white/25 sm:inline">
                  ·
                </span>
                <span className="hidden sm:inline">{selected.format}</span>
              </div>

              <button
                type="button"
                onClick={closePlate}
                aria-label="Close plate viewer"
                autoFocus
                className="inline-flex h-8 w-8 items-center justify-center border border-white/20 text-paper/80 transition-colors hover:border-white hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/[0.12] bg-ink">
              <Plate seed={selected.seed} cat={selected.cat} active />
              <span className="absolute left-4 top-4 border border-white/15 bg-ink-deep/85 px-2.5 py-1 font-inter text-[10px] font-medium tabular-nums uppercase tracking-[0.22em] text-paper">
                Plate {selected.no}
              </span>
            </div>

            <div className="flex flex-col gap-6 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7">
              <div className="max-w-lg">
                <h1
                  id="plate-dialog-title"
                  className="font-podium text-2xl font-extrabold uppercase tracking-tight text-white sm:text-3xl"
                >
                  {selected.t}
                </h1>
                <p className="mt-3 font-inter text-sm leading-relaxed text-paper/75">
                  {selected.d}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                <div className="flex items-center border border-white/15">
                  <button
                    type="button"
                    onClick={() => stepPlate(-1)}
                    disabled={shown.length <= 1}
                    aria-label="Previous plate"
                    className="inline-flex h-10 w-10 items-center justify-center text-paper/80 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-35"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span aria-hidden="true" className="h-5 w-px bg-white/15" />
                  <button
                    type="button"
                    onClick={() => stepPlate(1)}
                    disabled={shown.length <= 1}
                    aria-label="Next plate"
                    className="inline-flex h-10 w-10 items-center justify-center text-paper/80 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-35"
                  >
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <a
                  href={BRAND.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-fill btn-fill-light inline-flex h-10 items-center gap-2 border border-crimson-bright bg-crimson-bright px-5 font-inter text-[11px] font-medium uppercase tracking-[0.2em] text-white transition-colors hover:border-paper hover:text-ink-deep"
                >
                  Open on Instagram
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </Section>
  );
}
