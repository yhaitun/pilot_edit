import OpenAI from "openai";
import type { AspectRatio, EditMode, QuickTool } from "@/lib/types";
import { getServerConfig } from "@/lib/server/config";

interface ConversationTurn {
  role: "user" | "assistant" | "system";
  content: string;
  mode?: EditMode;
  tool?: QuickTool;
}

interface PlanImageEditInput {
  userPrompt: string;
  mode: EditMode;
  tool?: QuickTool;
  aspectRatio: AspectRatio;
  hasMask: boolean;
  conversation: ConversationTurn[];
}

export interface ImageEditPlan {
  finalPrompt: string;
  intent: string;
  textModel: string;
  mockMode: boolean;
}

function fallbackPlan(input: PlanImageEditInput): ImageEditPlan {
  const config = getServerConfig();
  const maskHint = input.hasMask
    ? "用户提供了局部 mask，本次编辑必须只作用于涂抹区域。"
    : "用户没有提供 mask，本次编辑作用于整张图。";

  return {
    finalPrompt: `${input.userPrompt}\n\n上下文理解：${maskHint} 编辑模式为 ${input.mode}，输出比例为 ${input.aspectRatio}。保留未要求修改的区域，保持真实自然。`,
    intent: "本地 mock 计划：根据用户最新指令和当前编辑模式生成图片编辑 prompt。",
    textModel: config.textModel,
    mockMode: true
  };
}

function parseJsonObject(text: string) {
  const trimmed = text.trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");

  if (start < 0 || end < start) {
    throw new Error("No JSON object found in text model response.");
  }

  return JSON.parse(trimmed.slice(start, end + 1)) as {
    finalPrompt?: string;
    intent?: string;
  };
}

function buildPlannerUserMessage(input: PlanImageEditInput, recentConversation: string) {
  return `请基于以下信息生成图片编辑计划。

最近对话：
${recentConversation || "无"}

用户最新需求：
${input.userPrompt}

当前编辑模式：${input.mode}
快捷工具：${input.tool || "无"}
输出比例：${input.aspectRatio}
是否提供 mask：${input.hasMask ? "是" : "否"}

返回 JSON，格式：
{
  "intent": "一句话概括你理解的用户意图",
  "finalPrompt": "发送给图片编辑模型的最终 prompt，必须包含保留未修改区域、真实自然融合、禁止添加文字水印 logo 边框等约束。如果有 mask，强调只修改 mask 区域。"
}`;
}

export async function planImageEdit(input: PlanImageEditInput): Promise<ImageEditPlan> {
  const config = getServerConfig();

  if (config.mockMode) {
    return fallbackPlan(input);
  }

  const client = new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseUrl || undefined
  });

  const recentConversation = input.conversation
    .slice(-10)
    .map((turn) => `${turn.role}: ${turn.content}`)
    .join("\n");
  const systemPrompt =
    "你是一个专业 AI 修图助理。你的任务是理解用户和图片编辑器之间的对话，将用户最新需求改写成适合图片编辑模型的清晰 prompt。只返回 JSON。";
  const userMessage = buildPlannerUserMessage(input, recentConversation);

  if (config.textApi === "chat") {
    const completion = await client.chat.completions.create({
      model: config.textModel,
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: userMessage
        }
      ],
      temperature: 0.2
    });

    const text = completion.choices[0]?.message.content || "";
    const parsed = parseJsonObject(text);

    return {
      finalPrompt: parsed.finalPrompt || fallbackPlan(input).finalPrompt,
      intent: parsed.intent || "文本模型已理解用户修图意图。",
      textModel: config.textModel,
      mockMode: false
    };
  }

  const response = await client.responses.create({
    model: config.textModel,
    input: [
      {
        role: "system",
        content: systemPrompt
      },
      {
        role: "user",
        content: userMessage
      }
    ],
    temperature: 0.2
  });

  const text = response.output_text || "";
  const parsed = parseJsonObject(text);

  return {
    finalPrompt: parsed.finalPrompt || fallbackPlan(input).finalPrompt,
    intent: parsed.intent || "文本模型已理解用户修图意图。",
    textModel: config.textModel,
    mockMode: false
  };
}
