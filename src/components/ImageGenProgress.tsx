"use client";

import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

/**
 * Smooth asymptotic progress tracker for 4K / 2K AI image generation.
 * Advances smoothly from 4% -> 96% with realistic stage labels & elapsed seconds
 * whenever `activeKey` is truthy, and resets cleanly when idle.
 */
export function useImageGenProgress(
  activeKey: string | number | boolean | null | undefined,
  expectedSeconds = 55,
  isZh = true,
  kind: "image" | "upload" | "sync" = "image"
) {
  const [pct, setPct] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!activeKey) {
      setPct(0);
      setElapsedSec(0);
      return;
    }

    const start = Date.now();
    setPct(6);
    setElapsedSec(0);

    const timer = setInterval(() => {
      const elapsed = (Date.now() - start) / 1000;
      setElapsedSec(Math.floor(elapsed));
      const tau = Math.max(4, expectedSeconds * 0.5);
      const raw = 6 + 90 * (1 - Math.exp(-elapsed / tau));
      setPct(Math.min(96, Math.max(6, Math.round(raw))));
    }, 250);

    return () => clearInterval(timer);
  }, [activeKey, expectedSeconds]);

  const stage =
    kind === "upload"
      ? pct < 35
        ? isZh
          ? "正在上传文件"
          : "Uploading file"
        : pct < 75
        ? isZh
          ? "处理透明通道与高清合成"
          : "Processing & compositing"
        : isZh
        ? "写入素材库"
        : "Saving to library"
      : kind === "sync"
      ? pct < 30
        ? isZh
          ? "连接目标店铺 API"
          : "Connecting store API"
        : pct < 70
        ? isZh
          ? "上传高清图片与图文数据"
          : "Uploading media & payload"
        : isZh
        ? "校验同步结果"
        : "Verifying sync status"
      : pct < 20
      ? isZh
        ? "连接 4K 出图引擎"
        : "Connecting 4K engine"
      : pct < 55
      ? isZh
        ? "渲染高清场景与材质"
        : "Rendering 4K scene"
      : pct < 82
      ? isZh
        ? "精修细节与色彩校准"
        : "Refining & color locking"
      : isZh
      ? "高清封装导出中"
      : "Finalizing output";

  return { pct, elapsedSec, stage };
}

/**
 * Translucent dark-glass overlay rendered inside any square / 16:9 image card
 * while generating or redoing an image.
 */
export function ImageGenCardOverlay({
  pct,
  stage,
  elapsedSec,
}: {
  pct: number;
  stage: string;
  elapsedSec: number;
}) {
  return (
    <div className="absolute inset-0 z-20 bg-slate-950/65 backdrop-blur-[2px] flex flex-col items-center justify-center p-5 text-white text-center">
      <div className="w-full max-w-[210px] space-y-2.5">
        <div className="flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-300" />
          <span className="text-xl font-extrabold tabular-nums tracking-tight">{pct}%</span>
        </div>
        <div className="w-full h-2 rounded-full bg-white/20 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-violet-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="text-[11px] font-semibold text-white/90">
          {stage} · {elapsedSec}s
        </div>
      </div>
    </div>
  );
}

/**
 * Slim inline progress bar rendered directly beneath any full-width action button.
 */
export function ImageGenProgressBar({
  pct,
  stage,
  elapsedSec,
}: {
  pct: number;
  stage: string;
  elapsedSec: number;
}) {
  return (
    <div className="w-full space-y-1.5 pt-1">
      <div className="flex items-center justify-between text-[11px] font-semibold text-[#5b5ce6]">
        <span>{stage}...</span>
        <span className="font-mono tabular-nums">
          {pct}% · {elapsedSec}s
        </span>
      </div>
      <div className="w-full h-2 rounded-full bg-indigo-100 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#5b5ce6] via-violet-500 to-emerald-500 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
