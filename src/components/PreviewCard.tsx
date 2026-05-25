import { useEffect, useRef, useState } from "react";
import "./PreviewCard.css";

interface PreviewCardProps {
  /** The processed (edited) canvas — rendered live. */
  editedCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  /** The original ImageBitmap, used for before/after comparison. */
  original: ImageBitmap | null;
  processing: boolean;
}

export function PreviewCard({
  editedCanvasRef,
  original,
  processing,
}: PreviewCardProps) {
  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [comparing, setComparing] = useState(false);

  // Paint the original onto its own canvas so the press-and-hold compare can
  // simply fade between two canvases (cheaper than re-decoding).
  useEffect(() => {
    if (!original || !originalCanvasRef.current) return;
    const c = originalCanvasRef.current;
    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(original.width, original.height));
    c.width = Math.round(original.width * scale);
    c.height = Math.round(original.height * scale);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(original, 0, 0, c.width, c.height);
  }, [original]);

  const aspect =
    original && original.height > 0 ? original.width / original.height : 4 / 5;

  function startCompare(e: React.PointerEvent) {
    e.preventDefault();
    setComparing(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function endCompare(e: React.PointerEvent) {
    setComparing(false);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="preview-card">
      <div
        className="preview-card__frame"
        style={{ aspectRatio: aspect }}
      >
        <canvas
          ref={originalCanvasRef}
          className="preview-card__canvas preview-card__canvas--original"
          aria-hidden={!comparing}
        />
        <canvas
          ref={editedCanvasRef}
          className={`preview-card__canvas preview-card__canvas--edited${
            comparing ? " is-hidden" : ""
          }`}
          aria-label="Edited preview"
        />
        <div
          className={`preview-card__badge${comparing ? " is-original" : ""}`}
          aria-live="polite"
        >
          {comparing ? "Original" : "Edited"}
        </div>
        {processing && !comparing ? (
          <div className="preview-card__loading" aria-hidden>
            <span />
          </div>
        ) : null}
      </div>
      <div className="preview-card__footer">
        <button
          type="button"
          className="compare-button"
          onPointerDown={startCompare}
          onPointerUp={endCompare}
          onPointerCancel={endCompare}
          onPointerLeave={(e) => comparing && endCompare(e)}
        >
          <span className="compare-button__dot" aria-hidden />
          Hold to compare
        </button>
      </div>
    </div>
  );
}
