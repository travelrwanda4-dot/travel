const OPTIMIZE_MAX_DIMENSION = 1800;
const SKIP_IF_SMALLER_BYTES = 900 * 1024; // 900 KB
const TARGET_MAX_UPLOAD_BYTES = 3.5 * 1024 * 1024; // Stay safely under 4.5 MB serverless limits

const SERVER_ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export interface OptimizedImageResult {
  file: File;
  originalBytes: number;
  finalBytes: number;
  wasCompressed: boolean;
}

function loadImageElement(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Unable to decode image file."));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function replaceExtension(filename: string, ext: string): string {
  const base = filename.replace(/\.[^/.]+$/, "") || "vehicle-photo";
  return `${base}.${ext}`;
}

/**
 * Resizes and compresses a vehicle photo in the browser before uploading to
 * `/api/admin/upload` -> Cloudinary, keeping dimensions crisp (max 1800px)
 * and payload size safely below hosting limits.
 */
export async function optimizeVehicleImageFile(
  file: File
): Promise<OptimizedImageResult> {
  const originalBytes = file.size;

  let loaded: Awaited<ReturnType<typeof loadImageElement>>;
  try {
    loaded = await loadImageElement(file);
  } catch {
    return {
      file,
      originalBytes,
      finalBytes: originalBytes,
      wasCompressed: false,
    };
  }

  try {
    const { width, height, draw } = loaded;
    const longestEdge = Math.max(width, height);
    const isAllowedFormat = SERVER_ALLOWED_TYPES.has(file.type);

    if (
      isAllowedFormat &&
      originalBytes <= SKIP_IF_SMALLER_BYTES &&
      longestEdge <= OPTIMIZE_MAX_DIMENSION
    ) {
      return {
        file,
        originalBytes,
        finalBytes: originalBytes,
        wasCompressed: false,
      };
    }

    const scale =
      longestEdge > OPTIMIZE_MAX_DIMENSION
        ? OPTIMIZE_MAX_DIMENSION / longestEdge
        : 1;
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return {
        file,
        originalBytes,
        finalBytes: originalBytes,
        wasCompressed: false,
      };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    draw(ctx, targetWidth, targetHeight);

    let bestBlob: Blob | null = null;
    let bestExt = "webp";

    for (const quality of [0.86, 0.76, 0.65]) {
      const webpBlob = await canvasToBlob(canvas, "image/webp", quality);
      if (webpBlob && webpBlob.size > 0) {
        bestBlob = webpBlob;
        bestExt = "webp";
        if (webpBlob.size <= TARGET_MAX_UPLOAD_BYTES) break;
      }
    }

    if (!bestBlob) {
      const jpegBlob = await canvasToBlob(canvas, "image/jpeg", 0.85);
      if (jpegBlob && jpegBlob.size > 0) {
        bestBlob = jpegBlob;
        bestExt = "jpg";
      }
    }

    if (!bestBlob) {
      return {
        file,
        originalBytes,
        finalBytes: originalBytes,
        wasCompressed: false,
      };
    }

    // Keep original if it is already smaller, within dimensions, and in an allowed format
    if (
      isAllowedFormat &&
      longestEdge <= OPTIMIZE_MAX_DIMENSION &&
      bestBlob.size >= originalBytes
    ) {
      return {
        file,
        originalBytes,
        finalBytes: originalBytes,
        wasCompressed: false,
      };
    }

    const optimizedFile = new File(
      [bestBlob],
      replaceExtension(file.name, bestExt),
      {
        type: bestBlob.type || (bestExt === "webp" ? "image/webp" : "image/jpeg"),
        lastModified: Date.now(),
      }
    );

    return {
      file: optimizedFile,
      originalBytes,
      finalBytes: optimizedFile.size,
      wasCompressed: optimizedFile.size < originalBytes,
    };
  } finally {
    loaded.cleanup();
  }
}

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
