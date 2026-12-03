"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronRight,
  ImagePlus,
  Loader2,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { DICT, type Lang } from "@/lib/i18n";
import { ImageGenCardOverlay, useImageGenProgress } from "@/components/ImageGenProgress";
import { getBlueprintSpec, getProviderSpec, PRINTIFY_CATALOG } from "@/lib/printify-catalog";
import type { BrandSettings, PaletteColor, WorkspaceState } from "@/lib/types";

interface Props {
  lang: Lang;
  state: WorkspaceState;
  livePrintifyToken: string;
  liveShopifyToken: string;
  setLivePrintifyToken: (v: string) => void;
  setLiveShopifyToken: (v: string) => void;
  onSaveWorkspace: (patch: Record<string, unknown>) => Promise<void>;
  onStateReplaced: (next: WorkspaceState, toastMsg: string) => void;
}

type ModalKey =
  | null
  | "brand"
  | "garment"
  | "colors"
  | "mockups"
  | "prices"
  | "words"
  | "publishing"
  | "connections";

export function BrandSettingsPanel({
  lang,
  state,
  livePrintifyToken,
  liveShopifyToken,
  setLivePrintifyToken,
  setLiveShopifyToken,
  onSaveWorkspace,
  onStateReplaced,
}: Props) {
  const t = DICT[lang].settings;
  const bs = state.brandSettings;
  const [openModal, setOpenModal] = useState<ModalKey>(null);
  const [colorQuery, setColorQuery] = useState("");
  const [uploadingColor, setUploadingColor] = useState<string | null>(null);
  const slotUploadProg = useImageGenProgress(uploadingColor, 8, lang === "zh", "upload");
  const [draggingColor, setDraggingColor] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<string>("");
  const [testingConn, setTestingConn] = useState(false);
  const [oauthShopInput, setOauthShopInput] = useState(state.connections.shopify.shopDomain || "");
  const [oauthClientId, setOauthClientId] = useState("");
  const [oauthClientSecret, setOauthClientSecret] = useState("");
  const [oauthInfo, setOauthInfo] = useState<{
    configured: boolean;
    clientIdMasked: string;
    hasClientSecret: boolean;
    callbackUrl: string;
  } | null>(null);
  const [savingOauth, setSavingOauth] = useState(false);
  const [oauthMsg, setOauthMsg] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setOauthShopInput(state.connections.shopify.shopDomain || "");
  }, [state.connections.shopify.shopDomain]);

  useEffect(() => {
    if (openModal !== "connections") return;
    fetch("/api/shopify/oauth/config")
      .then((r) => r.json())
      .then((d) => setOauthInfo(d))
      .catch(() => {});
  }, [openModal]);

  const activeBlueprint = getBlueprintSpec(bs.garmentBlankId);
  const activeProvider = getProviderSpec(activeBlueprint, bs.printifyProviderId);
  const providerSupportedSet = new Set(activeProvider.supportedColorNames);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (openModal && !d.open) d.showModal();
    if (!openModal && d.open) d.close();
  }, [openModal]);

  const updateBrand = (patch: Partial<BrandSettings>) => {
    onSaveWorkspace({ brandSettings: patch });
  };

  const handleSelectBlueprint = (blankId: typeof bs.garmentBlankId) => {
    const bp = getBlueprintSpec(blankId);
    const prov = bp.providers[0];
    const supported = new Set(prov.supportedColorNames);
    const nextPalette = bp.colors.filter((c) => supported.has(c.name)).slice(0, 6);
    updateBrand({
      garmentBlankId: bp.id,
      garmentName: bp.name,
      printifyBlueprintId: bp.blueprintId,
      printifyProviderId: prov.id,
      providerName: `${prov.name} (${prov.location})`,
      maxPrintWidth: bp.maxPrintWidthCm,
      palette: nextPalette,
    });
  };

  const handleSelectProvider = (providerId: number) => {
    const prov = getProviderSpec(activeBlueprint, providerId);
    const supported = new Set(prov.supportedColorNames);
    const pruned = bs.palette.filter((c) => supported.has(c.name));
    const finalPalette = pruned.length
      ? pruned
      : activeBlueprint.colors.filter((c) => supported.has(c.name)).slice(0, 6);
    updateBrand({
      printifyProviderId: prov.id,
      providerName: `${prov.name} (${prov.location})`,
      palette: finalPalette,
    });
  };

  const togglePaletteColor = (col: PaletteColor) => {
    if (!providerSupportedSet.has(col.name)) return;
    const exists = bs.palette.some((c) => c.name === col.name);
    if (exists) {
      if (bs.palette.length <= 1) return;
      updateBrand({ palette: bs.palette.filter((c) => c.name !== col.name) });
    } else {
      if (bs.palette.length >= 16) return;
      updateBrand({ palette: [...bs.palette, col] });
    }
  };

  const handleUploadSlotPhoto = async (col: PaletteColor, file: File | undefined) => {
    if (!file) return;
    setUploadingColor(col.name);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("garmentColor", col.name);
      fd.append("garmentHex", col.hex);
      fd.append("isDarkGarment", String(col.isDark));
      const res = await fetch("/api/mockups", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.state) {
        onStateReplaced(
          data.state,
          lang === "zh"
            ? `已为「${col.name}」上传空白实拍图，并自动套用到全部设计`
            : `Mapped blank photo for ${col.name} and applied to all designs`
        );
      }
    } finally {
      setUploadingColor(null);
    }
  };

  const handleRemoveSlotPhoto = async (colorName: string) => {
    const res = await fetch(`/api/mockups?color=${encodeURIComponent(colorName)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (res.ok && data.state) {
      onStateReplaced(
        data.state,
        lang === "zh" ? `已移除「${colorName}」的实拍图` : `Removed mockup photo for ${colorName}`
      );
    }
  };

  const mappedMockupsCount = bs.palette.filter((col) =>
    state.mockupTemplates.some((m) => m.garmentColor === col.name && m.imageUrl)
  ).length;

  const minPrice = Math.min(...bs.enabledSizes.map((s) => bs.sizePricesCents[s] ?? 3595));

  const rows: {
    key: ModalKey;
    label: string;
    help: string;
    summary: React.ReactNode;
  }[] = [
    {
      key: "brand",
      label: t.r1Label,
      help: t.r1Help,
      summary: <span className="font-semibold text-[#171923]">{bs.brandName}</span>,
    },
    {
      key: "garment",
      label: t.r2Label,
      help: t.r2Help,
      summary: (
        <span className="text-[#2d3345]">
          <strong className="text-[#171923]">{bs.garmentName}</strong> · {bs.providerName} ·{" "}
          {bs.enabledSizes.join(" / ")}
        </span>
      ),
    },
    {
      key: "colors",
      label: t.r3Label,
      help: t.r3Help,
      summary: (
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center -space-x-1">
            {bs.palette.map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="w-5 h-5 rounded-full border-2 border-white shadow-sm"
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
          <span className="text-xs text-[#5f6678]">
            {lang === "zh"
              ? `已选 ${bs.palette.length} / 16 色（对齐 ${activeProvider.name}）`
              : `${bs.palette.length} / 16 selected (${activeProvider.name})`}
          </span>
        </div>
      ),
    },
    {
      key: "mockups",
      label: t.r4Label,
      help: t.r4Help,
      summary: (
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold border border-indigo-100">
            {mappedMockupsCount} / {bs.palette.length} {t.mapped}
          </span>
          <span className="text-xs text-[#5f6678]">
            {t.opacity} {Math.round(bs.defaultMockupOpacity * 100)}%
          </span>
        </div>
      ),
    },
    {
      key: "prices",
      label: t.r5Label,
      help: t.r5Help,
      summary: (
        <span className="text-[#2d3345]">
          {lang === "zh" ? "起售价 " : "From "}
          <strong className="font-mono text-[#171923]">${(minPrice / 100).toFixed(2)}</strong> ·{" "}
          {bs.compareAtEnabled
            ? lang === "zh"
              ? "已开启划线原价"
              : "Compare-at price on"
            : lang === "zh"
            ? "未开划线价"
            : "Compare-at off"}
        </span>
      ),
    },
    {
      key: "words",
      label: t.r6Label,
      help: t.r6Help,
      summary: (
        <span className="text-[#2d3345]">
          <code className="font-mono text-xs bg-indigo-50/70 text-indigo-800 px-2 py-0.5 rounded-md">
            {[bs.titlePrefix, lang === "zh" ? "{设计标题}" : "{Design}", bs.titleSuffix]
              .filter(Boolean)
              .join(" ")}
          </code>{" "}
          · AI {bs.aiProductTitles ? (lang === "zh" ? "自动起名已开" : "titles on") : "off"}
        </span>
      ),
    },
    {
      key: "publishing",
      label: t.r7Label,
      help: t.r7Help,
      summary: (
        <span className="text-[#2d3345]">
          <strong className="text-[#171923]">
            {bs.publishMode === "review-first" ? t.reviewFirst : t.fullAuto}
          </strong>{" "}
          · {bs.productPageTemplate}
        </span>
      ),
    },
  ];

  return (
    <div className="max-w-4xl space-y-5">
      {/* Intro & Store Connection Glass Pills */}
      <div className="glass-card rounded-[22px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs text-[#5f6678] leading-relaxed">{t.subtitle}</p>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setOpenModal("connections")}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/90 border border-indigo-100 hover:border-indigo-300 text-xs shadow-xs cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="font-semibold">Printify</span>
            <span className="text-[#5f6678] font-mono text-[11px]">{state.connections.printify.mode}</span>
          </button>
          <button
            type="button"
            onClick={() => setOpenModal("connections")}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/90 border border-indigo-100 hover:border-indigo-300 text-xs shadow-xs cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="font-semibold">Shopify</span>
            <span className="text-[#5f6678] text-[11px]">{state.connections.shopify.shopDomain}</span>
          </button>
        </div>
      </div>

      {/* 7-Step Frosted Glass Checklist */}
      <div className="glass-card rounded-[24px] divide-y divide-indigo-100/60 overflow-hidden">
        {rows.map((row) => (
          <div
            key={row.key}
            onClick={() => setOpenModal(row.key)}
            className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-white/60 transition-colors cursor-pointer"
          >
            <div className="min-w-0 space-y-1">
              <div className="text-sm font-semibold text-[#171923]">{row.label}</div>
              <div className="text-xs text-[#5f6678]">{row.help}</div>
              <div className="pt-0.5 text-xs">{row.summary}</div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpenModal(row.key);
              }}
              className="shrink-0 inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-white/90 border border-indigo-100 text-xs font-medium text-[#5b5ce6] hover:bg-indigo-50 transition-colors cursor-pointer"
            >
              {t.edit} <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Focused Apple Glass Modal */}
      <dialog
        ref={dialogRef}
        aria-labelledby="settings-modal-title"
        onClose={() => setOpenModal(null)}
        {...({ closedby: "any" } as Record<string, string>)}
        className="w-[min(800px,94vw)]"
      >
        {openModal && (
          <div className="flex flex-col max-h-[86vh]">
            <div className="px-6 py-4 border-b border-indigo-100/70 flex items-center justify-between bg-white/80">
              <h1 id="settings-modal-title" className="text-base font-semibold text-[#171923]">
                {openModal === "brand" && t.r1Label}
                {openModal === "garment" && t.r2Label}
                {openModal === "colors" && `${t.r3Label} · ${activeProvider.name}`}
                {openModal === "mockups" && `${t.r4Label} (${mappedMockupsCount}/${bs.palette.length})`}
                {openModal === "prices" && t.r5Label}
                {openModal === "words" && t.r6Label}
                {openModal === "publishing" && t.r7Label}
                {openModal === "connections" && (lang === "zh" ? "Printify & Shopify 店铺连接" : "Store Connections")}
              </h1>
              <form method="dialog">
                <button type="submit" aria-label="Close" className="p-1.5 rounded-full hover:bg-indigo-50 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </form>
            </div>

            <div className="p-6 bg-[#f6f7fd]/80 overflow-auto space-y-5 text-xs">
              {openModal === "brand" && (
                <div className="space-y-2">
                  <label className="block font-semibold">{t.r1Label}</label>
                  <input
                    type="text"
                    defaultValue={bs.brandName}
                    onBlur={(e) => updateBrand({ brandName: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-indigo-100 bg-white text-sm"
                  />
                </div>
              )}

              {openModal === "garment" && (
                <div className="space-y-5">
                  <div>
                    <div className="font-semibold mb-2">
                      {lang === "zh" ? "第 1 步：选择衣服款式 (Printify Blueprint)" : "1. Select Garment Blank"}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {PRINTIFY_CATALOG.map((bp) => {
                        const active = bp.id === activeBlueprint.id;
                        return (
                          <button
                            key={bp.id}
                            type="button"
                            onClick={() => handleSelectBlueprint(bp.id)}
                            className={`text-left p-3.5 rounded-2xl border bg-white cursor-pointer transition-all ${
                              active ? "border-[#5b5ce6] ring-2 ring-indigo-200/70" : "border-indigo-100/80 hover:border-indigo-300"
                            }`}
                          >
                            <div className="flex items-center justify-between font-semibold">
                              <span>{bp.name}</span>
                              {active && <Check className="w-4 h-4 text-[#5b5ce6]" />}
                            </div>
                            <div className="text-[11px] text-[#5f6678] mt-0.5">{bp.shortDesc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="font-semibold mb-2">
                      {lang === "zh" ? "第 2 步：选择 Printify 印刷工厂（色盘自动同步）" : "2. Select Printify Print Provider"}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activeBlueprint.providers.map((prov) => {
                        const active = prov.id === activeProvider.id;
                        return (
                          <button
                            key={prov.id}
                            type="button"
                            onClick={() => handleSelectProvider(prov.id)}
                            className={`text-left p-3.5 rounded-2xl border bg-white cursor-pointer transition-all ${
                              active ? "border-[#5b5ce6] bg-indigo-50/40 ring-2 ring-indigo-200/70" : "border-indigo-100/80"
                            }`}
                          >
                            <div className="flex items-center justify-between font-semibold">
                              <span>{prov.name} ({prov.location})</span>
                              <span className="font-mono text-[#5b5ce6]">${(prov.baseCostCents / 100).toFixed(2)}</span>
                            </div>
                            <div className="text-[11px] text-[#5f6678] mt-0.5">
                              {prov.avgProductionDays} · {prov.supportedColorNames.length}{" "}
                              {lang === "zh" ? "种有货颜色" : "colors in stock"}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-end gap-4">
                    <div className="flex-1">
                      <div className="font-semibold mb-1.5">
                        {lang === "zh" ? "第 3 步：勾选售卖尺码" : "3. Enabled Sizes"}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeBlueprint.sizes.map((sz) => {
                          const on = bs.enabledSizes.includes(sz);
                          return (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => {
                                const next = on
                                  ? bs.enabledSizes.filter((x) => x !== sz)
                                  : [...bs.enabledSizes, sz];
                                if (next.length) updateBrand({ enabledSizes: next });
                              }}
                              className={`px-3 py-1.5 rounded-xl font-mono border cursor-pointer ${
                                on ? "bg-[#5b5ce6] text-white border-[#5b5ce6]" : "bg-white border-indigo-100"
                              }`}
                            >
                              {sz}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="w-40">
                      <label className="block font-semibold mb-1.5">
                        {lang === "zh" ? `最大印花宽度 (${bs.maxPrintUnit})` : `Max width (${bs.maxPrintUnit})`}
                      </label>
                      <input
                        type="number"
                        step="0.05"
                        defaultValue={bs.maxPrintWidth}
                        onBlur={(e) => updateBrand({ maxPrintWidth: parseFloat(e.target.value) || 38.05 })}
                        className="w-full px-3 py-1.5 rounded-xl border border-indigo-100 bg-white font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {openModal === "colors" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[#5f6678]">
                      {lang === "zh"
                        ? `已选 ${bs.palette.length}/16 色 · 灰掉的色号代表 ${activeProvider.name} 暂不支持`
                        : `${bs.palette.length}/16 selected · dimmed colors are unavailable at ${activeProvider.name}`}
                    </span>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#5f6678] absolute left-3 top-2" />
                      <input
                        type="text"
                        value={colorQuery}
                        onChange={(e) => setColorQuery(e.target.value)}
                        placeholder={lang === "zh" ? "搜索色号..." : "Search colors..."}
                        className="pl-8 pr-3 py-1.5 rounded-full border border-indigo-100 bg-white w-48"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {activeBlueprint.colors
                      .filter((c) => c.name.toLowerCase().includes(colorQuery.toLowerCase()))
                      .map((col) => {
                        const supported = providerSupportedSet.has(col.name);
                        const selected = bs.palette.some((c) => c.name === col.name);
                        return (
                          <button
                            key={col.name}
                            type="button"
                            disabled={!supported}
                            onClick={() => togglePaletteColor(col)}
                            className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs transition-all ${
                              !supported
                                ? "opacity-40 cursor-not-allowed bg-slate-100 border-dashed border-slate-200 line-through"
                                : selected
                                ? "border-[#5b5ce6] bg-[#5b5ce6] text-white shadow-sm cursor-pointer"
                                : "border-indigo-100 bg-white hover:border-indigo-300 cursor-pointer"
                            }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                              style={{ backgroundColor: col.hex }}
                            />
                            <span className="truncate">{col.name}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}

              {openModal === "mockups" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-white border border-indigo-100 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-[#171923]">
                        {lang === "zh" ? "每个颜色绑定一张你的空白实拍图" : "Upload 1 blank studio photo per color"}
                      </div>
                      <div className="text-[#5f6678] mt-0.5">{t.r4Help}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[#5f6678]">{t.opacity}</span>
                      <input
                        type="range"
                        min={0.7}
                        max={1}
                        step={0.01}
                        value={bs.defaultMockupOpacity}
                        onChange={(e) => updateBrand({ defaultMockupOpacity: parseFloat(e.target.value) })}
                        className="w-24"
                      />
                      <span className="font-mono font-semibold w-9 text-[#5b5ce6]">
                        {Math.round(bs.defaultMockupOpacity * 100)}%
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {bs.palette.map((col) => {
                      const mapped = state.mockupTemplates.find((m) => m.garmentColor === col.name);
                      const isUploading = uploadingColor === col.name;

                      return (
                        <div
                          key={col.name}
                          className="rounded-2xl bg-white border border-indigo-100 overflow-hidden flex flex-col shadow-xs"
                        >
                          <div className="px-3.5 py-2.5 border-b border-indigo-50 flex items-center justify-between">
                            <span className="flex items-center gap-1.5 font-semibold">
                              <span
                                className="w-3 h-3 rounded-full border border-black/20"
                                style={{ backgroundColor: col.hex }}
                              />
                              {col.name}
                            </span>
                            {mapped ? (
                              <button
                                type="button"
                                onClick={() => handleRemoveSlotPhoto(col.name)}
                                className="text-slate-400 hover:text-rose-500 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <span className="text-[10px] font-mono text-slate-400">{t.unmapped}</span>
                            )}
                          </div>

                          <label
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (draggingColor !== col.name) setDraggingColor(col.name);
                            }}
                            onDragLeave={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setDraggingColor(null);
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setDraggingColor(null);
                              const dropped = e.dataTransfer.files?.[0];
                              if (dropped) handleUploadSlotPhoto(col, dropped);
                            }}
                            className={`relative aspect-square flex flex-col items-center justify-center cursor-pointer group transition-all ${
                              draggingColor === col.name
                                ? "bg-indigo-50 ring-2 ring-inset ring-[#5b5ce6]"
                                : "bg-[#f8f9fe]"
                            }`}
                          >
                            {isUploading ? (
                              <ImageGenCardOverlay
                                pct={slotUploadProg.pct}
                                stage={slotUploadProg.stage}
                                elapsedSec={slotUploadProg.elapsedSec}
                              />
                            ) : mapped?.imageUrl ? (
                              <>
                                <img src={mapped.imageUrl} alt={col.name} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-indigo-950/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-medium text-xs">
                                  {t.replaceSlot}
                                </div>
                              </>
                            ) : (
                              <div className="p-4 text-center space-y-1.5">
                                <ImagePlus className="w-6 h-6 text-indigo-300 mx-auto group-hover:text-[#5b5ce6]" />
                                <div className="font-medium text-[#2d3345]">{t.uploadSlot}</div>
                                <div className="text-[10px] text-slate-400">JPG / PNG · 1:1</div>
                              </div>
                            )}
                            <input
                              type="file"
                              accept="image/png,image/jpeg"
                              className="hidden"
                              onChange={(e) => handleUploadSlotPhoto(col, e.target.files?.[0])}
                            />
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {openModal === "prices" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[#5f6678]">{t.r5Help}</span>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                      <input
                        type="checkbox"
                        checked={bs.compareAtEnabled}
                        onChange={(e) => updateBrand({ compareAtEnabled: e.target.checked })}
                      />
                      <span>{lang === "zh" ? "同时设置划线原价" : "Set compare-at price"}</span>
                    </label>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {bs.enabledSizes.map((sz) => {
                      const cents = bs.sizePricesCents[sz] ?? 3595;
                      return (
                        <div key={sz} className="p-3 rounded-2xl bg-white border border-indigo-100">
                          <div className="flex justify-between mb-1 font-mono font-semibold">
                            <span>{sz}</span>
                            {bs.compareAtEnabled && (
                              <span className="line-through text-slate-400">
                                ${((cents + bs.compareAtMarkupCents) / 100).toFixed(2)}
                              </span>
                            )}
                          </div>
                          <input
                            type="number"
                            step="0.01"
                            defaultValue={(cents / 100).toFixed(2)}
                            onBlur={(e) => {
                              const val = Math.round(parseFloat(e.target.value) * 100);
                              if (!isNaN(val)) {
                                updateBrand({ sizePricesCents: { ...bs.sizePricesCents, [sz]: val } });
                              }
                            }}
                            className="w-full px-2.5 py-1.5 rounded-xl border border-indigo-100 font-mono bg-[#f8f9fe]"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {openModal === "words" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">{lang === "zh" ? "标题前缀（选填）" : "Title Prefix"}</label>
                      <input
                        type="text"
                        defaultValue={bs.titlePrefix}
                        onBlur={(e) => updateBrand({ titlePrefix: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-indigo-100 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">{lang === "zh" ? "标题后缀（如 T-shirt）" : "Title Suffix"}</label>
                      <input
                        type="text"
                        defaultValue={bs.titleSuffix}
                        onBlur={(e) => updateBrand({ titleSuffix: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-indigo-100 bg-white"
                      />
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={bs.aiProductTitles}
                      onChange={(e) => updateBrand({ aiProductTitles: e.target.checked })}
                    />
                    <span>{lang === "zh" ? "开启 AI 自动生成高转化英文标题" : "Enable AI product titles"}</span>
                  </label>
                  <div>
                    <label className="block font-semibold mb-1">{lang === "zh" ? "商品详情模板 (HTML)" : "Product Description (HTML)"}</label>
                    <textarea
                      rows={4}
                      defaultValue={bs.descriptionHtml}
                      onBlur={(e) => updateBrand({ descriptionHtml: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-indigo-100 bg-white font-mono text-[11px]"
                    />
                  </div>
                </div>
              )}

              {openModal === "publishing" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => updateBrand({ publishMode: "review-first" })}
                      className={`text-left p-3.5 rounded-2xl border bg-white cursor-pointer ${
                        bs.publishMode === "review-first" ? "border-[#5b5ce6] ring-2 ring-indigo-200/70" : "border-indigo-100"
                      }`}
                    >
                      <div className="font-semibold">{t.reviewFirst}</div>
                      <div className="text-[#5f6678] mt-0.5">{t.reviewFirstDesc}</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateBrand({ publishMode: "full-auto" })}
                      className={`text-left p-3.5 rounded-2xl border bg-white cursor-pointer ${
                        bs.publishMode === "full-auto" ? "border-[#5b5ce6] ring-2 ring-indigo-200/70" : "border-indigo-100"
                      }`}
                    >
                      <div className="font-semibold">{t.fullAuto}</div>
                      <div className="text-[#5f6678] mt-0.5">{t.fullAutoDesc}</div>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">{lang === "zh" ? "Shopify 商品页模板" : "Product page template"}</label>
                      <input
                        type="text"
                        defaultValue={bs.productPageTemplate}
                        onBlur={(e) => updateBrand({ productPageTemplate: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-indigo-100 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">{lang === "zh" ? "运费模板" : "Shipping profile"}</label>
                      <input
                        type="text"
                        defaultValue={bs.shippingProfile}
                        onBlur={(e) => updateBrand({ shippingProfile: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-indigo-100 bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {openModal === "connections" && (
                <div className="space-y-4">
                  <select
                    value={state.connections.printify.mode}
                    onChange={(e) =>
                      onSaveWorkspace({
                        connections: {
                          printify: { mode: e.target.value },
                          shopify: { mode: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-indigo-100 bg-white font-mono"
                  >
                    <option value="sandbox">{lang === "zh" ? "SANDBOX 沙盒演练模式（不会改动真实店铺）" : "SANDBOX Mode"}</option>
                    <option value="live">{lang === "zh" ? "LIVE API 正式模式（直连 Printify & Shopify）" : "LIVE API Mode"}</option>
                  </select>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      defaultValue={state.connections.printify.shopId}
                      onBlur={(e) => onSaveWorkspace({ connections: { printify: { shopId: e.target.value } } })}
                      placeholder="Printify Shop ID"
                      className="px-3 py-2 rounded-xl border border-indigo-100 bg-white font-mono"
                    />
                    <input
                      type="password"
                      value={livePrintifyToken}
                      onChange={(e) => setLivePrintifyToken(e.target.value)}
                      placeholder="Printify API Token"
                      className="px-3 py-2 rounded-xl border border-indigo-100 bg-white font-mono"
                    />
                    <input
                      type="text"
                      value={oauthShopInput}
                      onChange={(e) => setOauthShopInput(e.target.value)}
                      onBlur={(e) => onSaveWorkspace({ connections: { shopify: { shopDomain: e.target.value } } })}
                      placeholder="your-store.myshopify.com"
                      className="px-3 py-2 rounded-xl border border-indigo-100 bg-white font-mono"
                    />
                    <input
                      type="password"
                      value={liveShopifyToken}
                      onChange={(e) => setLiveShopifyToken(e.target.value)}
                      placeholder="Shopify Token (可选，推荐用下方一键授权)"
                      className="px-3 py-2 rounded-xl border border-indigo-100 bg-white font-mono"
                    />
                  </div>

                  {/* Shopify OAuth Redirect Authorization Card (Recommended) */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/80 to-white border border-indigo-200/80 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-[#171923] text-xs flex items-center gap-1.5">
                          <span>🔗</span>
                          <span>
                            {lang === "zh"
                              ? "Shopify 一键跳转授权（推荐 · 免手动找 Token）"
                              : "Shopify 1-Click OAuth Redirect (Recommended)"}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5f6678] mt-0.5">
                          {lang === "zh"
                            ? "只需在 Shopify Dev Dashboard 填一次 Client ID / Secret 与下方回调地址，以后所有店铺点按钮跳转授权即可自动拿到 Token，同时解锁 POD 上架 + SEO 博客推草稿。"
                            : "Configure Client ID & Secret once, then connect any Shopify store via OAuth redirect."}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full ${
                          oauthInfo?.configured
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {oauthInfo?.configured
                          ? lang === "zh"
                            ? `App 已配置 (${oauthInfo.clientIdMasked})`
                            : `App Ready (${oauthInfo.clientIdMasked})`
                          : lang === "zh"
                          ? "待填 Client ID / Secret"
                          : "Needs App Keys"}
                      </span>
                    </div>

                    {oauthInfo?.callbackUrl && (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-indigo-100 text-[11px]">
                        <div className="min-w-0">
                          <span className="text-[#7b849b] mr-1.5">
                            {lang === "zh" ? "回调地址 (Allowed redirection URL):" : "Redirect URL:"}
                          </span>
                          <code className="font-mono text-[#5b5ce6] break-all">{oauthInfo.callbackUrl}</code>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(oauthInfo.callbackUrl);
                            setOauthMsg(lang === "zh" ? "已复制回调地址" : "Copied redirect URL");
                          }}
                          className="shrink-0 px-2.5 py-1 rounded-full bg-indigo-50 text-[#5b5ce6] font-semibold hover:bg-indigo-100 cursor-pointer"
                        >
                          {lang === "zh" ? "复制" : "Copy"}
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={oauthClientId}
                        onChange={(e) => setOauthClientId(e.target.value)}
                        placeholder={
                          oauthInfo?.clientIdMasked
                            ? `Client ID (${oauthInfo.clientIdMasked})`
                            : "Shopify App Client ID"
                        }
                        className="px-3 py-2 rounded-xl border border-indigo-100 bg-white font-mono text-xs"
                      />
                      <input
                        type="password"
                        value={oauthClientSecret}
                        onChange={(e) => setOauthClientSecret(e.target.value)}
                        placeholder={
                          oauthInfo?.hasClientSecret
                            ? "Client Secret (已保存，留空不变)"
                            : "Shopify App Client Secret (shpss_...)"
                        }
                        className="px-3 py-2 rounded-xl border border-indigo-100 bg-white font-mono text-xs"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={savingOauth || (!oauthClientId.trim() && !oauthClientSecret.trim())}
                        onClick={async () => {
                          setSavingOauth(true);
                          setOauthMsg("");
                          try {
                            const res = await fetch("/api/shopify/oauth/config", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                clientId: oauthClientId,
                                clientSecret: oauthClientSecret,
                              }),
                            });
                            const data = await res.json();
                            if (res.ok) {
                              setOauthInfo((prev) => ({
                                callbackUrl: prev?.callbackUrl || `${window.location.origin}/api/shopify/oauth/callback`,
                                configured: data.configured,
                                clientIdMasked: data.clientIdMasked,
                                hasClientSecret: data.hasClientSecret,
                              }));
                              setOauthClientId("");
                              setOauthClientSecret("");
                              setOauthMsg(lang === "zh" ? "App 凭证已保存，现在可以点右侧按钮跳转授权！" : "Saved! Ready to authorize.");
                            } else {
                              setOauthMsg(data.error || "保存失败");
                            }
                          } finally {
                            setSavingOauth(false);
                          }
                        }}
                        className="px-3.5 py-2 rounded-full bg-white border border-indigo-200 text-[#2d3345] font-semibold hover:bg-indigo-50 cursor-pointer disabled:opacity-50"
                      >
                        {savingOauth
                          ? lang === "zh"
                            ? "保存中..."
                            : "Saving..."
                          : lang === "zh"
                          ? "保存 App 凭证"
                          : "Save App Keys"}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const targetShop = oauthShopInput.trim();
                          if (!targetShop) {
                            setOauthMsg(lang === "zh" ? "请先在上方填入你的店铺域名（xxx.myshopify.com）" : "Enter your .myshopify.com domain first");
                            return;
                          }
                          if (!oauthInfo?.configured) {
                            setOauthMsg(lang === "zh" ? "请先填入并保存 Shopify App 的 Client ID 和 Client Secret" : "Save Client ID & Secret first");
                            return;
                          }
                          window.location.href = `/api/shopify/oauth/start?shop=${encodeURIComponent(targetShop)}`;
                        }}
                        className="btn-gradient px-4 py-2 rounded-full text-xs font-semibold cursor-pointer shadow-sm"
                      >
                        {lang === "zh" ? "🔗 跳转 Shopify 一键授权" : "🔗 Authorize via Shopify OAuth"}
                      </button>

                      {oauthMsg && (
                        <span className="text-[11px] font-medium text-[#5b5ce6]">{oauthMsg}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      disabled={testingConn}
                      onClick={async () => {
                        setTestingConn(true);
                        setTestResult("");
                        try {
                          const res = await fetch("/api/connections/test", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              printifyToken: livePrintifyToken,
                              shopifyDomain: state.connections.shopify.shopDomain,
                              shopifyToken: liveShopifyToken,
                            }),
                          });
                          const data = await res.json();
                          if (data.state) {
                            onStateReplaced(data.state, lang === "zh" ? "连接信息已保存" : "Connection saved");
                          }
                          const msgs: string[] = [];
                          if (data.printify) msgs.push(`Printify: ${data.printify.detail}`);
                          if (data.shopify) msgs.push(`Shopify: ${data.shopify.detail}`);
                          setTestResult(
                            msgs.length
                              ? msgs.join(" | ")
                              : lang === "zh"
                              ? "请先填入 Printify Token 或 Shopify Token 再测试"
                              : "Enter a Printify or Shopify token first"
                          );
                        } finally {
                          setTestingConn(false);
                        }
                      }}
                      className="px-4 py-2 rounded-full bg-indigo-50 text-[#5b5ce6] font-semibold hover:bg-indigo-100 cursor-pointer disabled:opacity-50"
                    >
                      {testingConn
                        ? lang === "zh"
                          ? "正在测试连接..."
                          : "Testing..."
                        : lang === "zh"
                        ? "测试真实 API 连通性"
                        : "Test Live API Connection"}
                    </button>
                    {testResult && (
                      <span className="text-[11px] font-mono text-[#2d3345]">{testResult}</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-3.5 border-t border-indigo-100/70 bg-white/90 flex justify-end">
              <form method="dialog">
                <button type="submit" className="btn-gradient px-5 py-2 rounded-full text-xs font-semibold cursor-pointer">
                  {t.done}
                </button>
              </form>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
