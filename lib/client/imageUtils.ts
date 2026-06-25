import type { AspectRatio, CropSaveMode, CropSaveRatio, OutputFormat } from "@/lib/types";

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

function ratioToNumber(ratio: AspectRatio | CropSaveRatio) {
  switch (ratio) {
    case "1:1":
      return 1;
    case "4:5":
      return 4 / 5;
    case "16:9":
      return 16 / 9;
    case "9:16":
      return 9 / 16;
    default:
      return 1;
  }
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ExportCropOptions {
  mode: CropSaveMode;
  ratio: CropSaveRatio;
  useCustomRatio?: boolean;
  width: number;
  height: number;
  customRatioWidth?: number;
  customRatioHeight?: number;
  imageWidth: number;
  imageHeight: number;
}

export function buildCenteredCropRect(options: ExportCropOptions): CropRect | null {
  const {
    mode,
    ratio,
    width,
    height,
    customRatioWidth,
    customRatioHeight,
    imageWidth,
    imageHeight
  } = options;

  if (mode === "none") return null;
  if (imageWidth <= 0 || imageHeight <= 0) return null;

  if (mode === "pixels") {
    const cropWidth = Math.max(1, Math.min(Math.round(width) || imageWidth, imageWidth));
    const cropHeight = Math.max(1, Math.min(Math.round(height) || imageHeight, imageHeight));
    const x = Math.round((imageWidth - cropWidth) / 2);
    const y = Math.round((imageHeight - cropHeight) / 2);
    return { x, y, width: cropWidth, height: cropHeight };
  }

  const targetRatio =
    options.useCustomRatio &&
    customRatioWidth &&
    customRatioHeight &&
    customRatioWidth > 0 &&
    customRatioHeight > 0
      ? customRatioWidth / customRatioHeight
      : ratioToNumber(ratio);
  if (!targetRatio) return null;

  const imageRatio = imageWidth / imageHeight;
  let cropWidth = imageWidth;
  let cropHeight = imageHeight;

  if (imageRatio > targetRatio) {
    cropWidth = Math.round(imageHeight * targetRatio);
  } else {
    cropHeight = Math.round(imageWidth / targetRatio);
  }

  cropWidth = Math.max(1, Math.min(cropWidth, imageWidth));
  cropHeight = Math.max(1, Math.min(cropHeight, imageHeight));

  const x = Math.round((imageWidth - cropWidth) / 2);
  const y = Math.round((imageHeight - cropHeight) / 2);

  return { x, y, width: cropWidth, height: cropHeight };
}

export async function cropDataUrl(dataUrl: string, cropRect: CropRect) {
  const image = await loadImage(dataUrl);
  const canvas = document.createElement("canvas");
  canvas.width = cropRect.width;
  canvas.height = cropRect.height;
  const ctx = canvas.getContext("2d");

  if (!ctx) return dataUrl;

  ctx.drawImage(
    image,
    cropRect.x,
    cropRect.y,
    cropRect.width,
    cropRect.height,
    0,
    0,
    cropRect.width,
    cropRect.height
  );

  return canvas.toDataURL("image/png");
}

export async function fitDataUrlToBox(
  dataUrl: string,
  boxWidth: number,
  boxHeight: number,
  backgroundColor = "transparent"
) {
  const image = await loadImage(dataUrl);
  const width = Math.max(1, Math.round(boxWidth));
  const height = Math.max(1, Math.round(boxHeight));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (!ctx) return dataUrl;

  if (backgroundColor !== "transparent") {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, width, height);
  }

  const scale = Math.min(
    1,
    width / image.naturalWidth,
    height / image.naturalHeight
  );
  const drawWidth = Math.max(1, Math.round(image.naturalWidth * scale));
  const drawHeight = Math.max(1, Math.round(image.naturalHeight * scale));
  const x = Math.round((width - drawWidth) / 2);
  const y = Math.round((height - drawHeight) / 2);

  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(image, x, y, drawWidth, drawHeight);

  return canvas.toDataURL("image/png");
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("图片导出失败"));
      },
      type,
      quality
    );
  });
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("图片读取失败"));
    reader.readAsDataURL(blob);
  });
}

function outputMimeType(format: OutputFormat) {
  return format === "jpeg" ? "image/jpeg" : format === "webp" ? "image/webp" : "image/png";
}

function clampChannel(value: number) {
  return Math.max(0, Math.min(255, value));
}

async function renderCanvas(
  dataUrl: string,
  width?: number,
  height?: number,
  fillWhite = false
) {
  const image = await loadImage(dataUrl);
  const canvas = document.createElement("canvas");
  canvas.width = width || image.naturalWidth;
  canvas.height = height || image.naturalHeight;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("图片导出失败");
  }

  if (fillWhite) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function compressDataUrlToSizeRange(
  dataUrl: string,
  format: OutputFormat,
  minBytes: number,
  maxBytes: number
) {
  if (minBytes <= 0 || maxBytes <= 0 || minBytes > maxBytes) {
    throw new Error("文件大小范围设置不正确");
  }

  const effectiveFormat: OutputFormat = format === "png" ? "jpeg" : format;
  const mimeType = outputMimeType(effectiveFormat);
  const fillWhite = effectiveFormat === "jpeg";
  let canvas = await renderCanvas(dataUrl, undefined, undefined, fillWhite);
  let bestBlob: Blob | null = null;

  for (let scaleStep = 0; scaleStep < 8; scaleStep += 1) {
    let low = 0.3;
    let high = 0.96;
    let localBest: Blob | null = null;

    for (let i = 0; i < 8; i += 1) {
      const quality = (low + high) / 2;
      const blob = await canvasToBlob(canvas, mimeType, quality);

      if (blob.size >= minBytes && blob.size <= maxBytes) {
        return {
          dataUrl: await blobToDataUrl(blob),
          format: effectiveFormat,
          bytes: blob.size
        };
      }

      localBest = blob;

      if (blob.size > maxBytes) {
        high = quality;
      } else {
        low = quality;
      }
    }

    bestBlob = localBest;
    if (bestBlob && bestBlob.size <= maxBytes) {
      break;
    }

    const nextWidth = Math.max(200, Math.round(canvas.width * 0.9));
    const nextHeight = Math.max(200, Math.round(canvas.height * 0.9));
    if (nextWidth === canvas.width && nextHeight === canvas.height) {
      break;
    }

    const nextCanvas = document.createElement("canvas");
    nextCanvas.width = nextWidth;
    nextCanvas.height = nextHeight;
    const nextCtx = nextCanvas.getContext("2d");
    if (!nextCtx) break;
    if (fillWhite) {
      nextCtx.fillStyle = "#ffffff";
      nextCtx.fillRect(0, 0, nextWidth, nextHeight);
    }
    nextCtx.drawImage(canvas, 0, 0, nextWidth, nextHeight);
    canvas = nextCanvas;
  }

  if (!bestBlob) {
    throw new Error("文件大小控制失败");
  }

  return {
    dataUrl: await blobToDataUrl(bestBlob),
    format: effectiveFormat,
    bytes: bestBlob.size
  };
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

export async function applyLocalUpscale(dataUrl: string, scale = 2, maxLongEdge = 4096) {
  const image = await loadImage(dataUrl);
  const sourceLongEdge = Math.max(image.naturalWidth, image.naturalHeight);
  const boundedScale = Math.max(1, Math.min(scale, maxLongEdge / sourceLongEdge));
  const width = Math.max(1, Math.round(image.naturalWidth * boundedScale));
  const height = Math.max(1, Math.round(image.naturalHeight * boundedScale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  if (!ctx) return dataUrl;

  const midScale = Math.min(boundedScale, 1.5);
  const midCanvas = document.createElement("canvas");
  midCanvas.width = Math.max(1, Math.round(image.naturalWidth * midScale));
  midCanvas.height = Math.max(1, Math.round(image.naturalHeight * midScale));
  const midCtx = midCanvas.getContext("2d");

  if (midCtx) {
    midCtx.imageSmoothingEnabled = true;
    midCtx.imageSmoothingQuality = "high";
    midCtx.drawImage(image, 0, 0, midCanvas.width, midCanvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(midCanvas, 0, 0, width, height);
  } else {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, width, height);
  }

  const frame = ctx.getImageData(0, 0, width, height);
  const original = new Uint8ClampedArray(frame.data);
  const data = frame.data;
  const amount = 0.42;

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = (y * width + x) * 4;

      for (let channel = 0; channel < 3; channel += 1) {
        const value = original[index + channel];
        const left = original[index - 4 + channel];
        const right = original[index + 4 + channel];
        const top = original[index - width * 4 + channel];
        const bottom = original[index + width * 4 + channel];
        const blur = (left + right + top + bottom + value * 2) / 6;

        data[index + channel] = clampChannel(value + (value - blur) * amount);
      }
    }
  }

  ctx.putImageData(frame, 0, 0);
  return canvas.toDataURL("image/png");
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
