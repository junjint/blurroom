import { AngleControl } from "../AngleControl";
import { Slider } from "../Slider";
import { BLUR_TYPES, type BlurState, type BlurType } from "../../types";
import "./panels.css";

interface BlurPanelProps {
  value: BlurState;
  onChange: (next: BlurState) => void;
  onReset: () => void;
}

const TYPE_HINTS: Record<BlurType, string> = {
  motion:
    "Directional sweep — great for panning shots and light trails. Angle sets travel direction.",
  gaussian:
    "Even, lens-like softness across the whole frame. Simple and clean.",
  zoom:
    "Streaks radiating from a focal point — rush toward or away from the subject.",
  radial:
    "Spin blur around a pivot — long-exposure rotation or subtle swirl.",
  tiltShift:
    "Keep a horizontal band sharp while the rest falls off — miniature / focus-plane look.",
};

export function BlurPanel({ value, onChange, onReset }: BlurPanelProps) {
  const active = BLUR_TYPES.find((t) => t.id === value.type) ?? BLUR_TYPES[0];

  function setType(type: BlurType) {
    onChange({ ...value, type });
  }

  return (
    <section className="panel" aria-labelledby="blur-title">
      <header className="panel__head">
        <h2 className="panel__title" id="blur-title">
          Blur
        </h2>
        <button type="button" className="panel__reset" onClick={onReset}>
          Reset
        </button>
      </header>

      <div className="blur-type-grid" role="listbox" aria-label="Blur type">
        {BLUR_TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            role="option"
            aria-selected={value.type === t.id}
            className={`blur-type-card${value.type === t.id ? " is-active" : ""}`}
            onClick={() => setType(t.id)}
          >
            <span className="blur-type-card__name">{t.name}</span>
            <span className="blur-type-card__blurb">{t.blurb}</span>
          </button>
        ))}
      </div>

      <p className="panel__sub">{TYPE_HINTS[value.type]}</p>

      <div className="panel__grid">
        <Slider
          label="Intensity"
          value={value.intensity}
          onChange={(v) => onChange({ ...value, intensity: v })}
          format={(v) => `${Math.round(v)}`}
        />

        {value.type === "motion" || value.type === "tiltShift" ? (
          <AngleControl
            angle={value.angle}
            onChange={(deg) => onChange({ ...value, angle: deg })}
          />
        ) : null}

        {value.type === "motion" ||
        value.type === "zoom" ||
        value.type === "radial" ? (
          <Slider
            label="Softness"
            value={value.softness}
            onChange={(v) => onChange({ ...value, softness: v })}
            hint="sample falloff"
          />
        ) : null}

        {value.type === "zoom" || value.type === "radial" ? (
          <>
            <Slider
              label="Origin X"
              value={value.centerX}
              onChange={(v) => onChange({ ...value, centerX: v })}
              format={(v) => `${Math.round(v)}%`}
            />
            <Slider
              label="Origin Y"
              value={value.centerY}
              onChange={(v) => onChange({ ...value, centerY: v })}
              format={(v) => `${Math.round(v)}%`}
            />
          </>
        ) : null}

        {value.type === "tiltShift" ? (
          <>
            <Slider
              label="Band position"
              value={value.focusPosition}
              onChange={(v) => onChange({ ...value, focusPosition: v })}
              format={(v) => `${Math.round(v)}%`}
              hint="vertical center"
            />
            <Slider
              label="Band size"
              value={value.focusSize}
              onChange={(v) => onChange({ ...value, focusSize: v })}
              format={(v) => `${Math.round(v)}%`}
              hint="sharp area"
            />
          </>
        ) : null}
      </div>

      <p className="blur-panel__active" aria-live="polite">
        {active.name}
        {value.intensity > 0 ? ` · ${Math.round(value.intensity)}%` : " · off"}
      </p>
    </section>
  );
}
