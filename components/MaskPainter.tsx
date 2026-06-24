"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

export interface MaskPainterHandle {
  clear: () => void;
  getMaskDataUrl: () => string | null;
}

interface MaskPainterProps {
  width: number;
  height: number;
  brushSize: number;
  eraser: boolean;
  enabled: boolean;
  className?: string;
}

export const MaskPainter = forwardRef<MaskPainterHandle, MaskPainterProps>(
  ({ width, height, brushSize, eraser, enabled, className }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [drawing, setDrawing] = useState(false);
    const lastPointRef = useRef<{ x: number; y: number } | null>(null);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = width;
      canvas.height = height;
    }, [width, height]);

    useImperativeHandle(ref, () => ({
      clear: () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      },
      getMaskDataUrl: () => {
        const canvas = canvasRef.current;
        if (!canvas) return null;
        return canvas.toDataURL("image/png");
      }
    }));

    function getPoint(event: React.PointerEvent<HTMLCanvasElement>) {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * canvas.width,
        y: ((event.clientY - rect.top) / rect.height) * canvas.height
      };
    }

    function paint(point: { x: number; y: number }) {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = brushSize;

      if (eraser) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.strokeStyle = "rgba(0, 0, 0, 1)";
      } else {
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = "rgba(15, 118, 110, 0.62)";
        ctx.fillStyle = "rgba(15, 118, 110, 0.62)";
      }

      const lastPoint = lastPointRef.current;
      if (lastPoint) {
        ctx.beginPath();
        ctx.moveTo(lastPoint.x, lastPoint.y);
        ctx.lineTo(point.x, point.y);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(point.x, point.y, brushSize / 2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      lastPointRef.current = point;
    }

    return (
      <canvas
        ref={canvasRef}
        className={className}
        style={{
          pointerEvents: enabled ? "auto" : "none",
          cursor: enabled ? "crosshair" : "default"
        }}
        onPointerDown={(event) => {
          if (!enabled) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          const point = getPoint(event);
          if (!point) return;
          setDrawing(true);
          lastPointRef.current = null;
          paint(point);
        }}
        onPointerMove={(event) => {
          if (!enabled || !drawing) return;
          const point = getPoint(event);
          if (point) paint(point);
        }}
        onPointerUp={(event) => {
          if (!enabled) return;
          event.currentTarget.releasePointerCapture(event.pointerId);
          setDrawing(false);
          lastPointRef.current = null;
        }}
        onPointerLeave={() => {
          setDrawing(false);
          lastPointRef.current = null;
        }}
      />
    );
  }
);

MaskPainter.displayName = "MaskPainter";
