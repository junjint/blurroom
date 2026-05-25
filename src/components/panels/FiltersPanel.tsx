import { useEffect, useState } from "react";
import { Slider } from "../Slider";
import { FILTER_PRESETS } from "../../utils/filters";
import { renderPresetThumbs } from "../../utils/imageProcessor";
import type { FilterPresetId } from "../../types";
import "./panels.css";

interface FiltersPanelProps {
  source: ImageBitmap | null;
  filter: FilterPresetId;
  intensity: number;
  onFilterChange: (id: FilterPresetId) => void;
  onIntensityChange: (v: number) => void;
  onReset: () => void;
}

export function FiltersPanel({
  source,
  filter,
  intensity,
  onFilterChange,
  onIntensityChange,
  onReset,
}: FiltersPanelProps) {
  const [thumbs, setThumbs] = useState<Record<string, string>>({});

  // Re-render preset thumbnails whenever the source image changes.
  useEffect(() => {
    if (!source) {
      setThumbs({});
      return;
    }
    let cancelled = false;
    // Defer to next tick so the main preview renders first.
    const id = window.setTimeout(() => {
      if (cancelled) return;
      const result = renderPresetThumbs(source, 120);
      const map: Record<string, string> = {};
      for (const r of result) map[r.id] = r.dataUrl;
      setThumbs(map);
    }, 60);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [source]);

  return (
    <section className="panel" aria-labelledby="filters-title">
      <header className="panel__head">
        <h2 className="panel__title" id="filters-title">
          Film & digicam
        </h2>
        <button type="button" className="panel__reset" onClick={onReset}>
          Reset
        </button>
      </header>
      <p className="panel__sub">
        Six tones — from soft chrome to early-2000s digital. Dial intensity to
        taste.
      </p>
      <div className="filter-grid">
        {FILTER_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className={`filter-card${filter === preset.id ? " is-active" : ""}`}
            onClick={() => onFilterChange(preset.id)}
            aria-pressed={filter === preset.id}
          >
            <div
              className="filter-card__thumb"
              style={
                thumbs[preset.id]
                  ? { backgroundImage: `url(${thumbs[preset.id]})` }
                  : undefined
              }
            />
            <div className="filter-card__name">
              <span>{preset.name}</span>
              <span className="filter-card__blurb">{preset.blurb}</span>
            </div>
            <span className="filter-card__check" aria-hidden>
              ✓
            </span>
          </button>
        ))}
      </div>
      <div style={{ marginTop: 14 }}>
        <Slider
          label="Filter intensity"
          value={intensity}
          onChange={onIntensityChange}
          disabled={filter === "none"}
          format={(v) => `${Math.round(v)}%`}
        />
      </div>
    </section>
  );
}
