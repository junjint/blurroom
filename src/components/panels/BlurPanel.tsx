import { AngleControl } from "../AngleControl";
import { Slider } from "../Slider";
import type { BlurState } from "../../types";
import "./panels.css";

interface BlurPanelProps {
  value: BlurState;
  onChange: (next: BlurState) => void;
  onReset: () => void;
}

export function BlurPanel({ value, onChange, onReset }: BlurPanelProps) {
  return (
    <section className="panel" aria-labelledby="blur-title">
      <header className="panel__head">
        <h2 className="panel__title" id="blur-title">
          Motion blur
        </h2>
        <button type="button" className="panel__reset" onClick={onReset}>
          Reset
        </button>
      </header>
      <p className="panel__sub">
        Add a cinematic sweep. Direction sets where the motion travels, softness
        smooths the trailing edge.
      </p>
      <div className="panel__grid">
        <Slider
          label="Intensity"
          value={value.intensity}
          onChange={(v) => onChange({ ...value, intensity: v })}
          format={(v) => `${Math.round(v)}`}
        />
        <Slider
          label="Softness"
          value={value.softness}
          onChange={(v) => onChange({ ...value, softness: v })}
        />
        <AngleControl
          angle={value.angle}
          onChange={(deg) => onChange({ ...value, angle: deg })}
        />
      </div>
    </section>
  );
}
