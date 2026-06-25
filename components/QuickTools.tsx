"use client";

import {
  Brush,
  Crop,
  Eraser,
  ImageOff,
  ImageUpscale,
  Maximize,
  Palette,
  ScanFace,
  Sparkles,
  SquareUserRound,
  Wand2
} from "lucide-react";
import type { QuickTool, QuickToolDefinition } from "@/lib/types";

export const QUICK_TOOLS: QuickToolDefinition[] = [
  {
    id: "background_remove",
    mode: "background_remove",
    label: "智能抠图",
    shortLabel: "抠图",
    prompt: "精确识别主体并去除背景，完整保留主体轮廓和细节，边缘自然柔和，不裁掉主体，不改主体材质。"
  },
  {
    id: "background_replace",
    mode: "background_replace",
    label: "换背景",
    shortLabel: "换背景",
    prompt: "替换背景为干净自然的场景，主体的形状、材质、光影和透视保持一致，背景与主体边缘自然融合。"
  },
  {
    id: "object_remove",
    mode: "object_remove",
    label: "去杂物",
    shortLabel: "去杂物",
    prompt: "移除画面中的干扰物、污点或不需要的元素，使用周围纹理自然补全，不改变主体和整体构图。"
  },
  {
    id: "local_repaint",
    mode: "local",
    label: "局部重绘",
    shortLabel: "局部",
    prompt: "只修改我涂抹的区域，修改内容要与原图光线、纹理、焦距和透视一致，未涂抹区域保持不变。"
  },
  {
    id: "product_enhance",
    mode: "product_enhance",
    label: "商品图美化",
    shortLabel: "商品",
    prompt: "做真实商业摄影级商品图优化：轻微提高清晰度、材质层次和光线质感，背景更干净，但不要过度锐化或改变商品外观。"
  },
  {
    id: "portrait_enhance",
    mode: "portrait_enhance",
    label: "人像优化",
    shortLabel: "人像",
    prompt: "做人像自然精修：校正曝光和肤色，轻微改善光线和背景，保持真实皮肤纹理、五官身份和面部比例。"
  },
  {
    id: "upscale",
    mode: "upscale",
    label: "一键高清",
    shortLabel: "高清",
    prompt: "将图片提升到 2 倍高清尺寸，增强边缘和纹理清晰度，保持主体、构图、颜色和真实细节不变，不要改变画面内容。"
  },
  {
    id: "avatar",
    mode: "avatar",
    label: "头像制作",
    shortLabel: "头像",
    prompt: "优化成头像用途：构图更集中，背景简洁自然，光线柔和，保持人物或主体真实，不添加文字和装饰。"
  },
  {
    id: "social_cover",
    mode: "social_cover",
    label: "社媒封面",
    shortLabel: "封面",
    prompt: "优化为社媒封面视觉：主体更突出，画面更清爽，有适度层次和吸引力，但不添加文字、水印、边框或无关装饰。"
  },
  {
    id: "outpaint",
    mode: "outpaint",
    label: "扩图补边",
    shortLabel: "扩图",
    prompt: "自然扩展画面边缘，补全与原图一致的环境、光线、纹理和透视，不重复主体，不产生畸形内容。"
  },
  {
    id: "color_enhance",
    mode: "color_enhance",
    label: "调色增强",
    shortLabel: "调色",
    prompt: "做自然摄影后期调色：轻微校正曝光和白平衡，保留真实绿色层次，适度提升局部对比和清晰度，不要过饱和、不要 HDR、不要油画感、不要重绘主体。"
  }
];

const icons: Record<QuickTool, React.ReactNode> = {
  background_remove: <ImageOff size={17} />,
  background_replace: <Wand2 size={17} />,
  object_remove: <Eraser size={17} />,
  local_repaint: <Brush size={17} />,
  product_enhance: <Sparkles size={17} />,
  portrait_enhance: <ScanFace size={17} />,
  upscale: <ImageUpscale size={17} />,
  avatar: <SquareUserRound size={17} />,
  social_cover: <Crop size={17} />,
  outpaint: <Maximize size={17} />,
  color_enhance: <Palette size={17} />
};

interface QuickToolsProps {
  selectedTool?: QuickTool;
  onSelect: (tool: QuickToolDefinition) => void;
}

export function QuickTools({ selectedTool, onSelect }: QuickToolsProps) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {QUICK_TOOLS.map((tool) => (
        <button
          key={tool.id}
          type="button"
          onClick={() => onSelect(tool)}
          title={tool.prompt}
          className={`flex h-11 items-center gap-2 rounded-md border px-3 text-left text-xs font-semibold transition ${
            selectedTool === tool.id
              ? "border-accent bg-teal-50 text-accent"
              : "border-line bg-white text-zinc-700 hover:border-zinc-500"
          }`}
        >
          {icons[tool.id]}
          <span className="truncate">{tool.label}</span>
        </button>
      ))}
    </div>
  );
}
