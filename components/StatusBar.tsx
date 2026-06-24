"use client";

import type { AppConfig, ImageInfo } from "@/lib/types";

interface StatusBarProps {
  config: AppConfig | null;
  imageInfo: ImageInfo | null;
  status: string;
}

export function StatusBar({ config, imageInfo, status }: StatusBarProps) {
  const baseUrlLabel = config?.baseUrl
    ? config.baseUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")
    : "官方默认";

  return (
    <footer className="flex h-9 items-center justify-between border-t border-line bg-panel px-4 text-xs text-zinc-600">
      <div className="flex items-center gap-4">
        <span>
          文本模型：<strong className="text-ink">{config?.textModel || "读取中"}</strong>
        </span>
        <span>
          文本规划：
          <strong className="text-ink">{config?.useTextPlanner ? "开启" : "关闭"}</strong>
        </span>
        <span>
          图片模型：<strong className="text-ink">{config?.imageModel || "读取中"}</strong>
        </span>
        <span>
          Mock：<strong className="text-ink">{config?.mockMode ? "开启" : "关闭"}</strong>
        </span>
        <span>
          API Key：<strong className="text-ink">{config?.hasApiKey ? "已配置" : "未配置"}</strong>
        </span>
        <span>
          Base URL：<strong className="text-ink">{baseUrlLabel}</strong>
        </span>
      </div>
      <div className="flex items-center gap-4">
        <span>
          当前图片：
          <strong className="text-ink">
            {imageInfo ? `${imageInfo.width} x ${imageInfo.height}` : "无"}
          </strong>
        </span>
        <span>{status}</span>
      </div>
    </footer>
  );
}
