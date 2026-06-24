const DEFAULT_IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL || "gpt-image-1";
const DEFAULT_TEXT_MODEL = process.env.OPENAI_TEXT_MODEL || "gpt-4.1-mini";
const DEFAULT_TEXT_API = process.env.OPENAI_TEXT_API || "chat";
const DEFAULT_USE_TEXT_PLANNER = process.env.OPENAI_USE_TEXT_PLANNER === "true";

interface RuntimeConfig {
  apiKey?: string;
  baseUrl?: string;
  imageModel?: string;
  textModel?: string;
  mockMode?: boolean;
}

const runtimeConfig: RuntimeConfig = {};

export function getServerConfig() {
  const apiKey = runtimeConfig.apiKey ?? process.env.OPENAI_API_KEY ?? "";
  const baseUrl = runtimeConfig.baseUrl ?? process.env.OPENAI_BASE_URL ?? "";
  const envForceMock = process.env.MOCK_IMAGE_EDIT === "true";
  const forceMock = runtimeConfig.mockMode ?? envForceMock;
  const maxUploadMb = Number(process.env.MAX_IMAGE_UPLOAD_MB || "10");

  return {
    apiKey,
    baseUrl,
    imageModel: runtimeConfig.imageModel || DEFAULT_IMAGE_MODEL,
    textModel: runtimeConfig.textModel || DEFAULT_TEXT_MODEL,
    textApi: DEFAULT_TEXT_API === "responses" ? "responses" : "chat",
    useTextPlanner: DEFAULT_USE_TEXT_PLANNER,
    hasApiKey: Boolean(apiKey),
    mockMode: forceMock || !apiKey,
    maxUploadBytes: Number.isFinite(maxUploadMb)
      ? maxUploadMb * 1024 * 1024
      : 10 * 1024 * 1024
  };
}

export function updateRuntimeConfig(input: {
  apiKey?: string;
  baseUrl?: string;
  imageModel?: string;
  textModel?: string;
  mockMode?: boolean;
}) {
  if (typeof input.apiKey === "string" && input.apiKey.trim()) {
    runtimeConfig.apiKey = input.apiKey.trim();
  }

  if (typeof input.baseUrl === "string") {
    runtimeConfig.baseUrl = input.baseUrl.trim();
  }

  if (typeof input.imageModel === "string" && input.imageModel.trim()) {
    runtimeConfig.imageModel = input.imageModel.trim();
  }

  if (typeof input.textModel === "string" && input.textModel.trim()) {
    runtimeConfig.textModel = input.textModel.trim();
  }

  if (typeof input.mockMode === "boolean") {
    runtimeConfig.mockMode = input.mockMode;
  }

  return getPublicConfig();
}

export function clearRuntimeApiKey() {
  runtimeConfig.apiKey = "";
  return getPublicConfig();
}

export function getPublicConfig() {
  const config = getServerConfig();

  return {
    imageModel: config.imageModel,
    textModel: config.textModel,
    useTextPlanner: config.useTextPlanner,
    baseUrl: config.baseUrl,
    hasApiKey: config.hasApiKey,
    mockMode: config.mockMode
  };
}
