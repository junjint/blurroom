/**
 * Selective color desaturation.
 *
 * For each pixel we compute its HSL hue, find how strongly it belongs to each
 * of the 6 color bands (red, orange, yellow, green, blue, purple), and reduce
 * its saturation by the weighted amount the user has dialed in for those
 * bands.
 *
 * The hue bands overlap with a smooth (cosine) falloff so that lowering
 * "reds" doesn't leave a hard ring around red areas — it eases into orange.
 *
 * Tweakable: change `BAND_CENTERS` to retarget bands, or `BAND_WIDTH` for
 * how wide each band feels.
 */

import type { ColorTuneState } from "../types";

const BAND_CENTERS: Record<keyof ColorTuneState, number> = {
  reds: 0,
  oranges: 30,
  yellows: 60,
  greens: 120,
  blues: 220,
  purples: 290,
};

// Each band's "half-width" in degrees. Combined with smoothstep falloff this
// gives each band ~90° of influence with neighbors smoothly overlapping.
const BAND_WIDTH = 45;

type Band = keyof ColorTuneState;
const BANDS: Band[] = [
  "reds",
  "oranges",
  "yellows",
  "greens",
  "blues",
  "purples",
];

/**
 * Apply selective color tuning in-place to an RGBA buffer.
 * `state` values are 0..100, where 100 fully desaturates pixels squarely in
 * that band.
 */
export function applyColorTune(
  data: Uint8ClampedArray,
  state: ColorTuneState
): void {
  // Fast path: no sliders moved.
  let any = false;
  for (const b of BANDS) {
    if (state[b] > 0) {
      any = true;
      break;
    }
  }
  if (!any) return;

  const len = data.length;
  for (let i = 0; i < len; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Compute HSL inline. Avoid object allocation.
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    if (d === 0) continue; // no chroma — desaturating gray does nothing.

    let h: number;
    if (max === r) {
      h = ((g - b) / d) % 6;
    } else if (max === g) {
      h = (b - r) / d + 2;
    } else {
      h = (r - g) / d + 4;
    }
    h *= 60;
    if (h < 0) h += 360;

    // Sum weighted desat amount across bands.
    let totalReduce = 0;
    for (let bi = 0; bi < BANDS.length; bi++) {
      const band = BANDS[bi];
      const amount = state[band];
      if (amount === 0) continue;
      const dist = hueDistance(h, BAND_CENTERS[band]);
      if (dist >= BAND_WIDTH) continue;
      // smoothstep falloff (1 at center → 0 at BAND_WIDTH)
      const t = 1 - dist / BAND_WIDTH;
      const weight = t * t * (3 - 2 * t);
      totalReduce += (amount / 100) * weight;
    }
    if (totalReduce <= 0) continue;
    if (totalReduce > 1) totalReduce = 1;

    // Reduce saturation by blending toward perceptual luminance.
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    data[i] = r + (lum - r) * totalReduce;
    data[i + 1] = g + (lum - g) * totalReduce;
    data[i + 2] = b + (lum - b) * totalReduce;
  }
}

/** Shortest angular distance between two hues (degrees, 0..180). */
function hueDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}
