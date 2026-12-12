export function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.readAsDataURL(file);
  });
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image.'));
    img.src = src;
  });
}

/**
 * Export a canvas as a cropped, centered, square PNG.
 * - Finds bounding box of drawn ink (non-white pixels)
 * - Adds padding
 * - Centers on a square white canvas
 */
export async function exportCanvasAsPng(
  sourceCanvas: HTMLCanvasElement,
  size = 512,
  paddingRatio = 0.18,
): Promise<Blob> {
  const src = sourceCanvas.getContext('2d');
  if (!src) throw new Error('Canvas not available');

  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const { data } = src.getImageData(0, 0, w, h);

  let minX = w, minY = h, maxX = 0, maxY = 0, found = false;
  // Detect "ink": pixels that are meaningfully darker than white background.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      const brightness = (r + g + b) / 3;
      const isInk = a > 10 && brightness < 245;
      if (isInk) {
        found = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  // If nothing drawn, export a blank white square.
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const ctx = out.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);

  if (!found) {
    return canvasToBlob(out);
  }

  const inkW = maxX - minX + 1;
  const inkH = maxY - minY + 1;
  const side = Math.max(inkW, inkH);
  const pad = Math.round(side * paddingRatio);
  const cropSide = side + pad * 2;

  // Source crop square centered on ink bounding box
  const cx = minX + inkW / 2;
  const cy = minY + inkH / 2;
  const sx = Math.round(cx - cropSide / 2);
  const sy = Math.round(cy - cropSide / 2);

  // Draw onto white square, handling crop going outside source bounds.
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(sourceCanvas, sx, sy, cropSide, cropSide, 0, 0, size, size);

  return canvasToBlob(out);
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/png', quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not export image.'))), type, quality);
  });
}

export async function cropImageToSquare(dataUrl: string): Promise<string> {
  const img = await loadImage(dataUrl);
  const side = Math.min(img.width, img.height);
  const sx = (img.width - side) / 2;
  const sy = (img.height - side) / 2;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.drawImage(img, sx, sy, side, side, 0, 0, 1024, 1024);
  return canvas.toDataURL('image/png');
}

export async function rotateImage(dataUrl: string, degrees: number): Promise<string> {
  const img = await loadImage(dataUrl);
  const radians = (degrees * Math.PI) / 180;
  const swap = Math.abs(degrees % 180) === 90;
  const canvas = document.createElement('canvas');
  canvas.width = swap ? img.height : img.width;
  canvas.height = swap ? img.width : img.height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(radians);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);
  return canvas.toDataURL('image/png');
}

/** Crop with a user-selected rectangle (in source image pixels). */
export async function cropImageToRect(
  dataUrl: string,
  rect: { x: number; y: number; w: number; h: number },
  outSize = 1024,
): Promise<string> {
  const img = await loadImage(dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = outSize;
  canvas.height = outSize;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outSize, outSize);
  const side = Math.max(1, Math.min(rect.w, rect.h));
  ctx.drawImage(img, rect.x, rect.y, side, side, 0, 0, outSize, outSize);
  return canvas.toDataURL('image/png');
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [meta, b64] = dataUrl.split(',');
  const mime = /data:(.*?);/.exec(meta)?.[1] || 'image/png';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}
