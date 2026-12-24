import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '../lib/firebase';
import { logDiagnosticEvent } from '../lib/telemetry';
import {
  computeConstrainedDimensions,
  isSupportedImageMimeType,
  MAX_FALLBACK_DATA_URL_CHARS,
  MAX_UPLOAD_BINARY_BYTES,
} from './mediaUploadHelpers';

export interface MediaUploadOptions {
  file: File;
  storagePath: string;
  maxWidth: number;
  maxHeight: number;
  maxBinaryBytes?: number;
  maxDataUrlLength?: number;
}

export interface MediaUploadResult {
  url: string;
  storagePath?: string;
  usedFallback: boolean;
  byteSize: number;
  width: number;
  height: number;
}

interface LoadedImageSource {
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}

async function loadImageForCanvas(file: File): Promise<LoadedImageSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall back to HTMLImageElement decoding below
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to decode the selected image file.'));
      el.src = objectUrl;
    });
    return {
      width: img.naturalWidth || img.width || 1,
      height: img.naturalHeight || img.height || 1,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to compress image on canvas.'));
        }
      },
      'image/jpeg',
      quality
    );
  });
}

export async function compressImageToJpeg(options: {
  file: File;
  maxWidth: number;
  maxHeight: number;
  maxBinaryBytes?: number;
  maxDataUrlLength?: number;
}): Promise<{ blob: Blob; dataUrl: string; width: number; height: number }> {
  const {
    file,
    maxWidth,
    maxHeight,
    maxBinaryBytes = MAX_UPLOAD_BINARY_BYTES,
    maxDataUrlLength = MAX_FALLBACK_DATA_URL_CHARS,
  } = options;

  if (!isSupportedImageMimeType(file.type)) {
    throw new Error('Please choose a JPEG, PNG, or WebP image.');
  }
  if (file.size <= 0) {
    throw new Error('The selected image file is empty.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Please select an image smaller than 15 MB.');
  }

  const source = await loadImageForCanvas(file);
  try {
    let { width, height } = computeConstrainedDimensions(
      source.width,
      source.height,
      maxWidth,
      maxHeight
    );

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('HTML5 Canvas is unavailable in this browser.');
    }

    let bestBlob: Blob | null = null;
    let bestDataUrl = '';
    let bestWidth = width;
    let bestHeight = height;

    const qualitySteps = [0.84, 0.72, 0.6, 0.48, 0.36, 0.28];

    for (let scalePass = 0; scalePass < 4; scalePass += 1) {
      canvas.width = width;
      canvas.height = height;
      ctx.fillStyle = '#09090B';
      ctx.fillRect(0, 0, width, height);
      source.draw(ctx, width, height);

      for (const q of qualitySteps) {
        const blob = await canvasToJpegBlob(canvas, q);
        const dataUrl = canvas.toDataURL('image/jpeg', q);
        bestBlob = blob;
        bestDataUrl = dataUrl;
        bestWidth = width;
        bestHeight = height;

        if (blob.size <= maxBinaryBytes && dataUrl.length <= maxDataUrlLength) {
          return { blob, dataUrl, width, height };
        }
      }

      width = Math.max(120, Math.round(width * 0.78));
      height = Math.max(90, Math.round(height * 0.78));
    }

    if (!bestBlob || !bestDataUrl) {
      throw new Error('Unable to compress image.');
    }

    return {
      blob: bestBlob,
      dataUrl: bestDataUrl,
      width: bestWidth,
      height: bestHeight,
    };
  } finally {
    source.cleanup();
  }
}

async function uploadBlobWithTimeout(
  storagePath: string,
  blob: Blob,
  timeoutMs = 7000
): Promise<string> {
  const storageRef = ref(storage, storagePath);
  const uploadPromise = (async () => {
    await uploadBytes(storageRef, blob, {
      contentType: 'image/jpeg',
      cacheControl: 'public, max-age=86400',
    });
    return await getDownloadURL(storageRef);
  })();

  const timeoutPromise = new Promise<never>((_, reject) => {
    window.setTimeout(() => reject(new Error('Firebase Storage upload timed out')), timeoutMs);
  });

  return Promise.race([uploadPromise, timeoutPromise]);
}

export async function compressAndUploadMediaImage(
  options: MediaUploadOptions
): Promise<MediaUploadResult> {
  const compressed = await compressImageToJpeg({
    file: options.file,
    maxWidth: options.maxWidth,
    maxHeight: options.maxHeight,
    maxBinaryBytes: options.maxBinaryBytes,
    maxDataUrlLength: options.maxDataUrlLength,
  });

  try {
    const downloadUrl = await uploadBlobWithTimeout(options.storagePath, compressed.blob);
    return {
      url: downloadUrl,
      storagePath: options.storagePath,
      usedFallback: false,
      byteSize: compressed.blob.size,
      width: compressed.width,
      height: compressed.height,
    };
  } catch (err) {
    logDiagnosticEvent(
      'storage',
      'Storage upload fell back to compressed data URL',
      'warn',
      err
    );
    if (compressed.dataUrl.length > (options.maxDataUrlLength ?? MAX_FALLBACK_DATA_URL_CHARS)) {
      throw new Error('Compressed image exceeded the 90 KB fallback limit. Please try a simpler image.');
    }
    return {
      url: compressed.dataUrl,
      usedFallback: true,
      byteSize: compressed.blob.size,
      width: compressed.width,
      height: compressed.height,
    };
  }
}
