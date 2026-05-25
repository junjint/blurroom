# Blurroom

A mobile-first, editorial photo editor: **cinematic motion blur**, **film &
digicam–inspired tones**, and **selective color tuning** — all client-side, in
the browser. Photos never leave your device.

> Inspired by film point-and-shoots, soft portfolio sites, and the way a
> dragged shutter feels when you nail it.

## Features

- **Motion blur** — directional blur with intensity, angle, and softness
  controls. A press-and-drag dial sets the angle on touch screens.
- **Film & digicam presets** — six tunable looks: Soft Chrome, Classic Film,
  Digicam, Early 2K, Warm Disposable, Neutral Clean. Live thumbnail previews.
- **Filter intensity** — blend each preset from 0 (original) to 100% (full).
- **Color tuning** — pull individual hue bands (reds → purples) toward gray.
- **Press-and-hold to compare** — instantly swap to the original.
- **Reset all / reset current tool** — non-destructive editing throughout.
- **High-quality export** — save the full-resolution result as JPG or PNG.
- **HEIC support** — iPhone HEIC images decode via a lazy-loaded polyfill.

## Stack

- React 19 + TypeScript + Vite
- HTML Canvas 2D for all image processing (no WebGL/shaders)
- `heic2any` for HEIC decoding (loaded on demand only)

## Project structure

```
src/
  App.tsx                       Top-level layout & state
  components/
    Header.tsx                  Title bar + replace / reset
    UploadZone.tsx              Drop / pick first image
    PreviewCard.tsx             Image preview + hold-to-compare
    Tabs.tsx                    Blur · Filters · Color · Export
    Slider.tsx, AngleControl    Reusable controls
    panels/                     One panel per tab
  hooks/
    useImageProcessor.ts        Schedules canvas renders
  utils/
    loadImage.ts                File → ImageBitmap (+ HEIC fallback)
    imageProcessor.ts           Pipeline orchestrator
    motionBlur.ts               Directional canvas blur
    filters.ts                  Tone recipes, vignette, grain
    colorTune.ts                Selective hue-band desaturation
    exportImage.ts              High-res export + download
  types.ts                      Shared types & defaults
```

### Pipeline order

The renderer (`renderEdit` in `src/utils/imageProcessor.ts`) always applies
edits in this fixed order so results are predictable:

1. Draw source at the target size
2. Tone recipe (brightness, contrast, saturation, temperature, tint,
   highlights, shadows, fade)
3. Selective color tuning
4. Motion blur (canvas compositing)
5. Vignette
6. Grain (after blur so the texture stays crisp)

Live preview uses a reduced max dimension (1280px) for snappy slider feedback;
export re-renders at the source's native resolution.

## Tweaking the look

- **Filter recipes**: edit `FILTER_PRESETS` in
  `src/utils/filters.ts`. Each value is roughly `-100..100`; commented blocks
  explain what each field does.
- **Color band targets**: change `BAND_CENTERS` / `BAND_WIDTH` in
  `src/utils/colorTune.ts`.
- **Blur range / smoothness**: `MAX_TRAVEL_PCT` and `MAX_SAMPLES` at the top
  of `src/utils/motionBlur.ts`.

## Development

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check + production bundle into ./dist
npm run preview  # serve the production build locally
```

`vite.config.ts` sets a `/blurroom/` base path for GitHub Pages. Override with
`BLURROOM_BASE=/ npm run build` for a custom deployment root.

## Deployment

This repo includes a GitHub Actions workflow (`.github/workflows/deploy.yml`)
that builds and publishes to GitHub Pages on every push to `main`. Enable
Pages → "GitHub Actions" in repository settings.

## License

MIT
