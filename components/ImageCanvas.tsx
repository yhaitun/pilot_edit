"use client";

import { Loader2 } from "lucide-react";
import { MaskPainter, type MaskPainterHandle } from "@/components/MaskPainter";

type CompareMode = "result" | "original" | "side-by-side" | "slider";

interface ImageCanvasProps {
  originalUrl: string | null;
  currentUrl: string | null;
  imageWidth: number;
  imageHeight: number;
  zoom: number;
  compareMode: CompareMode;
  slider: number;
  localEdit: boolean;
  brushSize: number;
  eraser: boolean;
  loading: boolean;
  maskRef: React.RefObject<MaskPainterHandle>;
  onSliderChange: (value: number) => void;
}

function ImageFrame({
  url,
  alt,
  children
}: {
  url: string;
  alt: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="checkerboard relative overflow-hidden rounded-md border border-line bg-white shadow-editor">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={alt} className="block h-auto w-full select-none" draggable={false} />
      {children}
    </div>
  );
}

export function ImageCanvas({
  originalUrl,
  currentUrl,
  imageWidth,
  imageHeight,
  zoom,
  compareMode,
  slider,
  localEdit,
  brushSize,
  eraser,
  loading,
  maskRef,
  onSliderChange
}: ImageCanvasProps) {
  const canvasWidth = Math.max(240, Math.round(imageWidth * (zoom / 100)));
  const showPlaceholder = !currentUrl;

  return (
    <main className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto bg-[#e8e4da] p-6">
      {showPlaceholder ? (
        <div className="rounded-md border border-dashed border-zinc-300 bg-white/70 px-10 py-8 text-sm text-zinc-500">
          图片会显示在这里
        </div>
      ) : null}

      {currentUrl && originalUrl && compareMode === "side-by-side" ? (
        <div className="grid max-w-6xl grid-cols-2 gap-4">
          <ImageFrame url={originalUrl} alt="原图" />
          <ImageFrame url={currentUrl} alt="结果图" />
        </div>
      ) : null}

      {currentUrl && originalUrl && compareMode === "slider" ? (
        <div className="relative" style={{ width: canvasWidth }}>
          <ImageFrame url={currentUrl} alt="结果图">
            <div className="absolute inset-0 overflow-hidden" style={{ width: `${slider}%` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={originalUrl}
                alt="原图"
                className="block h-full max-w-none select-none"
                style={{ width: canvasWidth }}
                draggable={false}
              />
            </div>
            <div
              className="absolute bottom-0 top-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.18)]"
              style={{ left: `${slider}%` }}
            />
          </ImageFrame>
          <input
            aria-label="对比滑杆"
            className="absolute bottom-4 left-1/2 w-4/5 -translate-x-1/2 accent-accent"
            type="range"
            min={0}
            max={100}
            value={slider}
            onChange={(event) => onSliderChange(Number(event.target.value))}
          />
        </div>
      ) : null}

      {currentUrl && compareMode !== "side-by-side" && compareMode !== "slider" ? (
        <div className="relative" style={{ width: canvasWidth }}>
          <ImageFrame
            url={compareMode === "original" && originalUrl ? originalUrl : currentUrl}
            alt={compareMode === "original" ? "原图" : "结果图"}
          >
            {localEdit && compareMode !== "original" ? (
              <MaskPainter
                ref={maskRef}
                width={imageWidth}
                height={imageHeight}
                brushSize={brushSize}
                eraser={eraser}
                enabled={localEdit && !loading}
                className="absolute inset-0 h-full w-full"
              />
            ) : null}
          </ImageFrame>
        </div>
      ) : null}

      {loading ? (
        <div className="absolute inset-0 grid place-items-center bg-zinc-950/30 backdrop-blur-[2px]">
          <div className="flex items-center gap-3 rounded-md bg-white px-5 py-4 text-sm font-medium text-ink shadow-editor">
            <Loader2 className="animate-spin text-accent" size={20} />
            AI 正在修图
          </div>
        </div>
      ) : null}
    </main>
  );
}
