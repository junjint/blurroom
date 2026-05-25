/**
 * High-resolution export. Re-renders the edit at full source resolution and
 * downloads it. Format: PNG (lossless) or JPEG (configurable quality).
 */

import { renderEdit } from "./imageProcessor";
import type { EditState } from "../types";

export type ExportFormat = "png" | "jpg";

export interface ExportOptions {
  format: ExportFormat;
  /** JPEG quality 0..1 (ignored for PNG). */
  quality?: number;
  /** Filename prefix — extension is appended. */
  baseName?: string;
  /** Optional max output dimension (defaults to full source resolution). */
  maxDimension?: number;
}

export async function exportEdit(
  source: ImageBitmap,
  state: EditState,
  options: ExportOptions
): Promise<{ blob: Blob; filename: string }> {
  const canvas = document.createElement("canvas");
  renderEdit(source, canvas, state, {
    maxDimension: options.maxDimension ?? Math.max(source.width, source.height),
  });

  const mime = options.format === "png" ? "image/png" : "image/jpeg";
  const quality = options.format === "jpg" ? options.quality ?? 0.94 : undefined;

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Export failed"))),
      mime,
      quality
    );
  });

  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const ext = options.format === "png" ? "png" : "jpg";
  const filename = `${options.baseName ?? "blurroom"}-${stamp}.${ext}`;
  return { blob, filename };
}

/** Trigger a browser download for the given Blob. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
