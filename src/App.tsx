import { useCallback, useMemo, useState } from "react";
import { Header } from "./components/Header";
import { PreviewCard } from "./components/PreviewCard";
import { Tabs } from "./components/Tabs";
import { UploadZone } from "./components/UploadZone";
import { BlurPanel } from "./components/panels/BlurPanel";
import { ColorPanel } from "./components/panels/ColorPanel";
import { ExportPanel } from "./components/panels/ExportPanel";
import { FiltersPanel } from "./components/panels/FiltersPanel";
import { useImageProcessor } from "./hooks/useImageProcessor";
import { downloadBlob, exportEdit } from "./utils/exportImage";
import type { ExportFormat } from "./utils/exportImage";
import { getPreset } from "./utils/filters";
import { loadImageFile } from "./utils/loadImage";
import {
  BLUR_TYPES,
  DEFAULT_BLUR,
  DEFAULT_COLOR_TUNE,
  DEFAULT_EDIT,
} from "./types";
import type {
  BlurState,
  ColorTuneState,
  EditorTab,
  EditState,
  FilterPresetId,
} from "./types";
import "./App.css";

export default function App() {
  const [source, setSource] = useState<ImageBitmap | null>(null);
  const [baseName, setBaseName] = useState<string>("blurroom");
  const [edit, setEdit] = useState<EditState>(DEFAULT_EDIT);
  const [tab, setTab] = useState<EditorTab>("blur");
  const [loadingImage, setLoadingImage] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("jpg");

  const { canvasRef, processing } = useImageProcessor({
    source,
    state: edit,
  });

  const handleFile = useCallback(async (file: File) => {
    setErrorMsg(null);
    setLoadingImage(true);
    try {
      const loaded = await loadImageFile(file);
      setSource((prev) => {
        // Free the previous bitmap to avoid memory leaks on replace.
        prev?.close?.();
        return loaded.bitmap;
      });
      setBaseName(loaded.baseName);
      setEdit(DEFAULT_EDIT);
      setTab("blur");
    } catch (err) {
      console.error(err);
      setErrorMsg(
        err instanceof Error ? err.message : "Couldn't open that image."
      );
    } finally {
      setLoadingImage(false);
    }
  }, []);

  const handleReplace = useCallback(() => {
    // Re-trigger the upload flow.
    const input = document.createElement("input");
    input.type = "file";
    input.accept =
      "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif";
    input.onchange = () => {
      const f = input.files?.[0];
      if (f) void handleFile(f);
    };
    input.click();
  }, [handleFile]);

  const handleResetAll = useCallback(() => {
    setEdit(DEFAULT_EDIT);
  }, []);

  const handleBlurChange = useCallback((next: BlurState) => {
    setEdit((prev) => ({ ...prev, blur: next }));
  }, []);
  const handleBlurReset = useCallback(() => {
    setEdit((prev) => ({ ...prev, blur: { ...DEFAULT_BLUR } }));
  }, []);

  const handleFilterChange = useCallback((id: FilterPresetId) => {
    setEdit((prev) => ({ ...prev, filter: id }));
  }, []);
  const handleIntensityChange = useCallback((v: number) => {
    setEdit((prev) => ({ ...prev, filterIntensity: v }));
  }, []);
  const handleFiltersReset = useCallback(() => {
    setEdit((prev) => ({ ...prev, filter: "none", filterIntensity: 75 }));
  }, []);

  const handleColorChange = useCallback((next: ColorTuneState) => {
    setEdit((prev) => ({ ...prev, colorTune: next }));
  }, []);
  const handleColorReset = useCallback(() => {
    setEdit((prev) => ({ ...prev, colorTune: { ...DEFAULT_COLOR_TUNE } }));
  }, []);

  const handleExport = useCallback(async () => {
    if (!source) return;
    try {
      const { blob, filename } = await exportEdit(source, edit, {
        format: exportFormat,
        baseName,
      });
      downloadBlob(blob, filename);
    } catch (err) {
      console.error(err);
      setErrorMsg("Export failed — try a smaller image.");
    }
  }, [source, edit, exportFormat, baseName]);

  const filterPreset = useMemo(() => getPreset(edit.filter), [edit.filter]);
  const blurTypeName = useMemo(
    () =>
      BLUR_TYPES.find((t) => t.id === edit.blur.type)?.name ?? "Motion",
    [edit.blur.type]
  );

  return (
    <div className="app">
      <Header
        hasImage={!!source}
        onReplace={handleReplace}
        onResetAll={handleResetAll}
      />

      {!source ? (
        <UploadZone onFile={handleFile} loading={loadingImage} />
      ) : (
        <main className="app__main">
          <PreviewCard
            editedCanvasRef={canvasRef}
            original={source}
            processing={processing}
          />

          <Tabs value={tab} onChange={setTab} />

          <div className="app__panel">
            {tab === "blur" ? (
              <BlurPanel
                value={edit.blur}
                onChange={handleBlurChange}
                onReset={handleBlurReset}
              />
            ) : null}
            {tab === "filters" ? (
              <FiltersPanel
                source={source}
                filter={edit.filter}
                intensity={edit.filterIntensity}
                onFilterChange={handleFilterChange}
                onIntensityChange={handleIntensityChange}
                onReset={handleFiltersReset}
              />
            ) : null}
            {tab === "color" ? (
              <ColorPanel
                value={edit.colorTune}
                onChange={handleColorChange}
                onReset={handleColorReset}
              />
            ) : null}
            {tab === "export" ? (
              <ExportPanel
                format={exportFormat}
                onFormatChange={setExportFormat}
                sourceWidth={source.width}
                sourceHeight={source.height}
                filterName={filterPreset.name}
                filterIntensity={edit.filterIntensity}
                blurTypeName={blurTypeName}
                blurIntensity={edit.blur.intensity}
                onExport={handleExport}
              />
            ) : null}
          </div>

          {/* Sticky bottom export button — quick access on mobile from any tab. */}
          <div className="app__sticky-bar">
            <button
              type="button"
              className="sticky-export"
              onClick={() => {
                if (tab === "export") void handleExport();
                else setTab("export");
              }}
            >
              <span className="sticky-export__label">
                {tab === "export" ? "Save image" : "Save"}
              </span>
              <span className="sticky-export__arrow" aria-hidden>
                ↓
              </span>
            </button>
          </div>
        </main>
      )}

      {errorMsg ? (
        <div role="alert" className="app__toast">
          {errorMsg}
          <button
            type="button"
            className="app__toast-close"
            onClick={() => setErrorMsg(null)}
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <footer className="app__footer">
        <span>Blurroom</span>
        <span aria-hidden>·</span>
        <span>Photos stay on this device</span>
      </footer>
    </div>
  );
}
