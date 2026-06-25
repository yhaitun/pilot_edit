"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChatPanel } from "@/components/ChatPanel";
import { HistoryPanel } from "@/components/HistoryPanel";
import { ImageCanvas } from "@/components/ImageCanvas";
import type { MaskPainterHandle } from "@/components/MaskPainter";
import { QUICK_TOOLS } from "@/components/QuickTools";
import { StatusBar } from "@/components/StatusBar";
import { TopToolbar } from "@/components/TopToolbar";
import { UploadPanel } from "@/components/UploadPanel";
import { ExportDialog, exportImage } from "@/components/ExportPanel";
import {
  MAX_UPLOAD_BYTES,
  applyLocalColorEnhance,
  applyLocalUpscale,
  dataUrlToFile,
  formatBytes,
  createOpenAIMaskFromPaint,
  getImageDimensions,
  isSupportedImage,
  makeThumbnail,
  prepareImageForEdit,
  readFileAsDataUrl
} from "@/lib/client/imageUtils";
import type {
  AppConfig,
  AspectRatio,
  CropSaveMode,
  CropSaveRatio,
  ChatMessage,
  EditHistoryItem,
  EditMode,
  ImageEditResponse,
  ImageInfo,
  OutputFormat,
  QuickTool,
  QuickToolDefinition
} from "@/lib/types";

type CompareMode = "result" | "original" | "side-by-side" | "slider";

function id() {
  return crypto.randomUUID();
}

export default function Home() {
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const maskRef = useRef<MaskPainterHandle>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [currentUrl, setCurrentUrl] = useState<string | null>(null);
  const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null);
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [mode, setMode] = useState<EditMode>("full");
  const [selectedTool, setSelectedTool] = useState<QuickTool | undefined>();
  const [outputFormat, setOutputFormat] = useState<OutputFormat>("png");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("original");
  const [localEdit, setLocalEdit] = useState(false);
  const [brushSize, setBrushSize] = useState(36);
  const [eraser, setEraser] = useState(false);
  const [compareMode, setCompareMode] = useState<CompareMode>("result");
  const [compareSlider, setCompareSlider] = useState(50);
  const [zoom, setZoom] = useState(100);
  const [history, setHistory] = useState<EditHistoryItem[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportCropMode, setExportCropMode] = useState<CropSaveMode>("none");
  const [exportCropRatio, setExportCropRatio] = useState<CropSaveRatio>("1:1");
  const [exportUseCustomRatio, setExportUseCustomRatio] = useState(false);
  const [exportCropRatioWidth, setExportCropRatioWidth] = useState(1);
  const [exportCropRatioHeight, setExportCropRatioHeight] = useState(1);
  const [exportCropWidth, setExportCropWidth] = useState(0);
  const [exportCropHeight, setExportCropHeight] = useState(0);
  const [exportLimitFileSize, setExportLimitFileSize] = useState(true);
  const [exportMinKb, setExportMinKb] = useState(14);
  const [exportMaxKb, setExportMaxKb] = useState(28);
  const [exportIdPhotoMode, setExportIdPhotoMode] = useState(false);
  const [exportIdPhotoBackground, setExportIdPhotoBackground] = useState("#ffffff");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/config")
      .then((response) => response.json())
      .then((data: AppConfig) => setConfig(data))
      .catch(() =>
        setConfig({
          imageModel: "unknown",
          textModel: "unknown",
          useTextPlanner: false,
          baseUrl: "",
          hasApiKey: false,
          mockMode: true
        })
      );
  }, []);

  const activeImageFile = useMemo(() => {
    return originalFile;
  }, [originalFile]);

  const imageWidth = imageInfo?.width;
  const imageHeight = imageInfo?.height;

  useEffect(() => {
    if (!imageWidth || !imageHeight) return;
    setExportCropWidth(imageWidth);
    setExportCropHeight(imageHeight);
  }, [imageWidth, imageHeight]);

  async function syncImageDimensions(imageUrl: string) {
    const dimensions = await getImageDimensions(imageUrl);
    setImageInfo((current) =>
      current
        ? {
            ...current,
            width: dimensions.width,
            height: dimensions.height
          }
        : current
    );
  }

  async function handleFile(file: File) {
    setError(null);

    if (!isSupportedImage(file)) {
      setError("仅支持 PNG、JPEG、WebP 图片。");
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setError(`图片不能超过 ${formatBytes(MAX_UPLOAD_BYTES)}。`);
      return;
    }

    const dataUrl = await readFileAsDataUrl(file);
    const dimensions = await getImageDimensions(dataUrl);

    setOriginalFile(file);
    setOriginalUrl(dataUrl);
    setCurrentUrl(dataUrl);
    setImageInfo({
      name: file.name,
      type: file.type,
      size: file.size,
      width: dimensions.width,
      height: dimensions.height
    });
    setHistory([]);
    setHistoryIndex(-1);
    setMessages([
      {
        id: id(),
        role: "assistant",
        content: "图片已上传。你可以直接告诉我想怎么改，也可以圈出局部区域后发送修改要求。",
        createdAt: new Date().toISOString(),
        imageUrl: dataUrl
      }
    ]);
    setCompareMode("result");
    setZoom(100);
    maskRef.current?.clear();
  }

  function handleQuickTool(tool: QuickToolDefinition) {
    setSelectedTool(tool.id);
    setMode(tool.mode);
    setLocalEdit(tool.mode === "local");
    setPrompt((current) => {
      if (!current.trim()) return tool.prompt;
      if (current.includes(tool.prompt)) return current;
      return `${current.trim()}\n${tool.prompt}`;
    });
  }

  function activePrompt() {
    return prompt.trim() || QUICK_TOOLS.find((tool) => tool.id === selectedTool)?.prompt || "";
  }

  async function commitEditedImage({
    imageUrl,
    finalPrompt,
    userPrompt,
    historyMode,
    textModel,
    model,
    mockMode,
    createdAt,
    pendingId,
    intent
  }: {
    imageUrl: string;
    finalPrompt: string;
    userPrompt: string;
    historyMode: EditMode;
    textModel?: string;
    model: string;
    mockMode: boolean;
    createdAt: string;
    pendingId: string;
    intent: string;
  }) {
    const thumbnailUrl = await makeThumbnail(imageUrl);
    const nextHistory = history.slice(0, historyIndex + 1);
    const item: EditHistoryItem = {
      id: id(),
      imageUrl,
      thumbnailUrl,
      prompt: finalPrompt,
      userPrompt,
      mode: historyMode,
      tool: selectedTool,
      model,
      textModel,
      mockMode,
      createdAt
    };

    nextHistory.push(item);
    setHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
    setCurrentUrl(imageUrl);
    await syncImageDimensions(imageUrl);
    setCompareMode("result");
    maskRef.current?.clear();
    setMessages((current) =>
      current.map((message) =>
        message.id === pendingId
          ? {
              ...message,
              content: `${intent}\n\n这版结果可以继续追问修改。`,
              pending: false,
              imageUrl,
              createdAt,
              mode: historyMode,
              tool: selectedTool
            }
          : message
      )
    );
    setPrompt("");
  }

  async function handleGenerate() {
    if (!activeImageFile || !currentUrl || !imageInfo) {
      setError("请先上传图片。");
      return;
    }

    const userPrompt = activePrompt();
    if (!userPrompt) {
      setError("请输入想怎么 P 图，或选择一个快捷工具。");
      return;
    }

    setLoading(true);
    setError(null);
    const now = new Date().toISOString();
    const userMessage: ChatMessage = {
      id: id(),
      role: "user",
      content: userPrompt,
      createdAt: now,
      mode,
      tool: selectedTool
    };
    const pendingId = id();
    const pendingMessage: ChatMessage = {
      id: pendingId,
      role: "assistant",
      content: localEdit ? "收到，我会只处理你涂抹的区域。" : "收到，我会基于当前图片继续编辑。",
      createdAt: now,
      pending: true,
      mode,
      tool: selectedTool
    };
    setMessages((current) => [...current, userMessage, pendingMessage]);

    try {
      if (mode === "color_enhance" && !localEdit) {
        const enhancedUrl = await applyLocalColorEnhance(currentUrl);
        await commitEditedImage({
          imageUrl: enhancedUrl,
          finalPrompt: userPrompt,
          userPrompt,
          historyMode: mode,
          textModel: "local",
          model: "local-canvas",
          mockMode: false,
          createdAt: new Date().toISOString(),
          pendingId,
          intent: "已用本地快速调色完成，未调用图片生成模型。"
        });
        return;
      }

      if (mode === "upscale" && !localEdit) {
        const upscaledUrl = await applyLocalUpscale(currentUrl);
        await commitEditedImage({
          imageUrl: upscaledUrl,
          finalPrompt: userPrompt,
          userPrompt,
          historyMode: mode,
          textModel: "local",
          model: "local-canvas-upscale",
          mockMode: false,
          createdAt: new Date().toISOString(),
          pendingId,
          intent: "已用本地 2 倍高清完成，未调用图片生成模型。"
        });
        return;
      }

      const preparedImage = await prepareImageForEdit(currentUrl);
      const imageFile = preparedImage.file;
      const formData = new FormData();
      formData.append("image", imageFile);
      formData.append("prompt", userPrompt);
      formData.append("mode", mode);
      formData.append("outputFormat", outputFormat);
      formData.append("aspectRatio", aspectRatio);
      if (selectedTool) formData.append("tool", selectedTool);
      formData.append(
        "conversation",
        JSON.stringify(
          messages.slice(-10).map((message) => ({
            role: message.role,
            content: message.content,
            mode: message.mode,
            tool: message.tool
          }))
        )
      );

      if (localEdit) {
        const maskDataUrl = maskRef.current?.getMaskDataUrl();
        if (maskDataUrl) {
          const uploadMask = await createOpenAIMaskFromPaint(
            maskDataUrl,
            preparedImage.width,
            preparedImage.height
          );
          if (uploadMask) {
            const maskFile = await dataUrlToFile(uploadMask, "mask.png", "image/png");
            formData.append("mask", maskFile);
          }
        }
      }

      const response = await fetch("/api/images/edit", {
        method: "POST",
        body: formData
      });
      const data = (await response.json()) as ImageEditResponse;

      if (!data.success) {
        throw new Error(data.error);
      }

      await commitEditedImage({
        imageUrl: data.imageUrl,
        finalPrompt: data.prompt,
        userPrompt: data.userPrompt,
        historyMode: data.mode,
        textModel: data.textModel,
        model: data.model,
        mockMode: data.mockMode,
        createdAt: data.createdAt,
        pendingId,
        intent: data.mockMode
          ? data.intent || "已生成 mock 结果。"
          : data.intent || "已完成图片编辑。"
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "图片编辑失败，请稍后重试";
      setError(message);
      setMessages((current) =>
        current.map((item) =>
          item.id === pendingId
            ? {
                ...item,
                content: message,
                pending: false,
                error: message
              }
            : item
        )
      );
    } finally {
      setLoading(false);
    }
  }

  function handleUndo() {
    if (historyIndex < 0) return;
    const nextIndex = historyIndex - 1;
    setHistoryIndex(nextIndex);
    const nextUrl = nextIndex >= 0 ? history[nextIndex].imageUrl : originalUrl;
    setCurrentUrl(nextUrl);
    if (nextUrl) void syncImageDimensions(nextUrl);
  }

  function handleRedo() {
    if (historyIndex >= history.length - 1) return;
    const nextIndex = historyIndex + 1;
    setHistoryIndex(nextIndex);
    const nextUrl = history[nextIndex].imageUrl;
    setCurrentUrl(nextUrl);
    void syncImageDimensions(nextUrl);
  }

  function handleSelectHistory(index: number) {
    const item = history[index];
    setHistoryIndex(index);
    setCurrentUrl(item.imageUrl);
    void syncImageDimensions(item.imageUrl);
    setPrompt(item.userPrompt);
    setMode(item.mode);
    setSelectedTool(item.tool);
  }

  function handleOpenExport() {
    if (!currentUrl) return;
    setExportOpen(true);
  }

  function handleIdPhotoModeChange(enabled: boolean) {
    setExportIdPhotoMode(enabled);
    if (!enabled) return;
    setExportCropMode("pixels");
    setOutputFormat("jpeg");
    setExportLimitFileSize(true);
    setExportMinKb(14);
    setExportMaxKb(28);
    setExportCropWidth(295);
    setExportCropHeight(413);
  }

  function handleApplyIdPhotoPreset(width: number, height: number) {
    setExportIdPhotoMode(true);
    setExportCropMode("pixels");
    setOutputFormat("jpeg");
    setExportLimitFileSize(true);
    setExportMinKb(14);
    setExportMaxKb(28);
    setExportCropWidth(width);
    setExportCropHeight(height);
  }

  async function handleExport() {
    if (!currentUrl || !imageInfo) return;
    try {
      if (exportLimitFileSize && exportMinKb > exportMaxKb) {
        setError("文件大小范围设置不正确。");
        return;
      }
      await exportImage(currentUrl, outputFormat, {
        cropMode: exportCropMode,
        cropRatio: exportCropRatio,
        useCustomRatio: exportUseCustomRatio,
        cropRatioWidth: exportCropRatioWidth,
        cropRatioHeight: exportCropRatioHeight,
        cropWidth: exportCropWidth,
        cropHeight: exportCropHeight,
        limitFileSize: exportLimitFileSize,
        minKb: exportMinKb,
        maxKb: exportMaxKb,
        idPhotoMode: exportIdPhotoMode,
        idPhotoBackground: exportIdPhotoBackground,
        imageWidth: imageInfo.width,
        imageHeight: imageInfo.height
      });
      setExportOpen(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "图片保存失败，请稍后重试";
      setError(message);
    }
  }

  const status = loading
    ? "编辑中"
    : currentUrl
      ? historyIndex >= 0
        ? `版本 ${historyIndex + 1}`
        : "原图"
      : "等待上传";

  return (
    <div className="flex h-screen min-h-[760px] flex-col overflow-hidden">
      <TopToolbar
        canUndo={historyIndex >= 0}
        canRedo={historyIndex < history.length - 1}
        canExport={Boolean(currentUrl)}
        compareMode={compareMode}
        zoom={zoom}
        outputFormat={outputFormat}
        onUploadClick={() => uploadInputRef.current?.click()}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onCompareModeChange={setCompareMode}
        onZoomChange={setZoom}
        onExport={handleOpenExport}
      />

      <div className="flex min-h-0 flex-1">
        <HistoryPanel
          imageInfo={imageInfo}
          history={history}
          currentIndex={historyIndex}
          onSelectHistory={handleSelectHistory}
        />

        <div className="relative flex min-w-0 flex-1 flex-col">
          {!currentUrl ? (
            <main className="flex flex-1 items-center justify-center bg-[#e8e4da] p-6">
              <UploadPanel inputRef={uploadInputRef} onFileSelect={handleFile} />
            </main>
          ) : (
            <ImageCanvas
              originalUrl={originalUrl}
              currentUrl={currentUrl}
              imageWidth={imageInfo?.width || 1024}
              imageHeight={imageInfo?.height || 1024}
              zoom={zoom}
              compareMode={compareMode}
              slider={compareSlider}
              localEdit={localEdit}
              brushSize={brushSize}
              eraser={eraser}
              loading={loading}
              maskRef={maskRef}
              onSliderChange={setCompareSlider}
            />
          )}
          <input
            ref={uploadInputRef}
            className="hidden"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleFile(file);
              event.currentTarget.value = "";
            }}
          />
        </div>

        <ChatPanel
          messages={messages}
          draft={prompt}
          mode={mode}
          aspectRatio={aspectRatio}
          outputFormat={outputFormat}
          localEdit={localEdit}
          brushSize={brushSize}
          eraser={eraser}
          selectedTool={selectedTool}
          loading={loading}
          error={error}
          canGenerate={Boolean(currentUrl)}
          onDraftChange={setPrompt}
          onModeChange={setMode}
          onAspectRatioChange={setAspectRatio}
          onOutputFormatChange={setOutputFormat}
          onLocalEditChange={setLocalEdit}
          onBrushSizeChange={setBrushSize}
          onEraserChange={setEraser}
          onQuickTool={handleQuickTool}
          onClearMask={() => maskRef.current?.clear()}
          onUploadClick={() => uploadInputRef.current?.click()}
          onGenerate={handleGenerate}
        />
      </div>

      <ExportDialog
        open={exportOpen}
        imageInfo={imageInfo}
        outputFormat={outputFormat}
        cropMode={exportCropMode}
        cropRatio={exportCropRatio}
        useCustomRatio={exportUseCustomRatio}
        cropRatioWidth={exportCropRatioWidth}
        cropRatioHeight={exportCropRatioHeight}
        cropWidth={exportCropWidth}
        cropHeight={exportCropHeight}
        limitFileSize={exportLimitFileSize}
        minKb={exportMinKb}
        maxKb={exportMaxKb}
        idPhotoMode={exportIdPhotoMode}
        idPhotoBackground={exportIdPhotoBackground}
        onClose={() => setExportOpen(false)}
        onOutputFormatChange={setOutputFormat}
        onCropModeChange={setExportCropMode}
        onCropRatioChange={setExportCropRatio}
        onUseCustomRatioChange={setExportUseCustomRatio}
        onCropRatioWidthChange={setExportCropRatioWidth}
        onCropRatioHeightChange={setExportCropRatioHeight}
        onCropWidthChange={setExportCropWidth}
        onCropHeightChange={setExportCropHeight}
        onLimitFileSizeChange={setExportLimitFileSize}
        onMinKbChange={setExportMinKb}
        onMaxKbChange={setExportMaxKb}
        onIdPhotoModeChange={handleIdPhotoModeChange}
        onIdPhotoBackgroundChange={setExportIdPhotoBackground}
        onApplyIdPhotoPreset={handleApplyIdPhotoPreset}
        onExport={() => void handleExport()}
      />

      <StatusBar config={config} imageInfo={imageInfo} status={status} />
    </div>
  );
}
