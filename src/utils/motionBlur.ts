/**
 * Directional ("motion") blur.
 *
 * Implementation: composite a stack of offset copies of the source canvas
 * along the requested angle, with normalized falloff weights. This is the
 * classic photographic motion-blur look and is fast enough for live editing
 * because it leans on the GPU-accelerated 2D compositor.
 *
 * Tweakable:
 *   - `MAX_TRAVEL_PCT` — the maximum blur length as a fraction of the
 *     shorter image dimension at intensity=100. Increase for more dramatic
 *     blur.
 *   - `MAX_SAMPLES` — the number of stacked passes. More samples = smoother
 *     blur, but linearly more cost. 18 is a good mobile sweet spot.
 *   - `softness` controls falloff curve: linear (sharp leading edge) vs
 *     cosine (soft, trailing).
 *
 * The blur is symmetric — samples are taken in both directions along the
 * angle so the photo doesn't appear to shift. If you want a one-direction
 * "smear" look, change `start` below.
 */

const MAX_TRAVEL_PCT = 0.18;
const MAX_SAMPLES = 18;

export interface MotionBlurOptions {
  /** 0..100 — how much blur to apply. */
  intensity: number;
  /** Degrees. 0 = horizontal, 90 = vertical. */
  angle: number;
  /** 0..100 — 0 = sharp trailing edges, 100 = soft cosine falloff. */
  softness: number;
}

/**
 * Apply motion blur to `source`, writing the blurred result to `target`.
 * Both canvases should be the same size. The source is left unchanged.
 */
export function applyMotionBlur(
  source: HTMLCanvasElement | OffscreenCanvas,
  target: HTMLCanvasElement | OffscreenCanvas,
  opts: MotionBlurOptions
): void {
  const ctx = target.getContext("2d") as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null;
  if (!ctx) return;

  const w = target.width;
  const h = target.height;

  // No-op fast path.
  if (opts.intensity <= 0) {
    ctx.save();
    ctx.globalCompositeOperation = "copy";
    ctx.globalAlpha = 1;
    ctx.drawImage(source as CanvasImageSource, 0, 0, w, h);
    ctx.restore();
    return;
  }

  const minDim = Math.min(w, h);
  const travel = (opts.intensity / 100) * minDim * MAX_TRAVEL_PCT;
  // Sample count scales with travel for efficiency on small blurs.
  const samples = Math.max(
    3,
    Math.round((opts.intensity / 100) * MAX_SAMPLES)
  );

  const rad = (opts.angle * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);

  // Build normalized falloff weights along the blur axis. We sample on both
  // sides of the center so the image stays centered (no apparent shift).
  // softness=0   → uniform (block) weights → sharp ghosting tail
  // softness=100 → cosine bell             → soft, cinematic
  const soft = Math.max(0, Math.min(1, opts.softness / 100));
  const weights: number[] = [];
  let sum = 0;
  for (let i = 0; i < samples; i++) {
    // t in [-1, +1]
    const t = samples === 1 ? 0 : (i / (samples - 1)) * 2 - 1;
    const flat = 1;
    const bell = 0.5 * (1 + Math.cos(t * Math.PI)); // cosine bell
    const w = flat * (1 - soft) + bell * soft;
    weights.push(w);
    sum += w;
  }
  for (let i = 0; i < weights.length; i++) weights[i] /= sum;

  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = "source-over";

  // Walk a running cumulative weight so each draw blends as a true weighted
  // average of all samples taken so far. With α = w[i] / Σ(w[0..i]) the final
  // canvas equals Σ(w[k]·sample[k]) / Σ(w), independent of draw order.
  let cumulative = 0;
  for (let i = 0; i < samples; i++) {
    const t = samples === 1 ? 0 : (i / (samples - 1)) * 2 - 1;
    const ox = dx * t * travel;
    const oy = dy * t * travel;
    cumulative += weights[i];
    const alpha = cumulative === 0 ? 0 : weights[i] / cumulative;
    ctx.globalAlpha = alpha;
    ctx.drawImage(source as CanvasImageSource, ox, oy, w, h);
  }
  ctx.restore();
}
