"use client";

import {
  Brush,
  Eraser,
  ImagePlus,
  Play,
  RotateCcw,
  SendHorizontal,
  SlidersHorizontal
} from "lucide-react";
import type {
  AspectRatio,
  ChatMessage,
  EditMode,
  OutputFormat,
  QuickToolDefinition
} from "@/lib/types";
import { QuickTools } from "@/components/QuickTools";

interface ChatPanelProps {
  messages: ChatMessage[];
  draft: string;
  mode: EditMode;
  aspectRatio: AspectRatio;
  outputFormat: OutputFormat;
  localEdit: boolean;
  brushSize: number;
  eraser: boolean;
  selectedTool?: string;
  loading: boolean;
  error: string | null;
  canGenerate: boolean;
  onDraftChange: (prompt: string) => void;
  onModeChange: (mode: EditMode) => void;
  onAspectRatioChange: (aspectRatio: AspectRatio) => void;
  onOutputFormatChange: (format: OutputFormat) => void;
  onLocalEditChange: (enabled: boolean) => void;
  onBrushSizeChange: (size: number) => void;
  onEraserChange: (enabled: boolean) => void;
  onQuickTool: (tool: QuickToolDefinition) => void;
  onClearMask: () => void;
  onUploadClick: () => void;
  onGenerate: () => void;
}

const modes: { id: EditMode; label: string }[] = [
  { id: "full", label: "完整编辑" },
  { id: "local", label: "局部编辑" },
  { id: "background_remove", label: "抠图" },
  { id: "background_replace", label: "换背景" },
  { id: "object_remove", label: "去杂物" },
  { id: "product_enhance", label: "商品美化" },
  { id: "portrait_enhance", label: "人像优化" },
  { id: "upscale", label: "高清" },
  { id: "avatar", label: "头像" },
  { id: "social_cover", label: "封面" },
  { id: "outpaint", label: "扩图" },
  { id: "color_enhance", label: "调色" }
];

export function ChatPanel({
  messages,
  draft,
  mode,
  aspectRatio,
  outputFormat,
  localEdit,
  brushSize,
  eraser,
  selectedTool,
  loading,
  error,
  canGenerate,
  onDraftChange,
  onModeChange,
  onAspectRatioChange,
  onOutputFormatChange,
  onLocalEditChange,
  onBrushSizeChange,
  onEraserChange,
  onQuickTool,
  onClearMask,
  onUploadClick,
  onGenerate
}: ChatPanelProps) {
  return (
    <aside className="flex min-h-0 w-[28rem] flex-col border-l border-line bg-panel">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <div>
          <h2 className="text-sm font-bold">AI P 图对话</h2>
          <p className="text-xs text-zinc-500">每句话都会基于当前图片继续编辑</p>
        </div>
        <button
          type="button"
          onClick={onUploadClick}
          className="grid h-9 w-9 place-items-center rounded-md border border-line bg-white hover:border-ink"
          title="上传图片"
        >
          <ImagePlus size={17} />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-auto p-4">
        {messages.length === 0 ? (
          <div className="rounded-md border border-dashed border-zinc-300 bg-white/70 p-4 text-sm leading-6 text-zinc-500">
            上传图片后直接说：“去掉左边路人”“换成白色电商背景”“把我涂抹区域改成蓝天”。
          </div>
        ) : null}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[88%] rounded-md border px-3 py-2 text-sm leading-6 ${
                message.role === "user"
                  ? "border-ink bg-ink text-white"
                  : message.error
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-line bg-white text-ink"
              }`}
            >
              <div className="whitespace-pre-wrap">{message.content}</div>
              {message.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={message.imageUrl}
                  alt=""
                  className="mt-2 max-h-40 w-full rounded object-contain"
                />
              ) : null}
              <div
                className={`mt-1 text-[11px] ${
                  message.role === "user" ? "text-white/60" : "text-zinc-400"
                }`}
              >
                {message.pending
                  ? "编辑中"
                  : new Date(message.createdAt).toLocaleTimeString("zh-CN", {
                      hour: "2-digit",
                      minute: "2-digit"
                    })}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-3 border-t border-line p-4">
        <QuickTools selectedTool={selectedTool as never} onSelect={onQuickTool} />

        <div className="grid grid-cols-3 gap-2">
          <select
            value={mode}
            onChange={(event) => {
              const nextMode = event.target.value as EditMode;
              onModeChange(nextMode);
              onLocalEditChange(nextMode === "local");
            }}
            className="h-9 rounded-md border border-line bg-white px-2 text-xs outline-none focus:border-accent"
          >
            {modes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <select
            value={aspectRatio}
            onChange={(event) => onAspectRatioChange(event.target.value as AspectRatio)}
            className="h-9 rounded-md border border-line bg-white px-2 text-xs outline-none focus:border-accent"
            title="输出比例"
          >
            <option value="original">原始比例</option>
            <option value="1:1">1:1</option>
            <option value="4:5">4:5</option>
            <option value="16:9">16:9</option>
            <option value="9:16">9:16</option>
          </select>
          <select
            value={outputFormat}
            onChange={(event) => onOutputFormatChange(event.target.value as OutputFormat)}
            className="h-9 rounded-md border border-line bg-white px-2 text-xs outline-none focus:border-accent"
            title="导出格式"
          >
            <option value="png">PNG</option>
            <option value="jpeg">JPEG</option>
            <option value="webp">WebP</option>
          </select>
        </div>

        <div className="rounded-md border border-line bg-white p-3">
          <div className="mb-3 flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm font-bold">
              <input
                type="checkbox"
                checked={localEdit}
                onChange={(event) => {
                  onLocalEditChange(event.target.checked);
                  if (event.target.checked) onModeChange("local");
                }}
                className="h-4 w-4 accent-accent"
              />
              局部编辑
            </label>
            <button
              type="button"
              onClick={onClearMask}
              className="flex h-8 items-center gap-1 rounded px-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100"
            >
              <RotateCcw size={14} />
              清空
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEraserChange(false)}
              className={`grid h-9 w-9 place-items-center rounded-md border ${
                !eraser ? "border-accent bg-teal-50 text-accent" : "border-line"
              }`}
              title="画笔"
            >
              <Brush size={16} />
            </button>
            <button
              type="button"
              onClick={() => onEraserChange(true)}
              className={`grid h-9 w-9 place-items-center rounded-md border ${
                eraser ? "border-accent bg-teal-50 text-accent" : "border-line"
              }`}
              title="橡皮擦"
            >
              <Eraser size={16} />
            </button>
            <input
              type="range"
              min={8}
              max={90}
              value={brushSize}
              onChange={(event) => onBrushSizeChange(Number(event.target.value))}
              className="min-w-0 flex-1 accent-accent"
            />
            <span className="w-10 text-right text-xs font-semibold text-zinc-500">
              {brushSize}
            </span>
          </div>
        </div>

        {error ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <div className="flex gap-2">
          <textarea
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                event.preventDefault();
                onGenerate();
              }
            }}
            placeholder="跟 AI 说你想怎么改..."
            className="h-20 min-w-0 flex-1 resize-none rounded-md border border-line bg-white p-3 text-sm leading-5 outline-none focus:border-accent"
          />
          <button
            type="button"
            onClick={onGenerate}
            disabled={!canGenerate || loading}
            className="flex w-14 flex-col items-center justify-center gap-1 rounded-md bg-ink text-white transition hover:bg-black disabled:opacity-40"
            title="发送并生成"
          >
            {loading ? <Play size={18} fill="currentColor" /> : <SendHorizontal size={18} />}
            <span className="text-[11px]">发送</span>
          </button>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-zinc-500">
          <SlidersHorizontal size={13} />
          Ctrl/⌘ + Enter 发送
        </div>
      </div>
    </aside>
  );
}
