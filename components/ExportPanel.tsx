"use client";

import { useEffect } from "react";
import { Crop, Download, X } from "lucide-react";
import type { CropSaveMode, CropSaveRatio, ImageInfo, OutputFormat } from "@/lib/types";
import {
  buildCenteredCropRect,
  compressDataUrlToSizeRange,
  cropDataUrl,
  convertDataUrl,
  fitDataUrlToBox,
  downloadDataUrl
} from "@/lib/client/imageUtils";

interface ExportImageOptions {
  cropMode: CropSaveMode;
  cropRatio: CropSaveRatio;
  useCustomRatio: boolean;
  cropRatioWidth: number;
  cropRatioHeight: number;
  cropWidth: number;
  cropHeight: number;
  limitFileSize: boolean;
  minKb: number;
  maxKb: number;
  idPhotoMode: boolean;
  idPhotoBackground: string;
  imageWidth: number;
  imageHeight: number;
}

export async function exportImage(
  dataUrl: string,
  format: OutputFormat,
  options?: ExportImageOptions
) {
  let target = dataUrl;

  if (options && options.cropMode !== "none") {
    if (options.cropMode === "pixels") {
      target = await fitDataUrlToBox(
        target,
        options.cropWidth,
        options.cropHeight,
        options.idPhotoMode ? options.idPhotoBackground : "transparent"
      );
    } else {
      const cropRect = buildCenteredCropRect({
        mode: options.cropMode,
        ratio: options.cropRatio,
        useCustomRatio: options.useCustomRatio,
        width: options.cropWidth,
        height: options.cropHeight,
        customRatioWidth: options.cropRatioWidth,
        customRatioHeight: options.cropRatioHeight,
        imageWidth: options.imageWidth,
        imageHeight: options.imageHeight
      });

      if (cropRect) {
        target = await cropDataUrl(target, cropRect);
      }
    }
  }

  if (options?.limitFileSize) {
    const compressed = await compressDataUrlToSizeRange(
      target,
      format,
      Math.round(options.minKb * 1024),
      Math.round(options.maxKb * 1024)
    );
    downloadDataUrl(compressed.dataUrl, compressed.format);
    return;
  }

  const converted = await convertDataUrl(target, format);
  downloadDataUrl(converted, format);
}

interface ExportDialogProps {
  open: boolean;
  imageInfo: ImageInfo | null;
  outputFormat: OutputFormat;
  cropMode: CropSaveMode;
  cropRatio: CropSaveRatio;
  useCustomRatio: boolean;
  cropRatioWidth: number;
  cropRatioHeight: number;
  cropWidth: number;
  cropHeight: number;
  limitFileSize: boolean;
  minKb: number;
  maxKb: number;
  idPhotoMode: boolean;
  idPhotoBackground: string;
  onClose: () => void;
  onOutputFormatChange: (format: OutputFormat) => void;
  onCropModeChange: (mode: CropSaveMode) => void;
  onCropRatioChange: (ratio: CropSaveRatio) => void;
  onUseCustomRatioChange: (enabled: boolean) => void;
  onCropRatioWidthChange: (value: number) => void;
  onCropRatioHeightChange: (value: number) => void;
  onCropWidthChange: (value: number) => void;
  onCropHeightChange: (value: number) => void;
  onLimitFileSizeChange: (enabled: boolean) => void;
  onMinKbChange: (value: number) => void;
  onMaxKbChange: (value: number) => void;
  onIdPhotoModeChange: (enabled: boolean) => void;
  onIdPhotoBackgroundChange: (value: string) => void;
  onApplyIdPhotoPreset: (width: number, height: number) => void;
  onExport: () => void;
}

const cropRatios: CropSaveRatio[] = ["1:1", "4:5", "16:9", "9:16"];
const idPhotoPresets = [
  { label: "一寸", width: 295, height: 413 },
  { label: "二寸", width: 413, height: 579 },
  { label: "小一寸", width: 260, height: 378 }
];

export function ExportDialog({
  open,
  imageInfo,
  outputFormat,
  cropMode,
  cropRatio,
  useCustomRatio,
  cropRatioWidth,
  cropRatioHeight,
  cropWidth,
  cropHeight,
  limitFileSize,
  minKb,
  maxKb,
  idPhotoMode,
  idPhotoBackground,
  onClose,
  onOutputFormatChange,
  onCropModeChange,
  onCropRatioChange,
  onUseCustomRatioChange,
  onCropRatioWidthChange,
  onCropRatioHeightChange,
  onCropWidthChange,
  onCropHeightChange,
  onLimitFileSizeChange,
  onMinKbChange,
  onMaxKbChange,
  onIdPhotoModeChange,
  onIdPhotoBackgroundChange,
  onApplyIdPhotoPreset,
  onExport
}: ExportDialogProps) {
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const cropSummary =
    cropMode === "none"
      ? "当前图片将原样导出。"
      : cropMode === "ratio"
        ? `按 ${cropRatio} 比例居中裁剪后导出。`
        : `按 ${cropWidth} x ${cropHeight} 像素缩放适配后导出。`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-md border border-line bg-panel shadow-editor"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="flex items-center gap-2">
            <Download size={18} className="text-accent" />
            <div>
              <h2 className="text-sm font-bold">保存图片</h2>
              <p className="text-xs text-zinc-500">可以在保存时选择裁剪模式</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-md border border-line bg-white text-zinc-500 hover:border-ink hover:text-ink"
            aria-label="关闭"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4 px-4 py-4">
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onCropModeChange("none")}
              className={`rounded-md border px-3 py-2 text-left text-xs font-semibold transition ${
                cropMode === "none"
                  ? "border-accent bg-teal-50 text-accent"
                  : "border-line bg-white text-zinc-700 hover:border-zinc-400"
              }`}
            >
              <span className="flex items-center gap-2">
                <Download size={14} />
                原样保存
              </span>
            </button>
            <button
              type="button"
              onClick={() => onCropModeChange("ratio")}
              className={`rounded-md border px-3 py-2 text-left text-xs font-semibold transition ${
                cropMode === "ratio"
                  ? "border-accent bg-teal-50 text-accent"
                  : "border-line bg-white text-zinc-700 hover:border-zinc-400"
              }`}
            >
              <span className="flex items-center gap-2">
                <Crop size={14} />
                按比例裁剪
              </span>
            </button>
            <button
              type="button"
              onClick={() => onCropModeChange("pixels")}
              className={`rounded-md border px-3 py-2 text-left text-xs font-semibold transition ${
                cropMode === "pixels"
                  ? "border-accent bg-teal-50 text-accent"
                  : "border-line bg-white text-zinc-700 hover:border-zinc-400"
              }`}
            >
              <span className="flex items-center gap-2">
                <Crop size={14} />
                按尺寸缩放
              </span>
            </button>
          </div>

          <div className="rounded-md border border-line bg-white p-3">
            <div className="mb-3 flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-bold">
                <input
                  type="checkbox"
                  checked={idPhotoMode}
                  onChange={(event) => onIdPhotoModeChange(event.target.checked)}
                  className="h-4 w-4 accent-accent"
                />
                证件照导出
              </label>
              <span className="text-xs text-zinc-500">默认 JPEG + 14KB - 28KB</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {idPhotoPresets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onApplyIdPhotoPreset(preset.width, preset.height)}
                  className="h-9 rounded-md border border-line bg-white text-xs font-medium text-zinc-700 transition hover:border-zinc-400"
                >
                  {preset.label} {preset.width}x{preset.height}
                </button>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <label className="space-y-1 text-xs text-zinc-600">
                <span className="block font-semibold text-ink">底色</span>
                <select
                  value={idPhotoBackground}
                  onChange={(event) => onIdPhotoBackgroundChange(event.target.value)}
                  disabled={!idPhotoMode}
                  className="h-9 w-full rounded-md border border-line bg-white px-2 outline-none focus:border-accent disabled:bg-zinc-100 disabled:text-zinc-400"
                >
                  <option value="#ffffff">白底</option>
                  <option value="#4f83ff">蓝底</option>
                  <option value="#e53e3e">红底</option>
                </select>
              </label>
            </div>
            <div className="mt-2 text-xs leading-5 text-zinc-500">
              当前模式只会做尺寸适配、留白底色和体积控制，不会自动抠图去阴影。
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1 text-xs text-zinc-600">
              <span className="block font-semibold text-ink">格式</span>
              <select
                value={outputFormat}
                onChange={(event) => onOutputFormatChange(event.target.value as OutputFormat)}
                className="h-9 w-full rounded-md border border-line bg-white px-2 outline-none focus:border-accent"
              >
                <option value="png">PNG</option>
                <option value="jpeg">JPEG</option>
                <option value="webp">WebP</option>
              </select>
            </label>

            <label className="space-y-1 text-xs text-zinc-600">
              <span className="block font-semibold text-ink">宽度</span>
              <input
                type="number"
                min={1}
                max={imageInfo?.width || undefined}
                value={cropWidth}
                onChange={(event) => onCropWidthChange(Number(event.target.value))}
                disabled={cropMode !== "pixels"}
                className="h-9 w-full rounded-md border border-line bg-white px-2 outline-none focus:border-accent disabled:bg-zinc-100 disabled:text-zinc-400"
              />
            </label>

            <label className="space-y-1 text-xs text-zinc-600">
              <span className="block font-semibold text-ink">高度</span>
              <input
                type="number"
                min={1}
                max={imageInfo?.height || undefined}
                value={cropHeight}
                onChange={(event) => onCropHeightChange(Number(event.target.value))}
                disabled={cropMode !== "pixels"}
                className="h-9 w-full rounded-md border border-line bg-white px-2 outline-none focus:border-accent disabled:bg-zinc-100 disabled:text-zinc-400"
              />
            </label>
          </div>

          <div className="rounded-md border border-line bg-white p-3">
            <div className="mb-3 flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-bold">
                <input
                  type="checkbox"
                  checked={limitFileSize}
                  onChange={(event) => onLimitFileSizeChange(event.target.checked)}
                  className="h-4 w-4 accent-accent"
                />
                控制文件大小
              </label>
              <span className="text-xs text-zinc-500">适合 14KB - 28KB 这类要求</span>
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <input
                type="number"
                min={1}
                value={minKb}
                onChange={(event) => onMinKbChange(Number(event.target.value))}
                disabled={!limitFileSize}
                className="h-9 rounded-md border border-line bg-white px-2 text-sm outline-none focus:border-accent disabled:bg-zinc-100 disabled:text-zinc-400"
              />
              <span className="text-xs font-semibold text-zinc-500">KB - KB</span>
              <input
                type="number"
                min={1}
                value={maxKb}
                onChange={(event) => onMaxKbChange(Number(event.target.value))}
                disabled={!limitFileSize}
                className="h-9 rounded-md border border-line bg-white px-2 text-sm outline-none focus:border-accent disabled:bg-zinc-100 disabled:text-zinc-400"
              />
            </div>
          </div>

          {cropMode === "ratio" ? (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-ink">裁剪比例</div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {cropRatios.map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => {
                      onUseCustomRatioChange(false);
                      onCropRatioChange(ratio);
                    }}
                    className={`h-9 rounded-md border text-xs font-medium transition ${
                      cropRatio === ratio && !useCustomRatio
                        ? "border-accent bg-teal-50 text-accent"
                        : "border-line bg-white text-zinc-700 hover:border-zinc-400"
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => onUseCustomRatioChange(true)}
                  className={`h-9 rounded-md border text-xs font-medium transition ${
                    useCustomRatio
                      ? "border-accent bg-teal-50 text-accent"
                      : "border-line bg-white text-zinc-700 hover:border-zinc-400"
                  }`}
                >
                  自定义
                </button>
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={cropRatioWidth}
                  onChange={(event) => onCropRatioWidthChange(Number(event.target.value))}
                  disabled={!useCustomRatio}
                  className="h-9 rounded-md border border-line bg-white px-2 text-sm outline-none focus:border-accent disabled:bg-zinc-100 disabled:text-zinc-400"
                  placeholder="宽"
                />
                <span className="text-xs font-semibold text-zinc-500">:</span>
                <input
                  type="number"
                  min={1}
                  value={cropRatioHeight}
                  onChange={(event) => onCropRatioHeightChange(Number(event.target.value))}
                  disabled={!useCustomRatio}
                  className="h-9 rounded-md border border-line bg-white px-2 text-sm outline-none focus:border-accent disabled:bg-zinc-100 disabled:text-zinc-400"
                  placeholder="高"
                />
              </div>
            </div>
          ) : null}

          <div className="rounded-md border border-dashed border-zinc-300 bg-white/70 px-3 py-2 text-xs leading-5 text-zinc-500">
            {cropSummary}
            {imageInfo ? (
              <span className="block text-zinc-400">
                当前图片尺寸 {imageInfo.width} x {imageInfo.height}
              </span>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-md border border-line bg-white px-4 text-sm font-medium text-zinc-700 hover:border-zinc-400"
            >
              取消
            </button>
            <button
              type="button"
              onClick={onExport}
              className="flex h-10 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-white transition hover:bg-teal-800"
            >
              <Download size={17} />
              保存
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
