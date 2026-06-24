"use client";

import { UploadCloud } from "lucide-react";

interface UploadPanelProps {
  inputRef: React.RefObject<HTMLInputElement>;
  onFileSelect: (file: File) => void;
}

export function UploadPanel({ inputRef, onFileSelect }: UploadPanelProps) {
  return (
    <>
      <input
        ref={inputRef}
        className="hidden"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFileSelect(file);
          event.currentTarget.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="group flex min-h-[22rem] w-full max-w-lg flex-col items-center justify-center gap-4 rounded-md border border-dashed border-zinc-300 bg-white/80 px-8 text-center shadow-editor transition hover:border-ink"
      >
        <span className="grid h-16 w-16 place-items-center rounded-full bg-ink text-white transition group-hover:scale-105">
          <UploadCloud size={30} />
        </span>
        <span className="text-lg font-semibold">上传一张图片开始 P 图</span>
        <span className="max-w-sm text-sm leading-6 text-zinc-500">
          支持 PNG、JPEG、WebP，最大 10MB。上传后可以输入自然语言、选择快捷工具或涂抹局部区域。
        </span>
      </button>
    </>
  );
}
