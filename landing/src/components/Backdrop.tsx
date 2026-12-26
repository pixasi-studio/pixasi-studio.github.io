import { useCallback, useEffect, useRef } from "react";

/**
 * The fullscreen backdrop.
 *
 * Drawn directly on <canvas> with zero network requests, no codec
 * fragility and no megabytes shipped. Everything static (field, scrims,
 * grain, vignette) is cached into two offscreen plates so each frame is
 * two blits, one drifting key light and the harmonograph trace. Renders
 * at 1 canvas pixel per CSS pixel for smooth phone frame rates.
 */

const FIELD_CORE = "#d61c3f";
const FIELD_MID = "#b5102e";
const FIELD_EDGE = "#820b1f";
const FIELD_DEEP = "#7d0b1d";
const LOOP_SECONDS = 44;
const NUDGE = 0.45;
const NARROW = 768;

interface Plates {
  w: number;
  h: number;
  under: HTMLCanvasElement;
  over: HTMLCanvasElement;
}

/** A tile of film grain, generated once and repeated. */
function grainTile() {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 128;
  const t = tile.getContext("2d");
  if (!t) return null;
  const img = t.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (Math.random() * 255) | 0;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 16;
  }
  t.putImageData(img, 0, 0);
  return tile;
}

/**
 * The two cached still layers: the field the light moves across, and
 * the contrast scrims / grain / vignette that sit above the drawing.
 */
function buildPlates(w: number, h: number): Plates | null {
  const narrow = w < NARROW;

  const under = document.createElement("canvas");
  under.width = w;
  under.height = h;
  const u = under.getContext("2d");
  if (!u) return null;

  u.fillStyle = FIELD_MID;
  u.fillRect(0, 0, w, h);

  const field = u.createRadialGradient(
    w * (narrow ? 0.78 : 0.66),
    h * 0.42,
    0,
    w * (narrow ? 0.78 : 0.66),
    h * 0.42,
    Math.max(w, h) * 0.88
  );
  field.addColorStop(0, FIELD_CORE);
  field.addColorStop(0.5, FIELD_MID);
  field.addColorStop(1, FIELD_EDGE);
  u.fillStyle = field;
  u.fillRect(0, 0, w, h);

  // Subtle deeper pooling in the lower-left behind the stats block
  const anchor = u.createRadialGradient(
    w * 0.14,
    h * 0.9,
    0,
    w * 0.14,
    h * 0.9,
    Math.max(w, h) * 0.62
  );
  anchor.addColorStop(0, "rgba(38, 3, 12, 0.34)");
  anchor.addColorStop(1, "rgba(38, 3, 12, 0)");
  u.fillStyle = anchor;
  u.fillRect(0, 0, w, h);

  const over = document.createElement("canvas");
  over.width = w;
  over.height = h;
  const o = over.getContext("2d");
  if (!o) return null;

  // Hold-back scrim behind copy for consistent WCAG AA contrast
  const scrim = o.createLinearGradient(0, 0, w, 0);
  if (narrow) {
    scrim.addColorStop(0, "rgba(22,2,8,0.44)");
    scrim.addColorStop(1, "rgba(22,2,8,0.32)");
  } else {
    scrim.addColorStop(0, "rgba(22,2,8,0.40)");
    scrim.addColorStop(0.48, "rgba(22,2,8,0.16)");
    scrim.addColorStop(1, "rgba(22,2,8,0)");
  }
  o.fillStyle = scrim;
  o.fillRect(0, 0, w, h);

  // Top band hold-back under the navbar
  const cap = o.createLinearGradient(0, 0, 0, 168);
  cap.addColorStop(0, "rgba(20,2,7,0.38)");
  cap.addColorStop(1, "rgba(20,2,7,0)");
  o.fillStyle = cap;
  o.fillRect(0, 0, w, 168);

  // Bottom hold-back under the stats row
  const foot = o.createLinearGradient(0, h * 0.56, 0, h);
  foot.addColorStop(0, "rgba(18,2,7,0)");
  foot.addColorStop(1, "rgba(16,1,6,0.28)");
  o.fillStyle = foot;
  o.fillRect(0, h * 0.56, w, h * 0.44);

  const tile = grainTile();
  const pattern = tile && o.createPattern(tile, "repeat");
  if (pattern) {
    o.fillStyle = pattern;
    o.fillRect(0, 0, w, h);
  }

  const v = o.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.52,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.86
  );
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(12,1,5,0.40)");
  o.fillStyle = v;
  o.fillRect(0, 0, w, h);

  return { w, h, under, over };
}

export default function Backdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const phase = useRef(0);
  const velocity = useRef(0);
  const scrollRatio = useRef(0);
  const plates = useRef<Plates | null>(null);
  const prevX = useRef<number | null>(null);
  const prevY = useRef<number | null>(null);
  const pointerTilt = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const raf = useRef(0);
  const lastDraw = useRef(0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = Math.round(canvas.clientWidth);
    const h = Math.round(canvas.clientHeight);
    if (!w || !h) return;

    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const x = canvas.getContext("2d");
    if (!x) return;

    const still = plates.current;
    if (!still || still.w !== w || still.h !== h) {
      plates.current = buildPlates(w, h);
    }
    if (!plates.current) return;

    const narrow = w < NARROW;
    const turn = phase.current * Math.PI * 2;
    const pOffset = pointerTilt.current;

    x.drawImage(plates.current.under, 0, 0);

    // Drifting warm key light biased slightly toward pointer
    const lx = w * (0.68 + 0.12 * Math.sin(turn)) + pOffset.x * 36;
    const ly = h * (0.30 + 0.11 * Math.cos(turn * 0.7)) + pOffset.y * 28;
    const key = x.createRadialGradient(lx, ly, 0, lx, ly, Math.max(w, h) * 0.76);
    key.addColorStop(0, "rgba(255,142,108,0.20)");
    key.addColorStop(0.38, "rgba(255,108,74,0.07)");
    key.addColorStop(1, "rgba(255,108,74,0)");
    x.fillStyle = key;
    x.fillRect(0, 0, w, h);

    // Harmonograph anchor with subtle scroll parallax
    const scrollLift = scrollRatio.current * (narrow ? 34 : 76);
    const cx = w * (narrow ? 0.82 : 0.73) + pOffset.x * (narrow ? 6 : 18);
    const cy = h * (narrow ? 0.78 : 0.50) + pOffset.y * (narrow ? 5 : 14) - scrollLift;
    const REACH = 1.5;
    const R = narrow
      ? Math.min(w, h) * 0.30
      : Math.min(Math.min(w, h) * 0.34, (w - cx - 28) / REACH, (h / 2 - 28) / REACH);
    const fade = narrow ? 0.42 : 1;

    x.save();
    x.translate(cx, cy);

    // Delicate architectural drafting reticle around the harmonograph on wide screens
    if (!narrow && R > 90) {
      const ringR = R * 1.18;
      x.strokeStyle = `rgba(255,232,226,${0.10 * fade})`;
      x.lineWidth = 1;
      x.beginPath();
      x.arc(0, 0, ringR, 0, Math.PI * 2);
      x.stroke();

      // Slowly counter-rotating tick marks
      x.save();
      x.rotate(-turn * 0.12);
      x.strokeStyle = `rgba(255,232,226,${0.16 * fade})`;
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        const inner = ringR - 6;
        const outer = ringR + 6;
        x.beginPath();
        x.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
        x.lineTo(Math.cos(ang) * outer, Math.sin(ang) * outer);
        x.stroke();
      }
      x.restore();

      // Fine inner crosshair
      x.strokeStyle = `rgba(255,232,226,${0.09 * fade})`;
      x.beginPath();
      x.moveTo(-10, 0);
      x.lineTo(10, 0);
      x.moveTo(0, -10);
      x.lineTo(0, 10);
      x.stroke();
    }

    const a1 = 2 + 0.05 * Math.sin(turn * 0.5);
    const a2 = 3 + 0.04 * Math.cos(turn * 0.33);
    const b1 = 3 + 0.05 * Math.cos(turn * 0.42);
    const b2 = 2 + 0.04 * Math.sin(turn * 0.27);
    const px = (i: number, phaseShift = 0) => {
      const s = i * 0.055;
      return (
        R * Math.sin(a1 * s + turn + phaseShift) * Math.exp(-0.0016 * i) +
        R * 0.46 * Math.sin(a2 * s) * Math.exp(-0.0024 * i)
      );
    };
    const py = (i: number, phaseShift = 0) => {
      const s = i * 0.055;
      return (
        R * Math.cos(b1 * s + phaseShift * 0.5) * Math.exp(-0.0016 * i) +
        R * 0.46 * Math.cos(b2 * s + 1.1) * Math.exp(-0.0024 * i)
      );
    };

    const step = narrow ? 3 : 2;
    const trace = (from: number, to: number, phaseShift = 0) => {
      x.beginPath();
      for (let i = from; i < to; i += step) {
        const X = px(i, phaseShift);
        const Y = py(i, phaseShift);
        i === from ? x.moveTo(X, Y) : x.lineTo(X, Y);
      }
      x.stroke();
    };

    x.lineJoin = "round";
    x.lineCap = "round";

    // Subtle secondary harmonic echo
    x.strokeStyle = `rgba(255,196,188,${0.09 * fade})`;
    x.lineWidth = 1;
    trace(0, 1400, 0.28);

    // Full underlying pass
    x.strokeStyle = `rgba(255,214,206,${0.17 * fade})`;
    x.lineWidth = 1;
    trace(0, 2000);

    // Primary crisp curve
    x.strokeStyle = `rgba(255,244,240,${0.26 * fade})`;
    x.lineWidth = 1.3;
    trace(0, 1500);

    // Glowing pen nib at the head of the trace
    const head = 1500;
    const hx = px(head - 1);
    const hy = py(head - 1);
    x.strokeStyle = `rgba(255,255,255,${0.92 * fade})`;
    x.lineWidth = 2;
    trace(head - 220, head);

    x.fillStyle = `rgba(255,255,255,${0.22 * fade})`;
    x.beginPath();
    x.arc(hx, hy, 7.5, 0, Math.PI * 2);
    x.fill();

    x.fillStyle = `rgba(255,255,255,${fade})`;
    x.beginPath();
    x.arc(hx, hy, 3, 0, Math.PI * 2);
    x.fill();

    x.restore();

    x.drawImage(plates.current.over, 0, 0);
  }, []);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = matchMedia("(pointer: coarse)");
    let onHero = true;
    let running = !reduce.matches;
    let last = performance.now();
    let dirty = true;

    const frame = (now: number) => {
      raf.current = requestAnimationFrame(frame);
      const dt = Math.min(now - last, 250);
      last = now;

      // Smooth pointer parallax easing & velocity decay
      const p = pointerTilt.current;
      const dpX = p.tx - p.x;
      const dpY = p.ty - p.y;
      if (Math.abs(dpX) > 0.001 || Math.abs(dpY) > 0.001) {
        p.x += dpX * 0.08;
        p.y += dpY * 0.08;
        dirty = true;
      }

      if (Math.abs(velocity.current) > 0.0001) {
        phase.current = (phase.current + velocity.current * (dt / 1000) + 1) % 1;
        velocity.current *= Math.pow(0.08, dt / 1000);
        dirty = true;
      }

      if (running && onHero && !document.hidden) {
        phase.current = (phase.current + dt / 1000 / LOOP_SECONDS) % 1;
        dirty = true;
      }

      if (!dirty) return;
      const minFrame = 1000 / (coarse.matches ? 15 : 24);
      if (now - lastDraw.current < minFrame) return;
      lastDraw.current = now;
      dirty = false;
      draw();
    };
    raf.current = requestAnimationFrame(frame);

    const nudge = (dx: number, dy: number) => {
      const amount = (dx / Math.max(1, innerWidth) + dy / Math.max(1, innerHeight)) * NUDGE;
      velocity.current = Math.max(-0.45, Math.min(0.45, velocity.current + amount * 0.45));
      dirty = true;
    };

    const onPointer = (event: PointerEvent) => {
      const p = pointerTilt.current;
      p.tx = (event.clientX / Math.max(1, innerWidth) - 0.5) * 2;
      p.ty = (event.clientY / Math.max(1, innerHeight) - 0.5) * 2;
      if (prevX.current === null || prevY.current === null) {
        prevX.current = event.clientX;
        prevY.current = event.clientY;
        return;
      }
      nudge(event.clientX - prevX.current, event.clientY - prevY.current);
      prevX.current = event.clientX;
      prevY.current = event.clientY;
    };

    const onScroll = () => {
      const wasOnHero = onHero;
      onHero = scrollY < innerHeight * 1.05;
      scrollRatio.current = Math.min(1, Math.max(0, scrollY / Math.max(1, innerHeight)));
      if (onHero) {
        nudge(0, 12);
        dirty = true;
      } else if (wasOnHero) {
        dirty = false;
      }
    };
    onScroll();

    const onResize = () => {
      dirty = true;
      lastDraw.current = 0;
    };

    const onMotion = () => {
      running = !reduce.matches;
      dirty = true;
    };

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    reduce.addEventListener("change", onMotion);
    return () => {
      cancelAnimationFrame(raf.current);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      reduce.removeEventListener("change", onMotion);
    };
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 -z-10 h-full w-full"
      style={{ backgroundColor: FIELD_DEEP }}
    />
  );
}
