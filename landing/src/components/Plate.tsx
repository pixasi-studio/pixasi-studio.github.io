import { useCallback, useEffect, useRef } from "react";

/**
 * One plate, drawn rather than photographed — the same drafting language
 * as the backdrop and the notebook. Static by default (zero idle frame
 * cost across six cards); animates gently only when `active` is true
 * (hover, focus, or enlarged inside the lightbox dialog) and motion is allowed.
 */

const GROUND = "#110308";
const RULE = "rgba(247,242,238,0.075)";
const RULE_MAJOR = "rgba(247,242,238,0.13)";
const INK = "247,236,232";
const HOT = "230,45,77";

/** mulberry32 — deterministic pseudo-random generator per plate seed. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Props {
  seed: number;
  cat: string;
  active?: boolean;
}

export default function Plate({ seed, cat, active = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef(0);

  const draw = useCallback(
    (phase: number) => {
      const cv = ref.current;
      if (!cv) return;
      const w = Math.round(cv.clientWidth);
      const h = Math.round(cv.clientHeight);
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(w * dpr);
      const targetH = Math.round(h * dpr);
      if (cv.width !== targetW || cv.height !== targetH) {
        cv.width = targetW;
        cv.height = targetH;
      }
      const x = cv.getContext("2d");
      if (!x) return;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);

      const r = rng(seed);

      // Deep ink ground with subtle warm vignette
      x.fillStyle = GROUND;
      x.fillRect(0, 0, w, h);
      const glow = x.createRadialGradient(
        w * (0.5 + 0.14 * Math.sin(phase)),
        h * 0.5,
        0,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.72
      );
      glow.addColorStop(0, active ? "rgba(198,17,48,0.18)" : "rgba(198,17,48,0.09)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = glow;
      x.fillRect(0, 0, w, h);

      // Ruled drafting grid with every 4th rule slightly brighter
      const g = Math.max(16, Math.round(w / 16));
      x.lineWidth = 1;
      for (let i = g, idx = 1; i < w; i += g, idx++) {
        x.strokeStyle = idx % 4 === 0 ? RULE_MAJOR : RULE;
        x.beginPath();
        x.moveTo(i + 0.5, 0);
        x.lineTo(i + 0.5, h);
        x.stroke();
      }
      for (let i = g, idx = 1; i < h; i += g, idx++) {
        x.strokeStyle = idx % 4 === 0 ? RULE_MAJOR : RULE;
        x.beginPath();
        x.moveTo(0, i + 0.5);
        x.lineTo(w, i + 0.5);
        x.stroke();
      }

      x.save();
      x.lineJoin = "round";
      x.lineCap = "round";

      if (cat === "film") {
        // Timecode ruler along top band
        const rulerY = h * 0.16;
        x.strokeStyle = `rgba(${INK},0.22)`;
        x.lineWidth = 1;
        x.beginPath();
        x.moveTo(w * 0.05, rulerY);
        x.lineTo(w * 0.95, rulerY);
        x.stroke();
        for (let i = 0; i <= 24; i++) {
          const tx = w * (0.05 + (i / 24) * 0.9);
          const tall = i % 4 === 0 ? 7 : 3.5;
          x.beginPath();
          x.moveTo(tx, rulerY - tall);
          x.lineTo(tx, rulerY);
          x.stroke();
        }

        // Clip blocks on edit track
        for (let i = 0; i < 6; i++) {
          const bw = w * (0.06 + r() * 0.11);
          const bx = w * (0.06 + r() * 0.78);
          x.fillStyle = `rgba(${INK},${i % 2 === 0 ? 0.14 : 0.09})`;
          x.fillRect(bx, h * 0.21, bw, h * 0.065);
          x.strokeStyle = `rgba(${INK},0.22)`;
          x.strokeRect(bx + 0.5, h * 0.21 + 0.5, bw - 1, h * 0.065 - 1);
        }

        // Stereo waveform envelope
        const mid = h * 0.59;
        const amp = h * 0.24;
        const shift = phase * 2.2;
        x.fillStyle = `rgba(${INK},0.08)`;
        x.beginPath();
        for (let i = 0; i <= w; i += 3) {
          const t = i / w;
          const a =
            Math.abs(
              Math.sin(t * 10 + seed + shift * 0.2) * 0.45 +
                Math.sin(t * 25 + seed * 1.6) * 0.32 +
                Math.sin(t * 47 + seed * 0.5) * 0.22
            ) * 0.9;
          const y = mid - a * amp;
          i ? x.lineTo(i, y) : x.moveTo(i, y);
        }
        for (let i = w; i >= 0; i -= 3) {
          const t = i / w;
          const a =
            Math.abs(
              Math.sin(t * 10 + seed + shift * 0.2) * 0.45 +
                Math.sin(t * 25 + seed * 1.6) * 0.32 +
                Math.sin(t * 47 + seed * 0.5) * 0.22
            ) * 0.65;
          x.lineTo(i, mid + a * amp);
        }
        x.closePath();
        x.fill();

        x.strokeStyle = `rgba(${INK},0.62)`;
        x.lineWidth = 1.4;
        x.beginPath();
        for (let i = 0; i <= w; i += 2) {
          const t = i / w;
          const a =
            Math.sin(t * 10 + seed + shift * 0.2) * 0.45 +
            Math.sin(t * 25 + seed * 1.6) * 0.32 +
            Math.sin(t * 47 + seed * 0.5) * 0.18;
          const y = mid - a * amp;
          i ? x.lineTo(i, y) : x.moveTo(i, y);
        }
        x.stroke();

        // Center baseline
        x.strokeStyle = `rgba(${INK},0.16)`;
        x.lineWidth = 1;
        x.beginPath();
        x.moveTo(0, mid);
        x.lineTo(w, mid);
        x.stroke();

        // Crimson playhead / cut line
        const baseCut = 0.44 + r() * 0.22;
        const cut = w * (baseCut + Math.sin(phase * 0.6) * (active ? 0.08 : 0));
        x.strokeStyle = `rgba(${HOT},0.95)`;
        x.lineWidth = 2;
        x.beginPath();
        x.moveTo(cut, h * 0.14);
        x.lineTo(cut, h * 0.88);
        x.stroke();

        // Diamond handle at playhead head
        x.fillStyle = `rgb(${HOT})`;
        x.beginPath();
        x.moveTo(cut, h * 0.12 - 5);
        x.lineTo(cut + 5, h * 0.12);
        x.lineTo(cut, h * 0.12 + 5);
        x.lineTo(cut - 5, h * 0.12);
        x.closePath();
        x.fill();
      } else if (cat === "motion") {
        const cx = w / 2;
        const cy = h * 0.52;
        const R = Math.min(w, h) * 0.36;
        const a1 = 2 + r() * 0.09 + 0.04 * Math.sin(phase * 0.7);
        const a2 = 3 + r() * 0.06;
        const b1 = 3 + r() * 0.09 + 0.04 * Math.cos(phase * 0.55);
        const ph = r() * Math.PI * 2 + phase * 0.6;

        x.translate(cx, cy);

        // Subtle drafting circle & axis
        x.strokeStyle = `rgba(${INK},0.12)`;
        x.lineWidth = 1;
        x.beginPath();
        x.arc(0, 0, R * 1.12, 0, Math.PI * 2);
        x.stroke();
        x.beginPath();
        x.moveTo(-8, 0);
        x.lineTo(8, 0);
        x.moveTo(0, -8);
        x.lineTo(0, 8);
        x.stroke();

        const px = (i: number, shift = 0) =>
          R * 0.72 * Math.sin(a1 * i * 0.055 + ph + shift) * Math.exp(-0.0019 * i) +
          R * 0.32 * Math.sin(a2 * i * 0.055) * Math.exp(-0.0024 * i);
        const py = (i: number, shift = 0) =>
          R * 0.78 * Math.cos(b1 * i * 0.055 + shift * 0.4) * Math.exp(-0.0019 * i) +
          R * 0.28 * Math.cos(2 * i * 0.055 + 1.1) * Math.exp(-0.0024 * i);

        // Echo curve
        x.strokeStyle = `rgba(${HOT},0.22)`;
        x.lineWidth = 1;
        x.beginPath();
        for (let i = 0; i < 1200; i += 3) {
          i ? x.lineTo(px(i, 0.35), py(i, 0.35)) : x.moveTo(px(i, 0.35), py(i, 0.35));
        }
        x.stroke();

        // Main wound-down curve
        x.strokeStyle = `rgba(${INK},0.56)`;
        x.lineWidth = 1.3;
        x.beginPath();
        for (let i = 0; i < 1500; i += 3) {
          i ? x.lineTo(px(i), py(i)) : x.moveTo(px(i), py(i));
        }
        x.stroke();

        // Glowing hot tail + pen nib
        x.strokeStyle = `rgba(${HOT},0.92)`;
        x.lineWidth = 1.8;
        x.beginPath();
        for (let i = 1320; i < 1500; i += 3) {
          i === 1320 ? x.moveTo(px(i), py(i)) : x.lineTo(px(i), py(i));
        }
        x.stroke();

        const ex = px(1499);
        const ey = py(1499);
        x.fillStyle = `rgba(${HOT},0.28)`;
        x.beginPath();
        x.arc(ex, ey, 7, 0, Math.PI * 2);
        x.fill();
        x.fillStyle = `rgb(${HOT})`;
        x.beginPath();
        x.arc(ex, ey, 3, 0, Math.PI * 2);
        x.fill();
        x.translate(-cx, -cy);
      } else {
        // Creative tech: structured render queue matrix with live cell progress
        const cols = 8;
        const rows = 4;
        const padX = Math.min(w, h) * 0.14;
        const padY = Math.min(w, h) * 0.18;
        const cw = (w - padX * 2) / cols;
        const ch = (h - padY * 2) / rows;
        const total = cols * rows;
        const doneBase = 14 + Math.floor(r() * 9);
        const progress = (0.32 + r() * 0.45 + (active ? (Math.sin(phase * 1.4) + 1) * 0.22 : 0)) % 1;

        for (let i = 0; i < total; i++) {
          const cxx = padX + (i % cols) * cw;
          const cyy = padY + Math.floor(i / cols) * ch;
          const bx = cxx + 2.5;
          const by = cyy + 2.5;
          const bw = cw - 5;
          const bh = ch - 5;

          if (i < doneBase) {
            const shade = 0.22 + ((i * 7 + seed) % 5) * 0.035;
            x.fillStyle = `rgba(${INK},${shade})`;
            x.fillRect(bx, by, bw, bh);
            x.fillStyle = `rgba(${INK},0.55)`;
            x.fillRect(bx, by, bw, 2);
          } else if (i === doneBase) {
            x.fillStyle = `rgba(${HOT},0.16)`;
            x.fillRect(bx, by, bw, bh);
            x.fillStyle = `rgba(${HOT},0.92)`;
            x.fillRect(bx, by, bw * Math.max(0.12, progress), bh);
            x.strokeStyle = `rgba(${HOT},0.95)`;
            x.lineWidth = 1.25;
            x.strokeRect(bx, by, bw, bh);
          } else {
            x.strokeStyle = `rgba(${INK},0.18)`;
            x.lineWidth = 1;
            x.strokeRect(bx, by, bw, bh);
          }
        }

        // Bottom overall progress hairline
        const barY = h - padY * 0.55;
        const barW = w - padX * 2;
        const overall = (doneBase + progress) / total;
        x.fillStyle = `rgba(${INK},0.16)`;
        x.fillRect(padX, barY, barW, 2);
        x.fillStyle = `rgba(${HOT},0.95)`;
        x.fillRect(padX, barY, barW * overall, 2);
      }

      x.restore();

      // Corner registration brackets matching the notebook's plates
      x.strokeStyle = `rgba(${INK},0.35)`;
      x.lineWidth = 1;
      const m = 12;
      const k = 9;
      x.beginPath();
      // bottom-left
      x.moveTo(m, h - m - k);
      x.lineTo(m, h - m);
      x.lineTo(m + k, h - m);
      // top-right
      x.moveTo(w - m - k, m);
      x.lineTo(w - m, m);
      x.lineTo(w - m, m + k);
      x.stroke();

      // Subtle deterministic film grain
      x.save();
      x.globalAlpha = 0.045;
      x.fillStyle = "#fff";
      const count = Math.min(900, Math.floor((w * h) / 480));
      for (let i = 0; i < count; i++) {
        x.fillRect((r() * w) | 0, (r() * h) | 0, 1, 1);
      }
      x.restore();
    },
    [seed, cat, active]
  );

  useEffect(() => {
    draw(phaseRef.current);
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => draw(phaseRef.current))
        : null;
    if (ro && ref.current) {
      ro.observe(ref.current);
    } else {
      const onResize = () => draw(phaseRef.current);
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }
    return () => ro?.disconnect();
  }, [draw]);

  useEffect(() => {
    if (!active) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      phaseRef.current += dt * 0.0011;
      draw(phaseRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, draw]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="block h-full w-full"
      style={{ backgroundColor: GROUND }}
    />
  );
}
