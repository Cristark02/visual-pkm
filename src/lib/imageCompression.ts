export interface CompressOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  maxBytes?: number;
}

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

/**
 * Valida y comprime una imagen subida a WebP/JPEG para evitar inflar el estado,
 * el historial Undo/Redo o la exportación ZIP con archivos Base64 de varios megabytes.
 */
export async function compressImageFile(
  file: File,
  opts: CompressOptions = {}
): Promise<string> {
  if (file.type && !ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Formato de imagen no compatible o bloqueado por seguridad (usa JPG, PNG o WebP).');
  }

  const maxWidth = opts.maxWidth ?? 1600;
  const maxHeight = opts.maxHeight ?? 1600;
  const quality = opts.quality ?? 0.85;

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    reader.readAsDataURL(file);
  });

  // GIF animados o entornos sin canvas (tests) se devuelven tal cual si no exceden límite
  if (file.type === 'image/gif' || typeof document === 'undefined') {
    return rawDataUrl;
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Imagen corrupta o ilegible.'));
      el.src = rawDataUrl;
    });

    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    if (!w || !h) return rawDataUrl;

    const scale = Math.min(1, maxWidth / w, maxHeight / h);
    if (scale === 1 && file.size < 250 * 1024) {
      return rawDataUrl;
    }

    w = Math.max(1, Math.round(w * scale));
    h = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return rawDataUrl;

    ctx.drawImage(img, 0, 0, w, h);
    const outType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
    const compressed = canvas.toDataURL(outType, quality);
    return compressed.length < rawDataUrl.length ? compressed : rawDataUrl;
  } catch {
    return rawDataUrl;
  }
}
