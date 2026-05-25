import { useState } from "react";
import "./panels.css";
import type { ExportFormat } from "../../utils/exportImage";

interface ExportPanelProps {
  format: ExportFormat;
  onFormatChange: (f: ExportFormat) => void;
  sourceWidth: number;
  sourceHeight: number;
  filterName: string;
  filterIntensity: number;
  blurTypeName: string;
  blurIntensity: number;
  onExport: () => Promise<void> | void;
}

export function ExportPanel({
  format,
  onFormatChange,
  sourceWidth,
  sourceHeight,
  filterName,
  filterIntensity,
  blurTypeName,
  blurIntensity,
  onExport,
}: ExportPanelProps) {
  const [exporting, setExporting] = useState(false);
  const megapixels = ((sourceWidth * sourceHeight) / 1_000_000).toFixed(1);

  async function handle() {
    if (exporting) return;
    setExporting(true);
    try {
      await onExport();
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="export-title">
      <header className="panel__head">
        <h2 className="panel__title" id="export-title">
          Export
        </h2>
      </header>
      <p className="panel__sub">
        Saved at full resolution with every edit baked in — blur, filter, and
        color tuning.
      </p>
      <div className="export-grid">
        <button
          type="button"
          className={`format-card${format === "jpg" ? " is-active" : ""}`}
          onClick={() => onFormatChange("jpg")}
        >
          <span className="format-card__name">JPG</span>
          <span className="format-card__hint">Smaller file · 94% quality</span>
        </button>
        <button
          type="button"
          className={`format-card${format === "png" ? " is-active" : ""}`}
          onClick={() => onFormatChange("png")}
        >
          <span className="format-card__name">PNG</span>
          <span className="format-card__hint">Lossless · larger file</span>
        </button>
      </div>
      <dl className="export-meta">
        <span className="export-meta__pair">
          <dt>Resolution</dt>
          <dd>
            {sourceWidth.toLocaleString()} × {sourceHeight.toLocaleString()} ·{" "}
            {megapixels} MP
          </dd>
        </span>
        <span className="export-meta__pair">
          <dt>Filter</dt>
          <dd>
            {filterName}
            {filterName !== "Original" ? ` · ${Math.round(filterIntensity)}%` : ""}
          </dd>
        </span>
        <span className="export-meta__pair">
          <dt>Blur</dt>
          <dd>
            {blurIntensity > 0
              ? `${blurTypeName} · ${Math.round(blurIntensity)}`
              : "Off"}
          </dd>
        </span>
      </dl>
      <button
        type="button"
        className="export-button"
        onClick={handle}
        disabled={exporting}
        style={{
          marginTop: 18,
          width: "100%",
          padding: "14px 18px",
          fontSize: 15,
          fontWeight: 500,
          color: "var(--bg)",
          background: "var(--ink)",
          borderRadius: 999,
          boxShadow: "var(--shadow-md)",
        }}
      >
        {exporting ? "Preparing…" : `Save ${format.toUpperCase()}`}
      </button>
    </section>
  );
}
