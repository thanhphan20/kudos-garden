"use client";

import { useEffect, useRef, type RefObject } from "react";
import styles from "./garden-welcome.module.css";

const vineInk = "#293d86";
const veinInk = "#f4efe6";
const roseInk = ["#e34b3c", "#c63d3c", "#da564a"];

// Column, root edge, end offset, bend, and tip for each letter's vines.
const letterVines = [
  [[0.24, 1, -0.47, -0.54, 0.25, "rose"], [0.33, -1, -1.03, -0.18, -0.38, "curl"], [0.76, -1, 0.42, 0.48, 0.61, "leaves"]],
  [[0.21, -1, -0.41, 0.39, 0.41, "curl"], [0.55, 1, 0.11, -0.70, -0.29, "leaves"], [0.72, 1, 0.55, -0.25, 0.39, "rose"]],
  [[0.22, 1, -0.34, -0.47, -0.09, "rose"], [0.68, -1, 0.72, 0.38, 0.59, "leaves"], [0.84, 1, 0.71, 0.04, -0.45, "curl"]],
  [[0.26, -1, -0.35, -0.31, 0.34, "rose"], [0.52, 1, 0.56, -0.58, 0.13, "leaves"], [0.74, -1, 0.75, -0.10, -0.43, "curl"]],
] as const;
const smallVines = [
  [0.36, -1, -0.60, 1.06, -0.14, "rose"],
  [0.47, -1, -0.04, 0.84, 0.20, "rose"],
  [0.31, -1, 0.23, 1.17, -0.16, "rose"],
  [0.58, -1, 0.56, 0.77, 0.16, "rose"],
  [0.28, -1, 0.70, 1.04, 0.13, "rose"],
] as const;
const stemGrowthMs = 680;
const bloomStartMs = 445;
const bloomDurationMs = 460;
export const FLOWER_GROWTH_MS = 1420;
type Route = (typeof letterVines)[number][number] | (typeof smallVines)[number];
type Point = { x: number; y: number };
type Stem = { start: Point; end: Point; bend: number; unit: number; size: number; delay: number; frontFirst: boolean; tip: Route[5] };
type Glyph = { ascent: number; descent: number; roots: { x: number; y: number; route: Route }[] };
const progress = (value: number) => Math.max(0, Math.min(1, value));

/** Cache small glyph masks and read only the columns where flowers take root. */
function letterStems(lettering: HTMLElement, canvas: HTMLCanvasElement, mask: CanvasRenderingContext2D, cache: Map<string, Glyph>) {
  const frame = canvas.getBoundingClientRect();
  const scale = Math.min(frame.width, frame.height);
  if (!Number.isFinite(scale) || scale <= 0) return [];

  return Array.from(lettering.querySelectorAll<HTMLElement>("[data-letter]")).flatMap((letter, index) => {
    const style = getComputedStyle(letter);
    const fontSize = Number.parseFloat(style.fontSize);
    const rect = letter.getBoundingClientRect();
    const glyph = letter.textContent?.trim();
    if (!glyph || !Number.isFinite(fontSize) || fontSize <= 0 || rect.width <= 0 || rect.height <= 0) return [];
    const small = letter.dataset.letter === "small";
    const smallIndex = Math.max(0, index - letterVines.length);
    const routes = small ? [smallVines[smallIndex % smallVines.length]!] : letterVines[index % letterVines.length]!;
    const key = `${style.fontWeight}|${style.fontFamily}|${glyph}|${small}|${index}`;
    let sampled = cache.get(key);
    if (!sampled) {
      const sampleSize = 96;
      mask.canvas.width = 160;
      mask.canvas.height = 160;
      mask.font = `${style.fontWeight} ${sampleSize}px ${style.fontFamily}`;
      const metrics = mask.measureText(glyph);
      mask.fillText(glyph, 3, sampleSize);
      const roots = routes.flatMap(route => {
        const [fraction, direction] = route;
        const x = Math.max(0, Math.min(mask.canvas.width - 1, Math.round(3 + metrics.width * fraction)));
        const pixels = mask.getImageData(x, 0, 1, mask.canvas.height).data;
        for (let row = 0; row < mask.canvas.height; row++) {
          const y = direction > 0 ? row : mask.canvas.height - 1 - row;
          if (pixels[y * 4 + 3]! < 168) continue;
          return [{ x: (x - 3) / sampleSize, y: (y - sampleSize) / sampleSize, route }];
        }
        return [];
      });
      sampled = {
        ascent: (metrics.fontBoundingBoxAscent || metrics.actualBoundingBoxAscent) / sampleSize,
        descent: (metrics.fontBoundingBoxDescent || metrics.actualBoundingBoxDescent) / sampleSize,
        roots,
      };
      cache.set(key, sampled);
    }
    const baseline = rect.top - frame.top + (rect.height + fontSize * (sampled.ascent - sampled.descent)) / 2;
    return sampled.roots.map(({ x, y, route }, branch): Stem => {
      const [, direction, dx, dy, bend, tip] = route;
      const unit = small ? Math.min(fontSize * 1.5, frame.width * 0.072) : Math.min(fontSize, frame.height * 0.33);
      const start = { x: rect.left - frame.left + x * fontSize, y: baseline + y * fontSize + direction * 2 };
      const size = small ? 0.87 + (smallIndex % 3) * 0.09 : branch === 0 ? 1 : 0.7 + (index % 2) * 0.12;
      return {
        start, end: { x: start.x + dx * unit, y: start.y + dy * unit },
        bend: bend * unit, unit, size, tip,
        delay: small ? 330 + smallIndex * 38 : index * 56 + branch * 34 + 52,
        frontFirst: (index + branch) % 3 !== 1,
      };
    });
  });
}

function vinePoint({ start, end, bend }: Stem, t: number): Point {
  return {
    x: start.x + (end.x - start.x) * t + bend * 0.48 * Math.sin(Math.PI * 2 * t),
    y: start.y + (end.y - start.y) * t + bend * Math.sin(Math.PI * t),
  };
}

function drawLeaf(ctx: CanvasRenderingContext2D, point: Point, angle: number, length: number) {
  if (length <= 0) return;
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.rotate(angle);
  ctx.fillStyle = vineInk;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.40, -length * 0.38, length, 0);
  ctx.quadraticCurveTo(length * 0.40, length * 0.35, 0, 0);
  ctx.fill();
  ctx.strokeStyle = veinInk;
  ctx.lineWidth = Math.max(0.65, length * 0.035);
  ctx.beginPath();
  ctx.moveTo(length * 0.10, 0);
  ctx.quadraticCurveTo(length * 0.48, -length * 0.04, length * 0.85, 0);
  ctx.stroke();
  ctx.restore();
}

function drawRose(ctx: CanvasRenderingContext2D, point: Point, radius: number, index: number, bloom: number) {
  if (bloom <= 0) return;
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.rotate(Math.sin(index * 2.1) * 0.42);
  const color = roseInk[index % roseInk.length]!;
  // Broad overlapping petals unfold from the center before the ink detail appears.
  for (let ring = 2; ring >= 0; ring--) {
    const open = progress(bloom * 1.4 - ring * 0.20);
    const r = radius * (0.47 + ring * 0.23) * open;
    if (!r) continue;
    ctx.fillStyle = color;
    for (let j = 0; j < 6; j++) {
      const a = j * Math.PI / 3 + ring * 0.4;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.39, r * (0.65 + (j % 3) * 0.055), r * 0.52, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const detail = progress((bloom - 0.23) / 0.68);
  ctx.strokeStyle = "#ffd6b7";
  ctx.lineWidth = Math.max(0.65, radius * 0.037);
  ctx.beginPath();
  for (let i = 0; i <= Math.floor(45 * detail); i++) {
    const t = i / 45;
    const a = t * Math.PI * 4.1;
    const r = radius * (0.05 + t * 0.67) * bloom;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r * 0.72;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  if (detail > 0.65) {
    const r = radius * bloom;
    ctx.beginPath();
    ctx.moveTo(-r * 0.75, r * 0.16);
    ctx.quadraticCurveTo(-r * 0.55, r * 0.64, -r * 0.31, r * 0.44);
    ctx.quadraticCurveTo(-r * 0.13, r * 0.76, r * 0.08, r * 0.55);
    ctx.quadraticCurveTo(r * 0.29, r * 0.77, r * 0.57, r * 0.35);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGarden(back: CanvasRenderingContext2D, front: CanvasRenderingContext2D, width: number, height: number, stems: Stem[], elapsed: number) {
  back.clearRect(0, 0, width, height);
  front.clearRect(0, 0, width, height);
  stems.forEach((stem, index) => {
    const { unit, delay, tip, size, frontFirst } = stem;
    const time = elapsed - delay;
    const growth = progress(time / stemGrowthMs);
    if (!growth) return;
    const layer = (t: number) => (t < 0.46) === frontFirst ? front : back;
    function stroke(ctx: CanvasRenderingContext2D, from: number, to: number) {
      if (to <= from) return;
      const start = vinePoint(stem, from);
      ctx.strokeStyle = vineInk;
      ctx.lineWidth = Math.max(1, unit * 0.023);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      for (let j = 1; j <= 15; j++) {
        const point = vinePoint(stem, from + (to - from) * j / 15);
        ctx.lineTo(point.x, point.y);
      }
      ctx.stroke();
    }
    stroke(layer(0), 0, Math.min(growth, 0.46));
    stroke(layer(1), 0.46, growth);

    for (const [i, t] of (tip === "leaves" ? [0.35, 0.64, 0.86] : [0.40, 0.70]).entries()) {
      const unfolded = progress((growth - t) * 5);
      if (!unfolded) continue;
      const point = vinePoint(stem, t);
      const next = vinePoint(stem, t + 0.025);
      const angle = Math.atan2(next.y - point.y, next.x - point.x) + (i % 2 ? 1 : -1) * 0.91;
      drawLeaf(layer(t), point, angle, unit * (i === 1 ? 0.24 : 0.19) * unfolded);
    }
    const finish = progress((time - bloomStartMs) / bloomDurationMs);
    const ctx = layer(1);
    if (tip === "rose") {
      drawRose(ctx, vinePoint(stem, growth), unit * 0.33 * size, index, finish);
    } else if (tip === "leaves") {
      const a = vinePoint(stem, 0.97), b = stem.end;
      drawLeaf(ctx, vinePoint(stem, growth), Math.atan2(b.y - a.y, b.x - a.x), unit * 0.25 * finish);
    } else if (finish > 0) {
      const edge = vinePoint(stem, growth);
      const prev = vinePoint(stem, growth - 0.03);
      const angle = Math.atan2(edge.y - prev.y, edge.x - prev.x);
      const sign = index % 2 ? -1 : 1;
      const radius = unit * 0.09;
      const cx = edge.x - Math.sin(angle) * radius * sign, cy = edge.y + Math.cos(angle) * radius * sign;
      const begin = angle - sign * Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(edge.x, edge.y);
      for (let i = 1; i <= 14; i++) {
        const t = finish * i / 14, a = begin + t * Math.PI * 1.48 * sign, r = radius * (1 - t * 0.67);
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.strokeStyle = vineInk;
      ctx.lineWidth = Math.max(1, unit * 0.017);
      ctx.stroke();
    }
  });
}

export function WelcomeFlowers({ reduced, lettering, onGrown }: {
  reduced: boolean;
  lettering: RefObject<HTMLDivElement | null>;
  onGrown: () => void;
}) {
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = backRef.current!;
    const overlay = frontRef.current!;
    const back = canvas.getContext("2d");
    const front = overlay.getContext("2d");
    const text = lettering.current;
    const mask = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!back || !front || !text || !mask) return;
    const cache = new Map<string, Glyph>();
    let start: number | undefined;
    let frame = 0;
    let width = 0, height = 0;
    let dirty = true;
    let disposed = false;
    let finished = false;
    let stems: Stem[] = [];
    function schedule() {
      if (!disposed && !frame) frame = requestAnimationFrame(tick);
    }
    function invalidate() {
      dirty = true;
      schedule();
    }
    function tick(now: number) {
      frame = 0;
      if (dirty) {
        dirty = false;
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        if (width <= 0 || height <= 0) return;
        const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
        const pixelWidth = Math.max(1, Math.round(width * ratio));
        const pixelHeight = Math.max(1, Math.round(height * ratio));
        for (const context of [back!, front!]) {
          if (context.canvas.width !== pixelWidth || context.canvas.height !== pixelHeight) {
            context.canvas.width = pixelWidth;
            context.canvas.height = pixelHeight;
          }
          context.setTransform(ratio, 0, 0, ratio, 0, 0);
        }
        stems = letterStems(text!, canvas, mask!, cache);
        start ??= now;
      }
      if (start === undefined) return;
      const elapsed = reduced ? FLOWER_GROWTH_MS : now - start;
      drawGarden(back!, front!, width, height, stems, elapsed);
      if (elapsed < FLOWER_GROWTH_MS) schedule();
      else if (!finished) {
        finished = true;
        onGrown();
      }
    }
    const observer = new ResizeObserver(invalidate);
    observer.observe(canvas);
    observer.observe(text);
    text.querySelectorAll("[data-letter]").forEach(letter => observer.observe(letter));
    // Refresh after web fonts settle, without rebuilding masks on every resize.
    function fontsLoaded() {
      if (disposed) return;
      cache.clear();
      invalidate();
    }
    document.fonts.ready.then(fontsLoaded);
    document.fonts.addEventListener("loadingdone", fontsLoaded);
    schedule();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fontsLoaded);
    };
  }, [reduced, lettering, onGrown]);
  return (
    <>
      <canvas ref={backRef} aria-hidden="true" className={styles.flowers} />
      <canvas ref={frontRef} aria-hidden="true" className={styles.flowers} data-front="true" />
    </>
  );
}
