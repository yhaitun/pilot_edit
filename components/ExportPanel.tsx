"use client";

import type { OutputFormat } from "@/lib/types";
import { convertDataUrl, downloadDataUrl } from "@/lib/client/imageUtils";

export async function exportImage(dataUrl: string, format: OutputFormat) {
  const converted = await convertDataUrl(dataUrl, format);
  downloadDataUrl(converted, format);
}
