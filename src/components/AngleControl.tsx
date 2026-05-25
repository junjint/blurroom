import { useCallback, useRef } from "react";
import "./AngleControl.css";

interface AngleControlProps {
  angle: number;
  onChange: (deg: number) => void;
}

const QUICK_ANGLES = [0, 45, 90, 135];

export function AngleControl({ angle, onChange }: AngleControlProps) {
  const dialRef = useRef<HTMLDivElement | null>(null);

  const updateFromEvent = useCallback(
    (clientX: number, clientY: number) => {
      const dial = dialRef.current;
      if (!dial) return;
      const rect = dial.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      onChange(deg);
    },
    [onChange]
  );

  function handlePointerDown(e: React.PointerEvent) {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    updateFromEvent(e.clientX, e.clientY);
  }
  function handlePointerMove(e: React.PointerEvent) {
    if ((e.buttons & 1) === 0) return;
    updateFromEvent(e.clientX, e.clientY);
  }

  return (
    <div className="angle">
      <div className="angle__heading">
        <span className="slider__label">Direction</span>
        <span className="slider__value">{Math.round(angle)}°</span>
      </div>
      <div
        ref={dialRef}
        className="angle__dial"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        role="slider"
        aria-label="Blur angle"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(angle)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            onChange((angle - 5 + 360) % 360);
          }
          if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            onChange((angle + 5) % 360);
          }
        }}
      >
        <div className="angle__ring" aria-hidden />
        <div
          className="angle__needle"
          style={{ transform: `translate(-50%, -50%) rotate(${angle}deg)` }}
          aria-hidden
        >
          <span />
        </div>
        <div className="angle__hub" aria-hidden />
        <div className="angle__ticks" aria-hidden>
          <span style={{ transform: "translate(-50%,-50%) rotate(0deg) translateY(-32px)" }} />
          <span style={{ transform: "translate(-50%,-50%) rotate(90deg) translateY(-32px)" }} />
          <span style={{ transform: "translate(-50%,-50%) rotate(180deg) translateY(-32px)" }} />
          <span style={{ transform: "translate(-50%,-50%) rotate(270deg) translateY(-32px)" }} />
        </div>
      </div>
      <div className="angle__quick">
        {QUICK_ANGLES.map((a) => (
          <button
            key={a}
            type="button"
            className={`angle__chip${
              Math.round(angle) % 180 === a % 180 ? " is-active" : ""
            }`}
            onClick={() => onChange(a)}
          >
            {a}°
          </button>
        ))}
      </div>
    </div>
  );
}
