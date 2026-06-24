import type { OutputFormat } from "@/lib/types";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${value.toFixed(value >= 10 ? 1 : 2)} ${units[unitIndex]}`;
}

export function isSupportedImage(file: File) {
  return ["image/png", "image/jpeg", "image/webp"].includes(file.type);
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("图片读取失败"));
    reader.readAsDataURL(file);
  });
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("图片加载失败"));
    img.src = src;
  });
}

export async function getImageDimensions(src: string) {
  const img = await loadImage(src);
  return {
    width: img.naturalWidth,
    height: img.naturalHeight
  };
}

export async function dataUrlToFile(
  dataUrl: string,
  filename: string,
  fallbackType = "image/png"
) {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const type = blob.type || fallbackType;
  return new File([blob], filename, { type });
}

export async function resizeDataUrlForEdit(dataUrl: string, maxLongEdge = 1536) {
  const image = await loadImage(dataUrl);
  const longEdge = Math.max(image.naturalWidth, image.naturalHeight);

  if (longEdge <= maxLongEdge) {
    return {
      dataUrl,
      width: image.naturalWidth,
      height: image.naturalHeight,
      resized: false
    };
  }

  const scale = maxLongEdge / longEdge;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    return {
      dataUrl,
      width: image.naturalWidth,
      height: image.naturalHeight,
      resized: false
    };
  }

  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

  return {
    dataUrl: canvas.toDataURL("image/jpeg", 0.9),
    width: canvas.width,
    height: canvas.height,
    resized: true
  };
}

export async function prepareImageForEdit(
  dataUrl: string,
  filename = "edit-input.jpg",
  maxLongEdge = 1536
) {
  const resized = await resizeDataUrlForEdit(dataUrl, maxLongEdge);
  const file = await dataUrlToFile(resized.dataUrl, filename, "image/jpeg");

  return {
    ...resized,
    file
  };
}

export async function applyLocalColorEnhance(dataUrl: string) {
  const image = await loadImage(dataUrl);
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  if (!ctx) return dataUrl;

  ctx.drawImage(image, 0, 0);
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = frame.data;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    r = (r - 128) * 1.06 + 128 + 3;
    g = (g - 128) * 1.04 + 128 + 2;
    b = (b - 128) * 1.04 + 128 + 1;

    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (luminance < 72) {
      r += 8;
      g += 8;
      b += 8;
    }
    if (luminance > 215) {
      r -= 4;
      g -= 4;
      b -= 4;
    }

    data[i] = Math.max(0, Math.min(255, r));
    data[i + 1] = Math.max(0, Math.min(255, g));
    data[i + 2] = Math.max(0, Math.min(255, b));
  }

  ctx.putImageData(frame, 0, 0);
  return canvas.toDataURL("image/jpeg", 0.94);
}

export async function convertDataUrl(
  dataUrl: string,
  format: OutputFormat
): Promise<string> {
  if (format === "png" && dataUrl.startsWith("data:image/png")) {
    return dataUrl;
  }

  const image = await loadImage(dataUrl);
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d");

  if (!ctx) return dataUrl;

  if (format === "jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  ctx.drawImage(image, 0, 0);
  return canvas.toDataURL(`image/${format}`, format === "jpeg" ? 0.94 : 0.96);
}

export function downloadDataUrl(dataUrl: string, format: OutputFormat) {
  const link = document.createElement("a");
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  link.href = dataUrl;
  link.download = `ai-picture-edit-${timestamp}.${format === "jpeg" ? "jpg" : format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function makeThumbnail(dataUrl: string, size = 160) {
  const image = await loadImage(dataUrl);
  const scale = Math.min(size / image.naturalWidth, size / image.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas.getContext("2d");

  if (!ctx) return dataUrl;

  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.8);
}

export function transparentMaskToUploadDataUrl(maskDataUrl: string) {
  return maskDataUrl;
}

export async function createOpenAIMaskFromPaint(
  maskDataUrl: string,
  width: number,
  height: number
) {
  const mask = await loadImage(maskDataUrl);
  const sourceCanvas = document.createElement("canvas");
  sourceCanvas.width = width;
  sourceCanvas.height = height;
  const sourceCtx = sourceCanvas.getContext("2d", { willReadFrequently: true });

  if (!sourceCtx) return null;

  sourceCtx.drawImage(mask, 0, 0, width, height);
  const source = sourceCtx.getImageData(0, 0, width, height);
  const outputCanvas = document.createElement("canvas");
  outputCanvas.width = width;
  outputCanvas.height = height;
  const outputCtx = outputCanvas.getContext("2d");

  if (!outputCtx) return null;

  const output = outputCtx.createImageData(width, height);
  let paintedPixels = 0;

  for (let i = 0; i < source.data.length; i += 4) {
    const alpha = source.data[i + 3];
    const painted = alpha > 8;

    output.data[i] = 0;
    output.data[i + 1] = 0;
    output.data[i + 2] = 0;
    output.data[i + 3] = painted ? 0 : 255;

    if (painted) paintedPixels += 1;
  }

  if (paintedPixels === 0) return null;

  outputCtx.putImageData(output, 0, 0);
  return outputCanvas.toDataURL("image/png");
}
