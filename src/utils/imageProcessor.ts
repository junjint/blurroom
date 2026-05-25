/**
 * Image processing pipeline.
 *
 * `renderEdit()` takes the original ImageBitmap and the current `EditState`
 * and renders the final edited result into a destination canvas. The same
 * function is used for the live preview (downscaled for speed) and for
 * export (at full resolution).
 *
 * Pipeline order (matches what users expect visually):
 *   1. Draw source at target size
 *   2. Tone recipe   (filters.applyTone)        — pixel ops on ImageData
 *   3. Color tuning  (colorTune.applyColorTune) — pixel ops on ImageData
 *   4. Motion blur   (motionBlur.applyMotionBlur) — canvas compositing
 *   5. Grain         (filters.applyGrain) on top of blur for crisp texture
 *
 * Notes on performance:
 *   - We do tone + color in a single ImageData round-trip (1 getImageData,
 *     1 putImageData) before motion blur.
 *   - Motion blur uses canvas compositing on its own scratch canvas, which
 *     keeps it GPU-friendly.
 *   - Grain re-uses the destination canvas — we read back, perturb, write.
 */

import { applyColorTune } from "./colorTune";
import {
  FILTER_PRESETS,
  applyGrain,
  applyTone,
  blendRecipe,
  getPreset,
} from "./filters";
import { applyMotionBlur } from "./motionBlur";
import type { EditState } from "../types";

export interface RenderOptions {
  /** Max dimension (px) for the output. Use a small value for preview,
   *  pass Infinity / source size for export. */
  maxDimension?: number;
}

/** Compute the output (width, height) preserving aspect ratio. */
export function computeTargetSize(
  srcW: number,
  srcH: number,
  maxDim?: number
): { width: number; height: number } {
  if (!maxDim || maxDim <= 0 || (srcW <= maxDim && srcH <= maxDim)) {
    return { width: srcW, height: srcH };
  }
  const scale = maxDim / Math.max(srcW, srcH);
  return {
    width: Math.max(1, Math.round(srcW * scale)),
    height: Math.max(1, Math.round(srcH * scale)),
  };
}

// Scratch canvas reused across renders to avoid repeated allocations.
let scratch: HTMLCanvasElement | null = null;
function getScratch(w: number, h: number): HTMLCanvasElement {
  if (!scratch) scratch = document.createElement("canvas");
  scratch.width = w;
  scratch.height = h;
  return scratch;
}

export function renderEdit(
  source: ImageBitmap | HTMLImageElement,
  destination: HTMLCanvasElement,
  state: EditState,
  options: RenderOptions = {}
): void {
  const srcW = (source as ImageBitmap).width;
  const srcH = (source as ImageBitmap).height;
  const { width, height } = computeTargetSize(
    srcW,
    srcH,
    options.maxDimension
  );

  destination.width = width;
  destination.height = height;
  const destCtx = destination.getContext("2d", { willReadFrequently: true });
  if (!destCtx) return;

  // Step 1 — paint the source at target resolution.
  destCtx.imageSmoothingEnabled = true;
  destCtx.imageSmoothingQuality = "high";
  destCtx.clearRect(0, 0, width, height);
  destCtx.drawImage(source, 0, 0, width, height);

  // Compose the active recipe scaled by intensity.
  const preset = getPreset(state.filter);
  const recipe = blendRecipe(preset.recipe, state.filterIntensity / 100);

  // Step 2 + 3 — pixel pass for tone + color tune.
  // Grain happens AFTER blur, so zero it out here and re-apply later.
  const recipeForToneOnly = { ...recipe, grain: 0 };
  const imageData = destCtx.getImageData(0, 0, width, height);
  applyTone(imageData.data, width, height, recipeForToneOnly);
  applyColorTune(imageData.data, state.colorTune);
  destCtx.putImageData(imageData, 0, 0);

  // Step 4 — motion blur via a scratch canvas. Skip if intensity is 0.
  if (state.blur.intensity > 0) {
    const scratchCanvas = getScratch(width, height);
    const scratchCtx = scratchCanvas.getContext("2d");
    if (scratchCtx) {
      scratchCtx.clearRect(0, 0, width, height);
      scratchCtx.drawImage(destination, 0, 0);
      applyMotionBlur(scratchCanvas, destination, {
        intensity: state.blur.intensity,
        angle: state.blur.angle,
        softness: state.blur.softness,
      });
    }
  }

  // Step 5 — grain pass, after blur so the texture is crisp.
  if (recipe.grain > 0) {
    const grainData = destCtx.getImageData(0, 0, width, height);
    applyGrain(grainData.data, width, height, recipe.grain);
    destCtx.putImageData(grainData, 0, 0);
  }
}

/**
 * Generate a tiny thumbnail-rendered preview of each filter preset, applied
 * to the supplied source. Used by the FiltersPanel to show live previews.
 */
export function renderPresetThumbs(
  source: ImageBitmap,
  size = 96
): { id: string; dataUrl: string }[] {
  return FILTER_PRESETS.map((preset) => {
    const canvas = document.createElement("canvas");
    const dims = computeTargetSize(source.width, source.height, size);
    canvas.width = dims.width;
    canvas.height = dims.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return { id: preset.id, dataUrl: "" };
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, dims.width, dims.height);
    const data = ctx.getImageData(0, 0, dims.width, dims.height);
    // Always render thumbs at full preset intensity for a clearer preview.
    applyTone(data.data, dims.width, dims.height, preset.recipe);
    ctx.putImageData(data, 0, 0);
    return { id: preset.id, dataUrl: canvas.toDataURL("image/jpeg", 0.7) };
  });
}
