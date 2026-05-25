import { Slider } from "../Slider";
import type { ColorTuneState } from "../../types";
import "./panels.css";

interface ColorPanelProps {
  value: ColorTuneState;
  onChange: (next: ColorTuneState) => void;
  onReset: () => void;
}

const BANDS: {
  key: keyof ColorTuneState;
  label: string;
  swatch: string;
}[] = [
  { key: "reds", label: "Reds", swatch: "#d65947" },
  { key: "oranges", label: "Oranges", swatch: "#e09245" },
  { key: "yellows", label: "Yellows", swatch: "#d8b94a" },
  { key: "greens", label: "Greens", swatch: "#74a26a" },
  { key: "blues", label: "Blues", swatch: "#4f7faa" },
  { key: "purples", label: "Purples", swatch: "#8e6db0" },
];

export function ColorPanel({ value, onChange, onReset }: ColorPanelProps) {
  return (
    <section className="panel" aria-labelledby="color-title">
      <header className="panel__head">
        <h2 className="panel__title" id="color-title">
          Color tuning
        </h2>
        <button type="button" className="panel__reset" onClick={onReset}>
          Reset
        </button>
      </header>
      <p className="panel__sub">
        Pull individual color families toward gray. Pleasingly useful for taming
        loud greens, calming reds in skin, or stylizing skies.
      </p>
      <div className="panel__grid">
        {BANDS.map((band) => (
          <Slider
            key={band.key}
            label={band.label}
            swatch={band.swatch}
            value={value[band.key]}
            onChange={(v) => onChange({ ...value, [band.key]: v })}
            min={0}
            max={100}
            format={(v) => `−${Math.round(v)}%`}
          />
        ))}
      </div>
    </section>
  );
}
