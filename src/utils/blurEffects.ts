/**
 * Additional blur effects beyond directional motion blur.
 *
 * All functions follow the same contract as `applyMotionBlur`:
 * read from `source`, write into `target` (same dimensions). `source` is
 * never modified.
 *
 * Tweakable constants at the top of each section control maximum strength.
 */

import { applyMotionBlur } from "./motionBlur";
import type { BlurState } from "../types";

// ─── Shared helpers ─────────────────────────────────────────────────────────

/** Build normalized sample weights with optional cosine softening. */
function buildWeights(samples: number, softness: number): number[] {
  const soft = Math.max(0, Math.min(1, softness / 100));
  const weights: number[] = [];
  let sum = 0;
  for (let i = 0; i < samples; i++) {
    const t = samples === 1 ? 0 : (i / (samples - 1)) * 2 - 1;
    const flat = 1;
    const bell = 0.5 * (1 + Math.cos(t * Math.PI));
    const w = flat * (1 - soft) + bell * soft;
    weights.push(w);
    sum += w;
  }
  return weights.map((w) => w / sum);
}

/** Weighted-average stack of draws into `ctx`. */
function stackDraws(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  source: CanvasImageSource,
  w: number,
  h: number,
  samples: number,
  weights: number[],
  drawSample: (i: number, t: number) => void
): void {
  void source;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = "source-over";
  let cumulative = 0;
  for (let i = 0; i < samples; i++) {
    const t = samples === 1 ? 0 : (i / (samples - 1)) * 2 - 1;
    cumulative += weights[i];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = cumulative === 0 ? 0 : weights[i] / cumulative;
    drawSample(i, t);
  }
  ctx.restore();
}

type BlurCtx =
  | CanvasRenderingContext2D
  | OffscreenCanvasRenderingContext2D;

function getCtx(
  target: HTMLCanvasElement | OffscreenCanvas
): BlurCtx | null {
  return target.getContext("2d") as BlurCtx | null;
}

function copySource(
  ctx: BlurCtx,
  source: CanvasImageSource,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = "copy";
  ctx.globalAlpha = 1;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(source, 0, 0, w, h);
  ctx.restore();
}

// ─── Gaussian blur ──────────────────────────────────────────────────────────
// Uses the browser's native Canvas filter — fast and smooth on mobile.

const GAUSSIAN_MAX_PCT = 0.1;

export function applyGaussianBlur(
  source: HTMLCanvasElement | OffscreenCanvas,
  target: HTMLCanvasElement | OffscreenCanvas,
  intensity: number
): void {
  const ctx = getCtx(target);
  if (!ctx) return;
  const w = target.width;
  const h = target.height;

  if (intensity <= 0) {
    copySource(ctx, source as CanvasImageSource, w, h);
    return;
  }

  const radius =
    (intensity / 100) * Math.min(w, h) * GAUSSIAN_MAX_PCT;

  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.filter = `blur(${radius}px)`;
  ctx.drawImage(source as CanvasImageSource, 0, 0, w, h);
  ctx.filter = "none";
  ctx.restore();
}

// ─── Zoom blur ──────────────────────────────────────────────────────────────
// Samples scaled copies radiating from a focal point — classic "rush" effect.

const ZOOM_MAX_SCALE = 0.35;
const ZOOM_MAX_SAMPLES = 16;

export function applyZoomBlur(
  source: HTMLCanvasElement | OffscreenCanvas,
  target: HTMLCanvasElement | OffscreenCanvas,
  intensity: number,
  centerX: number,
  centerY: number,
  softness: number
): void {
  const ctx = getCtx(target);
  if (!ctx) return;
  const w = target.width;
  const h = target.height;

  if (intensity <= 0) {
    copySource(ctx, source as CanvasImageSource, w, h);
    return;
  }

  const cx = (centerX / 100) * w;
  const cy = (centerY / 100) * h;
  const maxScale = (intensity / 100) * ZOOM_MAX_SCALE;
  const samples = Math.max(
    3,
    Math.round((intensity / 100) * ZOOM_MAX_SAMPLES)
  );
  const weights = buildWeights(samples, softness);
  const img = source as CanvasImageSource;

  stackDraws(ctx, img, w, h, samples, weights, (_i, t) => {
    const s = 1 + t * maxScale;
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.translate(-cx, -cy);
    ctx.drawImage(img, 0, 0, w, h);
  });
}

// ─── Radial (spin) blur ─────────────────────────────────────────────────────
// Rotates samples around a pivot — whirlpool / long-exposure spin look.

const RADIAL_MAX_DEG = 28;
const RADIAL_MAX_SAMPLES = 16;

export function applyRadialBlur(
  source: HTMLCanvasElement | OffscreenCanvas,
  target: HTMLCanvasElement | OffscreenCanvas,
  intensity: number,
  centerX: number,
  centerY: number,
  softness: number
): void {
  const ctx = getCtx(target);
  if (!ctx) return;
  const w = target.width;
  const h = target.height;

  if (intensity <= 0) {
    copySource(ctx, source as CanvasImageSource, w, h);
    return;
  }

  const cx = (centerX / 100) * w;
  const cy = (centerY / 100) * h;
  const maxRad = ((intensity / 100) * RADIAL_MAX_DEG * Math.PI) / 180;
  const samples = Math.max(
    3,
    Math.round((intensity / 100) * RADIAL_MAX_SAMPLES)
  );
  const weights = buildWeights(samples, softness);
  const img = source as CanvasImageSource;

  stackDraws(ctx, img, w, h, samples, weights, (_i, t) => {
    ctx.translate(cx, cy);
    ctx.rotate(t * maxRad);
    ctx.translate(-cx, -cy);
    ctx.drawImage(img, 0, 0, w, h);
  });
}

// ─── Tilt-shift blur ────────────────────────────────────────────────────────
// Full-image gaussian blur, then blend the sharp original through a soft
// horizontal band mask. `focusPosition` / `focusSize` are 0…100 percents.

const TILT_MAX_PCT = 0.09;

export function applyTiltShiftBlur(
  source: HTMLCanvasElement | OffscreenCanvas,
  target: HTMLCanvasElement | OffscreenCanvas,
  intensity: number,
  focusPosition: number,
  focusSize: number,
  centerX: number,
  _centerY: number,
  angle: number
): void {
  void _centerY;
  const ctx = getCtx(target);
  if (!ctx) return;
  const w = target.width;
  const h = target.height;

  if (intensity <= 0) {
    copySource(ctx, source as CanvasImageSource, w, h);
    return;
  }

  const img = source as CanvasImageSource;
  const radius =
    (intensity / 100) * Math.min(w, h) * TILT_MAX_PCT;

  // Step 1 — blurred base.
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.filter = `blur(${radius}px)`;
  ctx.drawImage(img, 0, 0, w, h);
  ctx.filter = "none";
  ctx.restore();

  // Step 2 — soft band mask (white = sharp, transparent = blurred).
  const bandH = Math.max(8, (focusSize / 100) * h);
  const bandCy = (focusPosition / 100) * h;
  const feather = bandH * 0.55;

  const mask = document.createElement("canvas");
  mask.width = w;
  mask.height = h;
  const mctx = mask.getContext("2d");
  if (!mctx) return;

  const cx = (centerX / 100) * w;
  const rad = (angle * Math.PI) / 180;

  mctx.save();
  mctx.translate(cx, bandCy);
  mctx.rotate(rad);
  mctx.translate(-cx, -bandCy);

  const span = bandH + feather * 2;
  const grad = mctx.createLinearGradient(0, bandCy - span / 2, 0, bandCy + span / 2);
  grad.addColorStop(0, "rgba(255,255,255,0)");
  grad.addColorStop(feather / span, "rgba(255,255,255,1)");
  grad.addColorStop(1 - feather / span, "rgba(255,255,255,1)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  mctx.fillStyle = grad;
  mctx.fillRect(-w, bandCy - span / 2, w * 3, span);
  mctx.restore();

  // Step 3 — masked sharp layer composited over the blur.
  const sharp = document.createElement("canvas");
  sharp.width = w;
  sharp.height = h;
  const sctx = sharp.getContext("2d");
  if (!sctx) return;
  sctx.drawImage(img, 0, 0, w, h);
  sctx.globalCompositeOperation = "destination-in";
  sctx.drawImage(mask, 0, 0);

  ctx.drawImage(sharp, 0, 0, w, h);
}

// ─── Dispatcher ─────────────────────────────────────────────────────────────

/** Apply whichever blur mode is active in `state`. */
export function applyBlur(
  source: HTMLCanvasElement | OffscreenCanvas,
  target: HTMLCanvasElement | OffscreenCanvas,
  state: BlurState
): void {
  if (state.intensity <= 0) {
    const ctx = getCtx(target);
    if (ctx) copySource(ctx, source as CanvasImageSource, target.width, target.height);
    return;
  }

  switch (state.type) {
    case "motion":
      applyMotionBlur(source, target, {
        intensity: state.intensity,
        angle: state.angle,
        softness: state.softness,
      });
      break;
    case "gaussian":
      applyGaussianBlur(source, target, state.intensity);
      break;
    case "zoom":
      applyZoomBlur(
        source,
        target,
        state.intensity,
        state.centerX,
        state.centerY,
        state.softness
      );
      break;
    case "radial":
      applyRadialBlur(
        source,
        target,
        state.intensity,
        state.centerX,
        state.centerY,
        state.softness
      );
      break;
    case "tiltShift":
      applyTiltShiftBlur(
        source,
        target,
        state.intensity,
        state.focusPosition,
        state.focusSize,
        state.centerX,
        state.centerY,
        state.angle
      );
      break;
  }
}
