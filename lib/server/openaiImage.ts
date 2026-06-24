import OpenAI from "openai";
import type { EditMode, OutputFormat, QuickTool } from "@/lib/types";
import { getServerConfig } from "@/lib/server/config";
import { buildImageEditPrompt } from "@/lib/server/promptBuilder";

interface EditImageInput {
  image: File;
  mask?: File;
  editPrompt: string;
  mode: EditMode;
  tool?: QuickTool;
  outputFormat: OutputFormat;
  aspectRatio: string;
}

function dataUrlFromBase64(base64: string, mimeType = "image/png") {
  return `data:${mimeType};base64,${base64}`;
}

async function mockEditImage(file: File, prompt: string, outputFormat: OutputFormat) {
  const input = await file.arrayBuffer();
  const mimeType = file.type || `image/${outputFormat}`;
  const dataUrl = dataUrlFromBase64(
    Buffer.from(input).toString("base64"),
    mimeType
  );

  return {
    imageUrl: dataUrl,
    prompt,
    outputFormat
  };
}

export async function editImageWithOpenAI(input: EditImageInput) {
  const config = getServerConfig();
  const prompt = buildImageEditPrompt({
    userPrompt: input.editPrompt,
    mode: input.mode,
    tool: input.tool,
    hasMask: Boolean(input.mask),
    aspectRatio: input.aspectRatio
  });

  if (config.mockMode) {
    return {
      ...(await mockEditImage(input.image, prompt, input.outputFormat)),
      model: config.imageModel,
      mockMode: true
    };
  }

  const client = new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseUrl || undefined
  });

  const result = await client.images.edit({
    model: config.imageModel,
    image: input.image,
    mask: input.mask,
    prompt,
    n: 1,
    size: "1024x1024",
    response_format: "b64_json"
  });

  const first = result.data?.[0];

  if (!first?.b64_json) {
    throw new Error("OpenAI did not return image data.");
  }

  return {
    imageUrl: dataUrlFromBase64(first.b64_json),
    prompt,
    model: config.imageModel,
    mockMode: false
  };
}
