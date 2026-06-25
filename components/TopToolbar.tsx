"use client";

import {
  Download,
  ImagePlus,
  Redo2,
  Scan,
  SplitSquareHorizontal,
  Undo2,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import type { OutputFormat } from "@/lib/types";

type CompareMode = "result" | "original" | "side-by-side" | "slider";

interface TopToolbarProps {
  canUndo: boolean;
  canRedo: boolean;
  canExport: boolean;
  compareMode: CompareMode;
  zoom: number;
  outputFormat: OutputFormat;
  onUploadClick: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onCompareModeChange: (mode: CompareMode) => void;
  onZoomChange: (zoom: number) => void;
  onExport: () => void;
}

const compareModes: { id: CompareMode; label: string }[] = [
  { id: "result", label: "结果" },
  { id: "original", label: "原图" },
  { id: "side-by-side", label: "左右" },
  { id: "slider", label: "滑杆" }
];

export function TopToolbar({
  canUndo,
  canRedo,
  canExport,
  compareMode,
  zoom,
  outputFormat,
  onUploadClick,
  onUndo,
  onRedo,
  onCompareModeChange,
  onZoomChange,
  onExport
}: TopToolbarProps) {
  return (
    <header className="flex h-16 items-center justify-between border-b border-line bg-panel/95 px-4 backdrop-blur">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onUploadClick}
          className="flex h-10 items-center gap-2 rounded-md bg-ink px-4 text-sm font-medium text-white shadow-sm transition hover:bg-black"
        >
          <ImagePlus size={18} />
          上传图片
        </button>
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="撤销"
          className="grid h-10 w-10 place-items-center rounded-md border border-line bg-white text-ink transition hover:border-ink disabled:opacity-35"
        >
          <Undo2 size={18} />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="重做"
          className="grid h-10 w-10 place-items-center rounded-md border border-line bg-white text-ink transition hover:border-ink disabled:opacity-35"
        >
          <Redo2 size={18} />
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1 rounded-md border border-line bg-white p-1">
          <SplitSquareHorizontal size={17} className="ml-2 text-zinc-500" />
          {compareModes.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => onCompareModeChange(mode.id)}
              className={`h-8 rounded px-3 text-xs font-medium transition ${
                compareMode === mode.id
                  ? "bg-ink text-white"
                  : "text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="flex h-10 items-center gap-2 rounded-md border border-line bg-white px-2">
          <button
            type="button"
            title="缩小"
            onClick={() => onZoomChange(Math.max(50, zoom - 10))}
            className="grid h-7 w-7 place-items-center rounded hover:bg-zinc-100"
          >
            <ZoomOut size={16} />
          </button>
          <span className="w-12 text-center text-xs font-semibold">{zoom}%</span>
          <button
            type="button"
            title="放大"
            onClick={() => onZoomChange(Math.min(200, zoom + 10))}
            className="grid h-7 w-7 place-items-center rounded hover:bg-zinc-100"
          >
            <ZoomIn size={16} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onZoomChange(100)}
          title="适应画布"
          className="grid h-10 w-10 place-items-center rounded-md border border-line bg-white text-ink transition hover:border-ink"
        >
          <Scan size={18} />
        </button>
        <button
          type="button"
          onClick={onExport}
          disabled={!canExport}
          className="flex h-10 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-white transition hover:bg-teal-800 disabled:opacity-35"
        >
          <Download size={17} />
          保存 {outputFormat.toUpperCase()}
        </button>
      </div>
    </header>
  );
}
