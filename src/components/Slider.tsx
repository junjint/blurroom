import "./Slider.css";

interface SliderProps {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Optional custom formatter for the displayed numeric value. */
  format?: (v: number) => string;
  /** Visual hint that the slider is bipolar (e.g. -100..100). */
  bipolar?: boolean;
  disabled?: boolean;
  /** Small subtitle / description text below the label. */
  hint?: string;
  /** Optional color swatch dot at the start of the label (for color tune). */
  swatch?: string;
}

export function Slider({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  format,
  bipolar,
  disabled,
  hint,
  swatch,
}: SliderProps) {
  const display = format ? format(value) : `${Math.round(value)}`;
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label
      className={`slider${disabled ? " slider--disabled" : ""}${
        bipolar ? " slider--bipolar" : ""
      }`}
    >
      <div className="slider__header">
        <span className="slider__label">
          {swatch ? (
            <span
              className="slider__swatch"
              aria-hidden
              style={{ background: swatch }}
            />
          ) : null}
          <span>{label}</span>
          {hint ? <span className="slider__hint">{hint}</span> : null}
        </span>
        <span className="slider__value">{display}</span>
      </div>
      <div className="slider__track-wrap" style={{ ["--slider-pct" as string]: `${pct}%` }}>
        {bipolar ? <span className="slider__center" aria-hidden /> : null}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="slider__input"
        />
        <span
          className="slider__fill"
          aria-hidden
        />
      </div>
    </label>
  );
}
