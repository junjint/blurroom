/**
 * Film & digicam–inspired tone recipes.
 *
 * Tweakable: each preset is just a `ToneRecipe` object. Change the numbers
 * below to retune the looks. All values blend smoothly with the user's
 * "Filter Intensity" slider via `blendRecipe()`.
 *
 * Application order inside the pipeline (see imageProcessor.ts):
 *   1. Tone recipe  (this file)
 *   2. Selective color tuning
 *   3. Motion blur
 *   4. Grain  (driven by tone recipe `grain` field, applied after blur so
 *      grain stays crisp on top of the blurred photo)
 *   5. Vignette
 */

import type { FilterPreset, FilterPresetId, ToneRecipe } from "../types";

const ZERO: ToneRecipe = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  tint: 0,
  highlights: 0,
  shadows: 0,
  grain: 0,
  vignette: 0,
  fade: 0,
};

export const FILTER_PRESETS: FilterPreset[] = [
  {
    id: "none",
    name: "Original",
    blurb: "No correction",
    recipe: { ...ZERO },
  },
  {
    id: "softChrome",
    name: "Soft Chrome",
    blurb: "Muted greens, warm highlights",
    recipe: {
      brightness: 4,
      contrast: -8,
      saturation: -6,
      temperature: 14,
      tint: -4,
      highlights: 10,
      shadows: 6,
      grain: 10,
      vignette: 8,
      fade: 12,
    },
  },
  {
    id: "classicFilm",
    name: "Classic Film",
    blurb: "Deep shadows, gentle tones",
    recipe: {
      brightness: -2,
      contrast: 18,
      saturation: -4,
      temperature: 6,
      tint: 0,
      highlights: -4,
      shadows: -18,
      grain: 18,
      vignette: 14,
      fade: 6,
    },
  },
  {
    id: "digicam",
    name: "Digicam",
    blurb: "Bright tones, clean highlights",
    recipe: {
      brightness: 8,
      contrast: 6,
      saturation: 8,
      temperature: 10,
      tint: 2,
      highlights: 14,
      shadows: 4,
      grain: 4,
      vignette: 4,
      fade: 4,
    },
  },
  {
    id: "early2k",
    name: "Early 2K",
    blurb: "Cool cast, lifted blacks",
    recipe: {
      brightness: 4,
      contrast: -14,
      saturation: 10,
      temperature: -12,
      tint: -6,
      highlights: -6,
      shadows: 22,
      grain: 8,
      vignette: 0,
      fade: 16,
    },
  },
  {
    id: "warmDisposable",
    name: "Warm Disposable",
    blurb: "Warm tint, soft fade, grain",
    recipe: {
      brightness: 2,
      contrast: -10,
      saturation: -2,
      temperature: 26,
      tint: 6,
      highlights: 10,
      shadows: 10,
      grain: 26,
      vignette: 16,
      fade: 22,
    },
  },
  {
    id: "neutralClean",
    name: "Neutral Clean",
    blurb: "Minimal correction",
    recipe: {
      brightness: 1,
      contrast: 4,
      saturation: 3,
      temperature: 2,
      tint: 0,
      highlights: 2,
      shadows: 2,
      grain: 0,
      vignette: 0,
      fade: 0,
    },
  },
];

export function getPreset(id: FilterPresetId): FilterPreset {
  return FILTER_PRESETS.find((p) => p.id === id) ?? FILTER_PRESETS[0];
}

/**
 * Linearly blend a recipe by `intensity` (0..1).
 * intensity = 0 → all zeros (no effect). intensity = 1 → full recipe.
 */
export function blendRecipe(recipe: ToneRecipe, intensity: number): ToneRecipe {
  const t = Math.max(0, Math.min(1, intensity));
  const out: ToneRecipe = { ...ZERO };
  (Object.keys(recipe) as Array<keyof ToneRecipe>).forEach((k) => {
    out[k] = recipe[k] * t;
  });
  return out;
}

/**
 * Apply a tone recipe in-place to a Uint8ClampedArray pixel buffer (RGBA).
 *
 * All math is performed in 0..255 space for speed. The transforms are simple
 * and intentionally photographic rather than physically accurate:
 *   - brightness: additive offset
 *   - contrast: linear stretch around mid-gray
 *   - saturation: blend each channel with the per-pixel luminance
 *   - temperature: warm = +R / -B, cool = -R / +B
 *   - tint: magenta = +R/+B, green = -R/-B (loosely)
 *   - highlights/shadows: split-toned brightness using a soft mask
 *   - fade: lift blacks, gentle desaturation
 *
 * Width / height are accepted so we can apply spatial effects (vignette).
 */
export function applyTone(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  recipe: ToneRecipe
): void {
  const len = data.length;

  // Pre-compute scalar factors once per pass.
  const bright = (recipe.brightness / 100) * 50; // ±50 luma offset
  const contrast = recipe.contrast / 100; // ±1 multiplier
  const contrastK = 1 + contrast; // factor around 128
  const sat = recipe.saturation / 100; // ±1: -1 = gray, +1 = 2x
  const satK = 1 + sat;
  const temp = (recipe.temperature / 100) * 30; // ±30 to R/B
  const tint = (recipe.tint / 100) * 20; // ±20 to G channel (inverted)
  const hi = recipe.highlights / 100;
  const sh = recipe.shadows / 100;
  const fade = recipe.fade / 100;

  const cx = width / 2;
  const cy = height / 2;
  const maxR = Math.hypot(cx, cy);
  const vignette = recipe.vignette / 100;

  // Tone pass — touch every pixel exactly once.
  for (let i = 0; i < len; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    // Brightness (additive).
    if (bright !== 0) {
      r += bright;
      g += bright;
      b += bright;
    }

    // Contrast around mid-gray (128).
    if (contrast !== 0) {
      r = (r - 128) * contrastK + 128;
      g = (g - 128) * contrastK + 128;
      b = (b - 128) * contrastK + 128;
    }

    // Saturation — blend toward luminance.
    if (sat !== 0) {
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = lum + (r - lum) * satK;
      g = lum + (g - lum) * satK;
      b = lum + (b - lum) * satK;
    }

    // Temperature / tint.
    if (temp !== 0) {
      r += temp;
      b -= temp;
    }
    if (tint !== 0) {
      // +tint = magenta (more R/B, less G), -tint = green
      r += tint * 0.5;
      b += tint * 0.5;
      g -= tint;
    }

    // Highlights / shadows using a smooth weight on perceived luminance.
    if (hi !== 0 || sh !== 0) {
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      // hiMask: 0 at lum=0.5, 1 at lum=1
      const hiMask = Math.max(0, (lum - 0.5) * 2);
      // shMask: 1 at lum=0, 0 at lum=0.5
      const shMask = Math.max(0, 1 - lum * 2);
      const hiAdjust = hi * 40 * hiMask;
      const shAdjust = sh * 40 * shMask;
      r += hiAdjust + shAdjust;
      g += hiAdjust + shAdjust;
      b += hiAdjust + shAdjust;
    }

    // Fade — lift blacks toward a warm milky tone, gently flatten contrast.
    if (fade !== 0) {
      const lift = fade * 18;
      const liftR = lift * 1.1;
      const liftG = lift * 0.95;
      const liftB = lift * 0.8;
      r = r + (255 - r) * 0 + liftR * (1 - r / 255);
      g = g + (255 - g) * 0 + liftG * (1 - g / 255);
      b = b + (255 - b) * 0 + liftB * (1 - b / 255);
    }

    data[i] = r < 0 ? 0 : r > 255 ? 255 : r;
    data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    data[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }

  // Vignette — multiplicative darkening that falls off from center.
  if (vignette > 0) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const dx = x - cx;
        const dy = y - cy;
        const d = Math.hypot(dx, dy) / maxR; // 0 at center, 1 at corner
        // smoothstep from 0.55..1.0
        const t = Math.max(0, (d - 0.55) / 0.45);
        const fall = t * t * (3 - 2 * t);
        const darken = 1 - vignette * 0.55 * fall;
        data[i] = data[i] * darken;
        data[i + 1] = data[i + 1] * darken;
        data[i + 2] = data[i + 2] * darken;
      }
    }
  }
}

/**
 * Overlay monochrome film grain. Run as a final pass after blur so the
 * texture stays crisp. `amount` is 0..100 (matches the recipe.grain value).
 *
 * Uses a fixed pseudo-random sequence so the grain is stable across renders
 * (a moving grain pattern is distracting when sliders move).
 */
export function applyGrain(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  amount: number
): void {
  if (amount <= 0) return;
  const strength = (amount / 100) * 28; // up to ±28 luma noise
  const len = data.length;
  // Mulberry32 — fast deterministic PRNG.
  let s = 0x9e3779b1;
  for (let i = 0; i < len; i += 4) {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const n = (((t ^ (t >>> 14)) >>> 0) / 4294967296 - 0.5) * 2; // -1..1
    const v = n * strength;
    data[i] = clamp(data[i] + v);
    data[i + 1] = clamp(data[i + 1] + v);
    data[i + 2] = clamp(data[i + 2] + v);
  }
  // Silence unused warning for width/height — keeping params for future
  // grain-size tweaks.
  void width;
  void height;
}

function clamp(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}
