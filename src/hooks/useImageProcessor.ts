/**
 * Schedules canvas re-renders whenever the EditState changes.
 *
 * Strategy:
 *   - Live previews always render at a reduced `previewMaxDim` so even big
 *     photos stay snappy while sliders are moving.
 *   - We coalesce work via `requestAnimationFrame` — multiple slider updates
 *     inside one frame collapse to a single render.
 *   - A `processing` flag flips on while a render is in flight so the UI can
 *     show a subtle loading state on bigger images.
 */

import { useEffect, useRef, useState } from "react";
import { renderEdit } from "../utils/imageProcessor";
import type { EditState } from "../types";

export interface UseImageProcessorOptions {
  source: ImageBitmap | null;
  state: EditState;
  previewMaxDim?: number;
}

export function useImageProcessor({
  source,
  state,
  previewMaxDim = 1280,
}: UseImageProcessorOptions): {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  processing: boolean;
} {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [processing, setProcessing] = useState(false);
  const rafRef = useRef<number | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (!source || !canvasRef.current) return;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    setProcessing(true);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      if (!canvasRef.current) return;
      try {
        renderEdit(source, canvasRef.current, stateRef.current, {
          maxDimension: previewMaxDim,
        });
      } finally {
        setProcessing(false);
      }
    });
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [source, state, previewMaxDim]);

  return { canvasRef, processing };
}
