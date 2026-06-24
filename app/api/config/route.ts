import { NextResponse } from "next/server";
import { clearRuntimeApiKey, getPublicConfig, updateRuntimeConfig } from "@/lib/server/config";

export async function GET() {
  return NextResponse.json(getPublicConfig());
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "配置格式不正确" }, { status: 400 });
  }

  if (body.clearApiKey === true) {
    return NextResponse.json(clearRuntimeApiKey());
  }

  return NextResponse.json(
    updateRuntimeConfig({
      apiKey: typeof body.apiKey === "string" ? body.apiKey : undefined,
      baseUrl: typeof body.baseUrl === "string" ? body.baseUrl : undefined,
      imageModel: typeof body.imageModel === "string" ? body.imageModel : undefined,
      textModel: typeof body.textModel === "string" ? body.textModel : undefined,
      mockMode: typeof body.mockMode === "boolean" ? body.mockMode : undefined
    })
  );
}
