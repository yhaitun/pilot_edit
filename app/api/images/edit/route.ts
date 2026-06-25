import { NextResponse } from "next/server";
import type { AspectRatio, EditMode, OutputFormat, QuickTool } from "@/lib/types";
import { getServerConfig } from "@/lib/server/config";
import { planImageEdit } from "@/lib/server/llmPlanner";
import { editImageWithOpenAI } from "@/lib/server/openaiImage";

export const runtime = "nodejs";

const modes: EditMode[] = [
  "full",
  "local",
  "background_remove",
  "background_replace",
  "object_remove",
  "product_enhance",
  "portrait_enhance",
  "upscale",
  "avatar",
  "social_cover",
  "outpaint",
  "color_enhance"
];
const outputFormats: OutputFormat[] = ["png", "jpeg", "webp"];
const aspectRatios: AspectRatio[] = ["original", "1:1", "4:5", "16:9", "9:16"];

function coerceValue<T extends string>(value: FormDataEntryValue | null, allowed: T[], fallback: T) {
  return typeof value === "string" && allowed.includes(value as T)
    ? (value as T)
    : fallback;
}

function errorResponse(error: string, status = 400) {
  return NextResponse.json({ success: false, error }, { status });
}

function parseConversation(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !value) return [];

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error && "status" in error) {
    const status = Number((error as { status?: number }).status);
    if (status === 401) return "API Key 无效或中转站鉴权失败。";
    if (status === 404) return "中转站不支持当前接口或模型，请检查 Base URL、模型名和 /v1 路径。";
    if (status === 429) return "中转站限流或额度不足，请稍后重试。";
    if (status >= 500) return `中转站返回 ${status}，可能是上游不可用或不支持当前模型/接口。`;
  }

  if (error instanceof Error) {
    if (error.message.includes("ETIMEDOUT")) return "连接中转站超时，请检查 Base URL 或网络。";
    if (error.message.includes("ECONNRESET")) return "中转站在图片生成过程中断开连接，通常是上游超时、排队过久或图片接口不稳定。";
    if (error.message.includes("Connection error")) return "连接中转站失败，请检查 Base URL 或网络。";
    return error.message;
  }

  return "图片编辑失败，请稍后重试";
}

export async function POST(request: Request) {
  const startedAt = Date.now();

  try {
    const config = getServerConfig();
    const formData = await request.formData();
    const image = formData.get("image");
    const mask = formData.get("mask");
    const prompt = String(formData.get("prompt") || "").trim();

    if (!(image instanceof File)) {
      return errorResponse("请上传 PNG、JPEG 或 WebP 图片。");
    }

    if (!["image/png", "image/jpeg", "image/webp"].includes(image.type)) {
      return errorResponse("仅支持 PNG、JPEG、WebP 图片。");
    }

    if (image.size > config.maxUploadBytes) {
      return errorResponse("图片不能超过 10MB。");
    }

    if (!prompt) {
      return errorResponse("请输入想怎么 P 图。");
    }

    const mode = coerceValue(formData.get("mode"), modes, "full");
    const outputFormat = coerceValue(formData.get("outputFormat"), outputFormats, "png");
    const aspectRatio = coerceValue(formData.get("aspectRatio"), aspectRatios, "original");
    const toolEntry = formData.get("tool");
    const tool = typeof toolEntry === "string" && toolEntry ? (toolEntry as QuickTool) : undefined;
    const maskFile = mask instanceof File && mask.size > 0 ? mask : undefined;
    const conversation = parseConversation(formData.get("conversation"));
    const parsedAt = Date.now();

    console.info("[api/images/edit] start", {
      imageModel: config.imageModel,
      useTextPlanner: config.useTextPlanner,
      baseUrl: config.baseUrl || "official",
      imageSize: image.size,
      mode,
      tool,
      hasMask: Boolean(maskFile)
    });

    const plan = config.useTextPlanner
      ? await planImageEdit({
          userPrompt: prompt,
          mode,
          tool,
          aspectRatio,
          hasMask: Boolean(maskFile),
          conversation
        })
      : {
          finalPrompt: prompt,
          intent: "已跳过文本规划，直接将用户指令发送给图片编辑模型。",
          textModel: "disabled",
          mockMode: config.mockMode
        };
    const plannedAt = Date.now();
    console.info("[api/images/edit] plan complete", {
      elapsedMs: plannedAt - parsedAt,
      useTextPlanner: config.useTextPlanner
    });

    const edited = await editImageWithOpenAI({
      image,
      mask: maskFile,
      editPrompt: plan.finalPrompt,
      mode,
      tool,
      outputFormat,
      aspectRatio
    });
    const editedAt = Date.now();
    console.info("[api/images/edit] image complete", {
      elapsedMs: editedAt - plannedAt,
      totalMs: editedAt - startedAt,
      model: edited.model,
      mockMode: edited.mockMode
    });

    return NextResponse.json({
      success: true,
      imageUrl: edited.imageUrl,
      prompt: edited.prompt,
      userPrompt: prompt,
      intent: plan.intent,
      mode,
      model: edited.model,
      textModel: plan.textModel,
      mockMode: edited.mockMode,
      createdAt: new Date().toISOString()
    });
  } catch (error) {
    console.error("[api/images/edit]", error);
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    );
  }
}
