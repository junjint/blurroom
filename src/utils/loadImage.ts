/**
 * File → ImageBitmap loader with HEIC fallback.
 *
 * Most modern browsers can decode JPG/PNG/WebP natively. iOS HEIC images
 * aren't supported on Chrome/desktop, so we feature-detect and fall back to
 * a JS decoder when needed.
 */

export interface LoadedImage {
  /** Decoded source ready to draw to a canvas. */
  bitmap: ImageBitmap;
  /** Original (or converted) MIME type — useful for export defaults. */
  mime: string;
  /** Filename minus extension, for export naming. */
  baseName: string;
}

const HEIC_TYPES = new Set([
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
]);

export async function loadImageFile(file: File): Promise<LoadedImage> {
  const lowerName = file.name.toLowerCase();
  const isHeicByExt =
    lowerName.endsWith(".heic") || lowerName.endsWith(".heif");
  const isHeic = HEIC_TYPES.has(file.type) || isHeicByExt;

  let blob: Blob = file;
  let mime = file.type || "image/jpeg";

  if (isHeic) {
    try {
      // Lazy-load the polyfill — it's ~600 kb and only needed for HEIC.
      const mod = await import("heic2any");
      const heic2any = mod.default ?? mod;
      const converted = await heic2any({
        blob: file,
        toType: "image/jpeg",
        quality: 0.92,
      });
      blob = Array.isArray(converted) ? converted[0] : converted;
      mime = "image/jpeg";
    } catch (err) {
      // Some browsers (Safari) can decode HEIC natively even without
      // heic2any — fall through and let the browser try.
      console.warn("HEIC conversion failed, trying native decode", err);
    }
  }

  const bitmap = await createImageBitmap(blob, {
    imageOrientation: "from-image",
  });

  const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
  return { bitmap, mime, baseName };
}
