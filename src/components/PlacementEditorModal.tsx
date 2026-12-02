"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  Loader2,
  RotateCw,
  X,
} from "lucide-react";
import type { MockupTemplate, ProductPlacement, ProductRecord } from "@/lib/types";

interface Props {
  product: ProductRecord | null;
  mockups: MockupTemplate[];
  onClose: () => void;
  onSave: (productId: string, placement: ProductPlacement) => Promise<void>;
}

export function PlacementEditorModal({ product, mockups, onClose, onSave }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [placement, setPlacement] = useState<ProductPlacement>({
    scale: 0.44,
    xOffset: 0,
    yRatio: 0.25,
    rotateDeg: 0,
  });
  const [previewColor, setPreviewColor] = useState<string>("Ivory");
  const [guideMode, setGuideMode] = useState<"none" | "center" | "thirds">("center");
  const [showPrintZone, setShowPrintZone] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [trackNote, setTrackNote] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (product) {
      setPlacement(product.placement);
      setPreviewColor(product.leadColor || product.activeColors[0] || "Ivory");
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [product]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose]);

  const fetchPreview = useCallback(
    async (designId: string, color: string, p: ProductPlacement) => {
      setLoading(true);
      try {
        const res = await fetch("/api/mockups/composite", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "preview",
            designId,
            garmentColor: color,
            scale: p.scale,
            xOffset: p.xOffset,
            yRatio: p.yRatio,
            rotateDeg: p.rotateDeg,
          }),
        });
        const data = await res.json();
        if (data.dataUrl) {
          setPreviewUrl(data.dataUrl);
          setTrackNote(data.matchedTrack || "");
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!product) return;
    const t = setTimeout(() => {
      fetchPreview(product.designId, previewColor, placement);
    }, 150);
    return () => clearTimeout(t);
  }, [product, previewColor, placement, fetchPreview]);

  const handleConfirm = async () => {
    if (!product) return;
    setSaving(true);
    try {
      await onSave(product.id, placement);
      dialogRef.current?.close();
    } finally {
      setSaving(false);
    }
  };

  const activeMockups = mockups.filter((m) =>
    product?.activeColors.includes(m.garmentColor)
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="placement-editor-title"
      {...({ closedby: "any" } as Record<string, string>)}
      className="w-[min(980px,94vw)]"
    >
      {product && (
        <div className="flex flex-col max-h-[88vh]">
          {/* Header */}
          <div className="px-6 py-4 border-b border-[#e6e8ec] flex items-center justify-between bg-white">
            <div>
              <h1 id="placement-editor-title" className="text-lg font-semibold text-[#111315]">
                Edit Placement · {product.fullTitle}
              </h1>
              <p className="text-xs text-[#68707a]">
                切换任意 Printify 颜色实时预览织物融合效果；确认后立即重渲染该商品全部实拍套图。
              </p>
            </div>
            <form method="dialog">
              <button
                type="submit"
                value="cancel"
                aria-label="关闭印花定位器"
                className="p-2 rounded-lg hover:bg-[#f3f4f6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Color Switcher Strip */}
          <div className="px-6 py-3 bg-[#fafafb] border-b border-[#e6e8ec] flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono uppercase text-[#68707a] mr-1">预览颜色:</span>
            {activeMockups.map((m) => {
              const selected = m.garmentColor === previewColor;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPreviewColor(m.garmentColor)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition-all cursor-pointer ${
                    selected
                      ? "bg-[#111315] text-white border-[#111315]"
                      : "bg-white text-[#111315] border-[#e6e8ec] hover:border-[#9ca3af]"
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-black/20"
                    style={{ backgroundColor: m.garmentHex }}
                  />
                  {m.garmentColor}
                </button>
              );
            })}
          </div>

          {/* Body */}
          <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 overflow-auto bg-[#fafafb]">
            {/* Left Canvas */}
            <div className="md:col-span-7">
              <div className="relative aspect-square rounded-2xl overflow-hidden border border-[#dcd4c7] bg-[#eae5dc] shadow-inner">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt={`${product.fullTitle} on ${previewColor}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#245c42]" />
                  </div>
                )}

                {/* Dotted Print Zone Overlay */}
                {showPrintZone && (
                  <div
                    className="pointer-events-none absolute border-2 border-dashed border-[#84cc16]/80 rounded-lg"
                    style={{
                      left: "27%",
                      top: "20%",
                      width: "46%",
                      height: "56%",
                    }}
                  />
                )}

                {/* Center / Thirds Guides */}
                {guideMode === "center" && (
                  <>
                    <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-[#c85d3b]/45" />
                    <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[#c85d3b]/45" />
                  </>
                )}
                {guideMode === "thirds" && (
                  <>
                    <div className="pointer-events-none absolute inset-y-0 left-1/3 w-px bg-[#245c42]/35" />
                    <div className="pointer-events-none absolute inset-y-0 left-2/3 w-px bg-[#245c42]/35" />
                    <div className="pointer-events-none absolute inset-x-0 top-1/3 h-px bg-[#245c42]/35" />
                    <div className="pointer-events-none absolute inset-x-0 top-2/3 h-px bg-[#245c42]/35" />
                  </>
                )}

                {loading && (
                  <div className="absolute top-3 right-3 bg-[#151e19]/80 text-white text-[11px] font-mono px-2.5 py-1 rounded-full flex items-center gap-1.5">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Rendering
                  </div>
                )}
                {trackNote && (
                  <div className="absolute bottom-3 left-3 bg-[#151e19]/85 text-[#bef264] text-[10px] font-mono px-2.5 py-1 rounded-lg">
                    {trackNote}
                  </div>
                )}
              </div>
            </div>

            {/* Right Controls */}
            <div className="md:col-span-5 bg-white rounded-2xl border border-[#e4ddd1] p-5 space-y-4">
              {/* 6 Quick Alignment Buttons */}
              <div>
                <div className="text-[11px] font-mono uppercase text-[#656e68] mb-2">一键对齐 (Align)</div>
                <div className="grid grid-cols-6 gap-1.5">
                  <button
                    type="button"
                    title="Align Left"
                    onClick={() => setPlacement((p) => ({ ...p, xOffset: -0.06 }))}
                    className="p-2 rounded-lg border border-[#e4ddd1] hover:bg-[#f2f7f4] flex justify-center cursor-pointer"
                  >
                    <AlignStartVertical className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Align Center Horizontally"
                    onClick={() => setPlacement((p) => ({ ...p, xOffset: 0 }))}
                    className="p-2 rounded-lg border border-[#e4ddd1] hover:bg-[#f2f7f4] flex justify-center cursor-pointer"
                  >
                    <AlignCenterVertical className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Align Right"
                    onClick={() => setPlacement((p) => ({ ...p, xOffset: 0.06 }))}
                    className="p-2 rounded-lg border border-[#e4ddd1] hover:bg-[#f2f7f4] flex justify-center cursor-pointer"
                  >
                    <AlignEndVertical className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Align Top"
                    onClick={() => setPlacement((p) => ({ ...p, yRatio: 0.21 }))}
                    className="p-2 rounded-lg border border-[#e4ddd1] hover:bg-[#f2f7f4] flex justify-center cursor-pointer"
                  >
                    <AlignStartHorizontal className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Align Middle Vertically"
                    onClick={() => setPlacement((p) => ({ ...p, yRatio: 0.27 }))}
                    className="p-2 rounded-lg border border-[#e4ddd1] hover:bg-[#f2f7f4] flex justify-center cursor-pointer"
                  >
                    <AlignCenterHorizontal className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Align Bottom"
                    onClick={() => setPlacement((p) => ({ ...p, yRatio: 0.34 }))}
                    className="p-2 rounded-lg border border-[#e4ddd1] hover:bg-[#f2f7f4] flex justify-center cursor-pointer"
                  >
                    <AlignEndHorizontal className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Scale */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="pe-scale" className="font-medium">印花尺寸 Scale</label>
                  <span className="font-mono text-[#245c42]">{Math.round(placement.scale * 100)}%</span>
                </div>
                <input
                  id="pe-scale"
                  type="range"
                  min={0.22}
                  max={0.62}
                  step={0.01}
                  value={placement.scale}
                  onChange={(e) => setPlacement((p) => ({ ...p, scale: parseFloat(e.target.value) }))}
                  className="w-full"
                />
              </div>

              {/* Top */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="pe-top" className="font-medium">距领口位置 Top</label>
                  <span className="font-mono text-[#245c42]">{Math.round(placement.yRatio * 100)}%</span>
                </div>
                <input
                  id="pe-top"
                  type="range"
                  min={0.16}
                  max={0.44}
                  step={0.01}
                  value={placement.yRatio}
                  onChange={(e) => setPlacement((p) => ({ ...p, yRatio: parseFloat(e.target.value) }))}
                  className="w-full"
                />
              </div>

              {/* Left */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="pe-left" className="font-medium">水平偏移 Left</label>
                  <span className="font-mono text-[#245c42]">{Math.round(placement.xOffset * 100)}%</span>
                </div>
                <input
                  id="pe-left"
                  type="range"
                  min={-0.12}
                  max={0.12}
                  step={0.01}
                  value={placement.xOffset}
                  onChange={(e) => setPlacement((p) => ({ ...p, xOffset: parseFloat(e.target.value) }))}
                  className="w-full"
                />
              </div>

              {/* Rotate */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="pe-rot" className="font-medium flex items-center gap-1">
                    <RotateCw className="w-3 h-3" /> 旋转角度 Rotate
                  </label>
                  <span className="font-mono text-[#245c42]">{placement.rotateDeg}°</span>
                </div>
                <input
                  id="pe-rot"
                  type="range"
                  min={-30}
                  max={30}
                  step={1}
                  value={placement.rotateDeg}
                  onChange={(e) => setPlacement((p) => ({ ...p, rotateDeg: parseInt(e.target.value, 10) }))}
                  className="w-full"
                />
              </div>

              {/* Guides & Print Zone */}
              <div className="pt-2 border-t border-[#efe9df] flex items-center justify-between gap-3 text-xs">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPrintZone}
                    onChange={(e) => setShowPrintZone(e.target.checked)}
                  />
                  <span>显示印花区</span>
                </label>
                <select
                  value={guideMode}
                  onChange={(e) => setGuideMode(e.target.value as "none" | "center" | "thirds")}
                  className="px-2.5 py-1 rounded-lg border border-[#dfd8cb] bg-[#faf8f4] text-xs"
                >
                  <option value="none">参考线：无</option>
                  <option value="center">参考线：中心十字</option>
                  <option value="thirds">参考线：九宫格</option>
                </select>
              </div>

              {/* Action CTA */}
              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setPlacement({ scale: 0.44, xOffset: 0, yRatio: 0.25, rotateDeg: 0 })}
                  className="px-3 py-2.5 rounded-xl border border-[#dfd8cb] text-xs font-medium hover:bg-[#faf8f4] cursor-pointer"
                >
                  重置居中
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl bg-[#111315] text-white text-xs font-semibold hover:bg-[#272a2e] cursor-pointer disabled:opacity-50"
                >
                  {saving ? "保存并重渲染中..." : "Use this placement · 应用并更新套图"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
