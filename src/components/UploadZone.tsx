import { useRef, useState } from "react";
import "./UploadZone.css";

interface UploadZoneProps {
  onFile: (file: File) => void;
  loading?: boolean;
}

export function UploadZone({ onFile, loading }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);

  function handleSelect() {
    inputRef.current?.click();
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onFile(file);
    e.target.value = "";
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  }

  return (
    <div
      className={`upload-zone${dragOver ? " upload-zone--drag" : ""}${
        loading ? " upload-zone--loading" : ""
      }`}
      onClick={handleSelect}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleSelect();
        }
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
        hidden
        onChange={handleChange}
      />
      <div className="upload-zone__art" aria-hidden>
        <div className="upload-zone__frame">
          <div className="upload-zone__corner upload-zone__corner--tl" />
          <div className="upload-zone__corner upload-zone__corner--tr" />
          <div className="upload-zone__corner upload-zone__corner--bl" />
          <div className="upload-zone__corner upload-zone__corner--br" />
          <div className="upload-zone__dot" />
        </div>
      </div>
      <div className="upload-zone__copy">
        <h2 className="upload-zone__title">Open an image</h2>
        <p className="upload-zone__sub">
          JPG, PNG, WebP or HEIC. Edits stay on your device — nothing is
          uploaded.
        </p>
      </div>
      <div className="upload-zone__cta">
        <span className="upload-zone__button">
          {loading ? "Loading…" : "Choose photo"}
        </span>
        <span className="upload-zone__hint">or drop a file</span>
      </div>
    </div>
  );
}
