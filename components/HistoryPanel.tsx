"use client";

import { Clock3, ImageIcon } from "lucide-react";
import type { EditHistoryItem, ImageInfo } from "@/lib/types";
import { formatBytes } from "@/lib/client/imageUtils";

interface HistoryPanelProps {
  imageInfo: ImageInfo | null;
  history: EditHistoryItem[];
  currentIndex: number;
  onSelectHistory: (index: number) => void;
}

export function HistoryPanel({
  imageInfo,
  history,
  currentIndex,
  onSelectHistory
}: HistoryPanelProps) {
  return (
    <aside className="flex min-h-0 w-72 flex-col border-r border-line bg-panel">
      <section className="border-b border-line p-4">
        <h2 className="mb-3 text-sm font-bold">图片信息</h2>
        {imageInfo ? (
          <div className="space-y-2 rounded-md border border-line bg-white p-3 text-xs text-zinc-600">
            <div className="flex items-center gap-2 font-semibold text-ink">
              <ImageIcon size={16} />
              <span className="truncate">{imageInfo.name}</span>
            </div>
            <div className="flex justify-between">
              <span>尺寸</span>
              <span>
                {imageInfo.width} x {imageInfo.height}
              </span>
            </div>
            <div className="flex justify-between">
              <span>大小</span>
              <span>{formatBytes(imageInfo.size)}</span>
            </div>
            <div className="flex justify-between">
              <span>格式</span>
              <span>{imageInfo.type.replace("image/", "").toUpperCase()}</span>
            </div>
          </div>
        ) : (
          <div className="rounded-md border border-dashed border-zinc-300 bg-white/70 p-4 text-xs text-zinc-500">
            还没有上传图片
          </div>
        )}
      </section>

      <section className="flex min-h-0 flex-1 flex-col p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold">编辑历史</h2>
          <span className="text-xs text-zinc-500">{history.length}</span>
        </div>
        <div className="min-h-0 flex-1 space-y-2 overflow-auto pr-1">
          {history.length === 0 ? (
            <div className="rounded-md border border-dashed border-zinc-300 bg-white/70 p-4 text-xs text-zinc-500">
              每次 AI P 图结果会出现在这里
            </div>
          ) : null}

          {history.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectHistory(index)}
              className={`flex w-full gap-3 rounded-md border p-2 text-left transition ${
                index === currentIndex
                  ? "border-accent bg-teal-50"
                  : "border-line bg-white hover:border-zinc-400"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.thumbnailUrl}
                alt=""
                className="h-14 w-14 rounded object-cover"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-ink">
                  {item.mode}
                </span>
                <span className="mt-1 line-clamp-2 block text-xs leading-4 text-zinc-500">
                  {item.userPrompt}
                </span>
                <span className="mt-1 flex items-center gap-1 text-[11px] text-zinc-400">
                  <Clock3 size={12} />
                  {new Date(item.createdAt).toLocaleTimeString("zh-CN", {
                    hour: "2-digit",
                    minute: "2-digit"
                  })}
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>
    </aside>
  );
}
