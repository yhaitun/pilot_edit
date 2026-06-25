import type { EditMode, QuickTool } from "@/lib/types";

const modeCopy: Record<EditMode, string> = {
  full: "完整图片编辑",
  local: "局部编辑",
  background_remove: "智能抠图，去除背景并保留主体自然边缘",
  background_replace: "换背景，替换为用户描述的背景",
  object_remove: "去杂物，移除路人、杂物、水印、污点等",
  product_enhance: "商品图美化，优化质感、光线、背景和清晰度",
  portrait_enhance: "人像优化，改善光线、肤色、背景并保持人物身份真实",
  upscale: "一键高清，将图片提升为更高像素和更清晰的自然细节",
  avatar: "头像制作，生成适合头像的裁切、光线和背景",
  social_cover: "社媒封面，改成平台封面或海报风格",
  outpaint: "扩图补边，扩展图片四周画布并保持风格一致",
  color_enhance: "调色增强，做自然摄影后期，改善曝光、白平衡、局部对比和色彩层次"
};

const toolHints: Partial<Record<QuickTool, string>> = {
  background_remove: "移除背景，输出干净主体，边缘自然。",
  background_replace: "将背景替换成用户指定场景，主体保持不变。",
  object_remove: "移除用户指出的干扰物并自然补全背景。",
  local_repaint: "只修改用户涂抹区域，其他区域保持不变。",
  product_enhance: "增强商品质感、清晰度、光线和商业摄影感。",
  portrait_enhance: "自然改善人像光线、肤色和背景，不改变身份特征。",
  upscale: "提升图片分辨率和清晰度，保持主体、构图、颜色和真实细节不变。",
  avatar: "优化为适合头像使用的裁切、构图和背景。",
  social_cover: "优化为小红书、抖音、公众号、电商主图等社媒封面风格。",
  outpaint: "向外扩展画面并补全四周内容，保持原图风格一致。",
  color_enhance: "做轻度自然摄影后期，只微调曝光、白平衡、局部对比、阴影和高光，不改变构图与主体。"
};

interface BuildImageEditPromptInput {
  userPrompt: string;
  mode: EditMode;
  tool?: QuickTool;
  hasMask?: boolean;
  aspectRatio?: string;
}

export function buildImageEditPrompt({
  userPrompt,
  mode,
  tool,
  hasMask,
  aspectRatio
}: BuildImageEditPromptInput) {
  const trimmedPrompt = userPrompt.trim();
  const toolHint = tool ? toolHints[tool] : "";
  const ratioLine =
    aspectRatio && aspectRatio !== "original"
      ? `\n输出比例：\n${aspectRatio}，在保持主体完整的前提下调整构图。`
      : "";
  const maskBlock = hasMask
    ? `\n如果提供了 mask：\n- 只修改用户涂抹的 mask 区域。\n- mask 之外的区域必须尽量保持不变。\n- mask 边缘需要自然过渡，不要出现硬边、脏边或明显修补痕迹。\n`
    : "";

  return `请编辑用户上传的图片。

用户需求：
${trimmedPrompt || "根据当前编辑模式对图片进行自然、商业可用的优化。"}

编辑模式：
${modeCopy[mode]}
${toolHint ? `\n快捷工具意图：\n${toolHint}` : ""}${ratioLine}

要求：
- 严格按照用户需求进行 P 图和修图。
- 保留主体身份、构图、姿势、材质和真实细节。
- 没有被要求修改的区域尽量保持不变。
- 修复区域要自然融合原图的光线、阴影、纹理和透视。
- 除非用户明确要求，不要重绘整张图，不要改变拍摄视角、主体形状、主体位置或画面内容。
- 调色和增强类任务只做轻度摄影后期，避免过饱和、过度锐化、HDR 感、塑料感、油画感和 AI 生成感。
- 不要添加多余文字、水印、logo、边框或装饰。
- 不要让图片变成插画感，除非用户明确要求。
- 输出清晰、自然、商业可用的完整图片。
${maskBlock}`.trim();
}
