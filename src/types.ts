/**
 * Shared types for the Blurroom editor.
 *
 * `EditState` captures every adjustable parameter. The renderer derives the
 * final image purely from these values + the original source bitmap, so
 * everything is non-destructive.
 */

export type FilterPresetId =
  | "none"
  | "softChrome"
  | "classicFilm"
  | "digicam"
  | "early2k"
  | "warmDisposable"
  | "neutralClean";

/**
 * Tone + color recipe used by a filter preset.
 * Values are roughly in the range [-100, 100], where 0 = no change.
 *
 * Some properties have unique ranges; see comments inline.
 */
export interface ToneRecipe {
  /** Overall brightness offset (-100…100 → -50…50 luminance shift). */
  brightness: number;
  /** Tonal contrast around mid-gray (-100…100). */
  contrast: number;
  /** Global saturation multiplier (-100 = grayscale, +100 = 2x). */
  saturation: number;
  /** Color temperature (-100 cool / +100 warm). */
  temperature: number;
  /** Tint (-100 green / +100 magenta). */
  tint: number;
  /** Highlight lift (-100 crush / +100 lift; affects pixels above mid-gray). */
  highlights: number;
  /** Shadow lift (-100 crush / +100 lift; affects pixels below mid-gray). */
  shadows: number;
  /** Amount of monochrome film grain to overlay (0…100). */
  grain: number;
  /** Vignette darkening at the corners (0…100). */
  vignette: number;
  /** Soft highlight bloom / fade-in-blacks (0…100). */
  fade: number;
}

export interface FilterPreset {
  id: FilterPresetId;
  /** Display name shown in the UI. */
  name: string;
  /** Short editorial subtitle. */
  blurb: string;
  /** Tone recipe applied at 100% intensity. */
  recipe: ToneRecipe;
}

export interface BlurState {
  /** Maximum blur travel in pixels (0 = no blur). */
  intensity: number;
  /** Direction of blur in degrees (0 = horizontal right, 90 = down). */
  angle: number;
  /** Softness/falloff of the trailing samples (0 = linear, 100 = soft). */
  softness: number;
}

export interface ColorTuneState {
  /** Each value is 0..100 — the percentage of saturation reduction applied
   *  to pixels whose hue falls in that band. 0 = unchanged, 100 = fully gray. */
  reds: number;
  oranges: number;
  yellows: number;
  greens: number;
  blues: number;
  purples: number;
}

export interface EditState {
  blur: BlurState;
  filter: FilterPresetId;
  /** 0..100 — strength of the active filter preset. */
  filterIntensity: number;
  colorTune: ColorTuneState;
}

export const DEFAULT_BLUR: BlurState = {
  intensity: 0,
  angle: 0,
  softness: 60,
};

export const DEFAULT_COLOR_TUNE: ColorTuneState = {
  reds: 0,
  oranges: 0,
  yellows: 0,
  greens: 0,
  blues: 0,
  purples: 0,
};

export const DEFAULT_EDIT: EditState = {
  blur: { ...DEFAULT_BLUR },
  filter: "none",
  filterIntensity: 75,
  colorTune: { ...DEFAULT_COLOR_TUNE },
};

export type EditorTab = "blur" | "filters" | "color" | "export";
