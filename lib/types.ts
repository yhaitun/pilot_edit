export type EditMode =
  | "full"
  | "local"
  | "background_remove"
  | "background_replace"
  | "object_remove"
  | "product_enhance"
  | "portrait_enhance"
  | "upscale"
  | "avatar"
  | "social_cover"
  | "outpaint"
  | "color_enhance";

export type QuickTool =
  | "background_remove"
  | "background_replace"
  | "object_remove"
  | "local_repaint"
  | "product_enhance"
  | "portrait_enhance"
  | "upscale"
  | "avatar"
  | "social_cover"
  | "outpaint"
  | "color_enhance";

export type OutputFormat = "png" | "jpeg" | "webp";

export type AspectRatio = "original" | "1:1" | "4:5" | "16:9" | "9:16";

export type CropSaveMode = "none" | "ratio" | "pixels";

export type CropSaveRatio = "1:1" | "4:5" | "16:9" | "9:16";

export interface AppConfig {
  imageModel: string;
  textModel: string;
  useTextPlanner: boolean;
  baseUrl: string;
  hasApiKey: boolean;
  mockMode: boolean;
}

export interface ImageInfo {
  name: string;
  type: string;
  size: number;
  width: number;
  height: number;
}

export interface EditHistoryItem {
  id: string;
  imageUrl: string;
  thumbnailUrl: string;
  prompt: string;
  userPrompt: string;
  mode: EditMode;
  tool?: QuickTool;
  model: string;
  textModel?: string;
  mockMode: boolean;
  createdAt: string;
}

export type ChatRole = "user" | "assistant" | "system";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  imageUrl?: string;
  mode?: EditMode;
  tool?: QuickTool;
  pending?: boolean;
  error?: string;
}

export interface ImageEditRequest {
  prompt: string;
  conversation?: Pick<ChatMessage, "role" | "content" | "mode" | "tool">[];
  tool?: QuickTool;
  mode: EditMode;
  outputFormat: OutputFormat;
  aspectRatio: AspectRatio;
}

export interface ImageEditSuccessResponse {
  success: true;
  imageUrl: string;
  prompt: string;
  userPrompt: string;
  intent?: string;
  mode: EditMode;
  model: string;
  textModel?: string;
  mockMode: boolean;
  createdAt: string;
}

export interface ImageEditErrorResponse {
  success: false;
  error: string;
}

export type ImageEditResponse = ImageEditSuccessResponse | ImageEditErrorResponse;

export interface QuickToolDefinition {
  id: QuickTool;
  mode: EditMode;
  label: string;
  shortLabel: string;
  prompt: string;
}
