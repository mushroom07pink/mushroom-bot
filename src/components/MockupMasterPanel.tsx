"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  ImagePlus,
  Loader2,
  Lock,
  Palette,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  X,
} from "lucide-react";
import type { Lang } from "@/lib/i18n";
import {
  ImageGenCardOverlay,
  ImageGenProgressBar,
  useImageGenProgress,
} from "@/components/ImageGenProgress";
import {
  getBlueprintSpec,
  getProviderSpec,
  PRINTIFY_CATALOG,
} from "@/lib/printify-catalog";
import type { GarmentBlankId, PaletteColor, WorkspaceState } from "@/lib/types";

interface NichePropOption {
  id: string;
  zh: string;
  en: string;
  isApparel?: boolean;
}

interface GemScene {
  id: string;
  labelZh: string;
  surface: string;
  stylingName: string;
  stylingPrompt: string;
  apparelProp: string;
  propsPrompt: string;
}

interface CpcTestSlot {
  slot: number;
  labelZh: string;
  surface: string;
  stylingName: string;
  stylingPrompt: string;
  propsPrompt: string;
  blankUrl?: string;
  compositedDataUri?: string;
  deltaRgb?: number;
}

const DEFAULT_CPC_8_SLOTS: Omit<CpcTestSlot, "blankUrl" | "compositedDataUri" | "deltaRgb">[] = [
  {
    slot: 1,
    labelZh: "场景 1 · 浅原木地板 + 尤加利叶与 108 念珠（最多 2 道具）",
    surface: "authentic warm light natural oak wood plank floor with realistic fine wood grain",
    stylingName: "LOW-CPC HERO · 94%",
    stylingPrompt: "Clean straight-cut unisex flat-lay hero proportion.",
    propsPrompt:
      "Strictly 2 small proportional props in the extreme bottom corners only: a fresh green eucalyptus sprig tucked in the bottom-left corner, and a coiled dark wooden 108-bead mala necklace edge in the bottom-right corner.",
  },
  {
    slot: 2,
    labelZh: "场景 2 · 深胡桃木桌面 + 素陶茶碗与禅石（高对比暗木）",
    surface: "authentic rich dark satin walnut wood plank tabletop with natural matte wood grain",
    stylingName: "LOW-CPC HERO · 94%",
    stylingPrompt: "Clean straight-cut unisex flat-lay hero proportion.",
    propsPrompt:
      "Strictly 2 small proportional props in the extreme bottom corners only: a handmade speckled ceramic tea bowl edge in the bottom-left corner, and a smooth grey zen river stone in the bottom-right corner.",
  },
  {
    slot: 3,
    labelZh: "场景 3 · 燕麦粗亚麻布 + 铜颂钵与圣木束（织物肌理）",
    surface: "authentic neutral coarse woven natural oatmeal linen fabric surface with crisp textile weave",
    stylingName: "LOW-CPC HERO · 94%",
    stylingPrompt: "Clean straight-cut unisex flat-lay hero proportion.",
    propsPrompt:
      "Strictly 2 small proportional props in the extreme bottom corners only: a small twine-tied bundle of palo santo wood sticks in the bottom-left corner, and a small hammered brass singing bowl rim in the bottom-right corner.",
  },
  {
    slot: 4,
    labelZh: "场景 4 · 奶油洞石台面 + 紫水晶与真皮笔记（石材高级感）",
    surface: "authentic matte warm cream travertine natural stone surface with subtle mineral pores",
    stylingName: "LOW-CPC HERO · 94%",
    stylingPrompt: "Clean straight-cut unisex flat-lay hero proportion.",
    propsPrompt:
      "Strictly 2 small proportional props in the extreme bottom corners only: a small raw purple amethyst crystal in the bottom-left corner, and the corner of a vintage brown leather meditation journal in the bottom-right corner.",
  },
  {
    slot: 5,
    labelZh: "场景 5 · 暖灰微水泥 + 折叠瑜伽裤与软木砖（极简画报风）",
    surface: "authentic minimalist warm light-grey matte architectural concrete plaster surface",
    stylingName: "LOW-CPC HERO · 94%",
    stylingPrompt: "Clean straight-cut unisex flat-lay hero proportion.",
    propsPrompt:
      "Strictly 2 small proportional props in the extreme bottom corners only: the edge of neatly folded sage green yoga leggings in the bottom-left corner, and a natural cork yoga block corner in the bottom-right corner.",
  },
  {
    slot: 6,
    labelZh: "场景 6 · 天然编织竹席 + 西藏碰铃与原石香座（东方禅意）",
    surface: "authentic light natural woven bamboo tatami mat surface with fine crisp reed texture",
    stylingName: "LOW-CPC HERO · 94%",
    stylingPrompt: "Clean straight-cut unisex flat-lay hero proportion.",
    propsPrompt:
      "Strictly 2 small proportional props in the extreme bottom corners only: a small rustic stone incense holder in the bottom-left corner, and antique Tibetan bronze tingsha cymbals in the bottom-right corner.",
  },
  {
    slot: 7,
    labelZh: "场景 7 · 复古白漆木板 + 折叠亚麻裤与白水晶（清爽明亮）",
    surface: "authentic matte whitewashed vintage farmhouse wood plank surface with subtle grain",
    stylingName: "LOW-CPC HERO · 94%",
    stylingPrompt: "Clean straight-cut unisex flat-lay hero proportion.",
    propsPrompt:
      "Strictly 2 small proportional props in the extreme bottom corners only: the edge of neatly folded oatmeal linen joggers in the bottom-left corner, and a small raw clear quartz crystal point in the bottom-right corner.",
  },
  {
    slot: 8,
    labelZh: "场景 8 · 原色粗棉帆布 + 折叠针织开衫与抹茶碗（自然柔和）",
    surface: "authentic raw unbleached warm cream heavy cotton canvas surface",
    stylingName: "LOW-CPC HERO · 94%",
    stylingPrompt: "Clean straight-cut unisex flat-lay hero proportion.",
    propsPrompt:
      "Strictly 2 small proportional props in the extreme bottom corners only: the edge of a folded cream knit cardigan in the bottom-left corner, and a speckled stoneware matcha cup edge in the bottom-right corner.",
  },
];

interface Props {
  lang: Lang;
  state: WorkspaceState;
  onStateReplaced: (next: WorkspaceState, toastMsg: string) => void;
  onSaveWorkspace: (patch: Record<string, unknown>) => Promise<void>;
  onToast: (msg: string) => void;
  onNextStep: () => void;
}

export function MockupMasterPanel({
  lang,
  state,
  onStateReplaced,
  onSaveWorkspace,
  onToast,
  onNextStep,
}: Props) {
  const isZh = lang === "zh";
  const bs = state.brandSettings;

  // 1. Selected Garment Blank & Printify Provider
  const blueprint = getBlueprintSpec(bs.garmentBlankId);
  const provider = getProviderSpec(blueprint, bs.printifyProviderId);
  const supportedNames = new Set(provider.supportedColorNames);
  const supplierColors = blueprint.colors.filter((c) => supportedNames.has(c.name));

  // Sub-mode: Multi-Color Blank Masters vs Facebook CPC Single-Variable 6-8 Scene Testing Pack
  const [workspaceMode, setWorkspaceMode] = useState<"colors" | "fb-cpc">("colors");
  const [cpcColorName, setCpcColorName] = useState<string>(bs.palette[0]?.name || "Pepper");
  const [cpcCount, setCpcCount] = useState<6 | 8>(6);
  const [cpcSlots, setCpcSlots] = useState<CpcTestSlot[]>(DEFAULT_CPC_8_SLOTS);
  const [cpcDesignFile, setCpcDesignFile] = useState<File | null>(null);
  const [cpcDesignLabel, setCpcDesignLabel] = useState<string>("");
  const [cpcBusySlots, setCpcBusySlots] = useState<Record<number, number>>({});
  const [cpcRunningAll, setCpcRunningAll] = useState<boolean>(false);
  const [cpcShowBlankOnly, setCpcShowBlankOnly] = useState<Record<number, boolean>>({});
  const [squintTestMode, setSquintTestMode] = useState<boolean>(false);
  const [historyGallery, setHistoryGallery] = useState<
    { filename: string; colorSlug: string; imageUrl: string; createdAt: string }[]
  >([]);

  // 2. Style Mode: Mock-up GEM Auto vs Manual Upload
  const [styleMode, setStyleMode] = useState<"gem" | "upload">("gem");

  // 3. Interactive Color Picker Drawer (adds/removes cards automatically!)
  const [showColorPicker, setShowColorPicker] = useState<boolean>(false);
  const [colorSearch, setColorSearch] = useState<string>("");

  // 4. Per-card Lock state (so confirmed mockups stay protected while redoing individual cards)
  const [lockedColors, setLockedColors] = useState<Record<string, boolean>>({});

  // Mock-up GEM 4-scene auto-curated sets + Niche Prop Pool (matched to Step 1 niche!)
  const [syncedNiche, setSyncedNiche] = useState<string>("");
  const [propPool, setPropPool] = useState<NichePropOption[]>([]);
  const [selectedPropIds, setSelectedPropIds] = useState<string[]>([]);
  const [gemScenes, setGemScenes] = useState<GemScene[]>([]);
  const [activeSceneIdx, setActiveSceneIdx] = useState<number>(0);
  const [loadingScenes, setLoadingScenes] = useState<boolean>(false);

  const [surface, setSurface] = useState("");
  const [stylingName, setStylingName] = useState("BUNCHED/GATHERED");
  const [stylingPrompt, setStylingPrompt] = useState(
    "The bottom hem is softly bunched and gathered, creating natural fabric folds and texture."
  );
  const [nicheProps, setNicheProps] = useState("");

  const [generatingColors, setGeneratingColors] = useState<Record<string, number>>({});
  const [uploadingColor, setUploadingColor] = useState<string | null>(null);
  const [syncingColors, setSyncingColors] = useState(false);
  const [tryingColor, setTryingColor] = useState<string | null>(null);
  const [tryOnPreviews, setTryOnPreviews] = useState<Record<string, string>>({});

  // Independent live clock tick for ALL concurrently generating blank cards & CPC slots
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const activeCpcCount = Object.keys(cpcBusySlots).length;
  const activeBlankCount = Object.keys(generatingColors).length;
  const hasAnyParallelGen = activeCpcCount > 0 || activeBlankCount > 0;

  useEffect(() => {
    if (!hasAnyParallelGen) return;
    setNowTick(Date.now());
    const id = setInterval(() => setNowTick(Date.now()), 300);
    return () => clearInterval(id);
  }, [hasAnyParallelGen]);

  const calcProg = (startMs: number | undefined, expectedSec = 65) => {
    if (!startMs) return { pct: 0, elapsedSec: 0, stage: "" };
    const elapsed = Math.max(0, (nowTick - startMs) / 1000);
    const tau = Math.max(12, expectedSec * 0.52);
    const pct = Math.min(96, Math.max(4, Math.round(4 + 92 * (1 - Math.exp(-elapsed / tau)))));
    const stage =
      pct < 20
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
    return { pct, elapsedSec: Math.floor(elapsed), stage };
  };

  const uploadProg = useImageGenProgress(uploadingColor, 8, isZh, "upload");
  const tryProg = useImageGenProgress(tryingColor, 8, isZh, "upload");

  // Visual Swatch Picker for FB CPC
  const [showCpcColorPalette, setShowCpcColorPalette] = useState<boolean>(false);
  const [cpcColorSearch, setCpcColorSearch] = useState<string>("");

  const applyScene = useCallback((scene: GemScene) => {
    setSurface(scene.surface);
    setStylingName(scene.stylingName);
    setStylingPrompt(scene.stylingPrompt);
    setNicheProps(scene.propsPrompt);
  }, []);

  const loadGemScenes = useCallback(
    async (silent = false) => {
      setLoadingScenes(true);
      try {
        const res = await fetch("/api/mockups/gem-scenes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ brandId: state.activeBrandId }),
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data.scenes) && data.scenes.length) {
          setSyncedNiche(data.niche || bs.brandName);
          if (Array.isArray(data.propPool) && data.propPool.length) {
            setPropPool(data.propPool);
            const defaultIds = data.propPool.slice(0, 4).map((p: NichePropOption) => p.id);
            setSelectedPropIds(defaultIds);
          }
          setGemScenes(data.scenes);
          setActiveSceneIdx(0);
          applyScene(data.scenes[0]);
          if (!silent) {
            onToast(
              isZh
                ? `已按「${data.niche}」整理专属道具库并生成 4 套 Mock-up GEM 场景！`
                : `Curated niche props & 4 Mock-up GEM scenes!`
            );
          }
        }
      } finally {
        setLoadingScenes(false);
      }
    },
    [applyScene, bs.brandName, isZh, onToast, state.activeBrandId]
  );

  useEffect(() => {
    loadGemScenes(true);
  }, [loadGemScenes]);

  const handleSelectBlank = async (blankId: GarmentBlankId) => {
    const bp = getBlueprintSpec(blankId);
    const prov = bp.providers[0];
    const sup = new Set(prov.supportedColorNames);
    const nextPalette = bp.colors.filter((c) => sup.has(c.name)).slice(0, 6);
    await onSaveWorkspace({
      brandSettings: {
        garmentBlankId: bp.id,
        garmentName: bp.name,
        printifyBlueprintId: bp.blueprintId,
        printifyProviderId: prov.id,
        providerName: `${prov.name} (${prov.location})`,
        maxPrintWidth: bp.maxPrintWidthCm,
        palette: nextPalette,
      },
    });
    onToast(isZh ? `已切换款式：${bp.name} · ${prov.name}` : `Switched to ${bp.name}`);
  };

  const handleSelectProvider = async (providerId: number) => {
    const prov = getProviderSpec(blueprint, providerId);
    const sup = new Set(prov.supportedColorNames);
    const pruned = bs.palette.filter((c) => sup.has(c.name));
    const finalPalette = pruned.length
      ? pruned
      : blueprint.colors.filter((c) => sup.has(c.name)).slice(0, 6);
    await onSaveWorkspace({
      brandSettings: {
        printifyProviderId: prov.id,
        providerName: `${prov.name} (${prov.location})`,
        palette: finalPalette,
      },
    });
    onToast(isZh ? `已切换供应商：${prov.name}（实时支持 ${sup.size} 色）` : `Switched provider to ${prov.name}`);
  };

  const togglePaletteColor = async (col: PaletteColor) => {
    const exists = bs.palette.some((c) => c.name.toLowerCase() === col.name.toLowerCase());
    if (exists) {
      if (bs.palette.length <= 1) {
        onToast(isZh ? "至少保留 1 个售卖底色" : "Keep at least 1 color");
        return;
      }
      const next = bs.palette.filter((c) => c.name.toLowerCase() !== col.name.toLowerCase());
      await onSaveWorkspace({ brandSettings: { palette: next } });
    } else {
      if (bs.palette.length >= 16) {
        onToast(isZh ? "单款最多选择 16 个底色" : "Max 16 colors");
        return;
      }
      const next = [...bs.palette, col];
      await onSaveWorkspace({ brandSettings: { palette: next } });
    }
  };

  const handleQuickSwapScene = () => {
    if (!gemScenes.length) {
      loadGemScenes(false);
      return;
    }
    const nextIdx = (activeSceneIdx + 1) % gemScenes.length;
    setActiveSceneIdx(nextIdx);
    applyScene(gemScenes[nextIdx]);
    onToast(
      isZh
        ? `已立刻切换至方案 ${nextIdx + 1}/${gemScenes.length}：${gemScenes[nextIdx].labelZh}（${gemScenes[nextIdx].stylingName}）`
        : `Swapped to scene ${nextIdx + 1}/${gemScenes.length}`
    );
  };

  const coveredCount = bs.palette.filter((c) =>
    state.mockupTemplates.some(
      (m) => m.enabled && m.garmentColor.toLowerCase() === c.name.toLowerCase()
    )
  ).length;

  const handleSyncSupplierSwatches = async () => {
    setSyncingColors(true);
    try {
      const res = await fetch("/api/printify/sync-colors", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.state) {
        onStateReplaced(
          data.state,
          isZh
            ? `已直连 Printify 校准全部 ${data.palette?.length || bs.palette.length} 个官方色卡 HEX！`
            : `Synced official Printify HEX swatches!`
        );
        return;
      }
      onToast(data.error || "同步失败");
    } finally {
      setSyncingColors(false);
    }
  };

  const handleGenerateBlank = async (col: PaletteColor) => {
    if (lockedColors[col.name]) {
      onToast(isZh ? `「${col.name}」已锁定确认，如需重做请先点击解锁` : `${col.name} is locked`);
      return;
    }
    if (generatingColors[col.name]) return;
    setGeneratingColors((prev) => ({ ...prev, [col.name]: Date.now() }));
    try {
      const res = await fetch("/api/mockups/generate-blank", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          garmentColor: col.name,
          garmentHex: col.hex,
          isDarkGarment: col.isDark,
          garmentName: blueprint.name,
          surface,
          stylingPrompt,
          nicheProps,
          saveToLibrary: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || "生成失败");
        return;
      }
      if (data.state) {
        const cal = data.calibration;
        const calNote = cal ? `（Printify 色准 ${cal.measuredHex} · ΔRGB=${cal.deltaRgb}）` : "";
        onStateReplaced(
          data.state,
          isZh
            ? `已独立重做并校准「${col.name} (${col.hex})」空白母版${calNote}，其他已定母版不受影响！`
            : `Generated ${col.name} (${col.hex}) blank master!`
        );
      }
    } finally {
      setGeneratingColors((prev) => {
        const next = { ...prev };
        delete next[col.name];
        return next;
      });
    }
  };

  const handleUploadBlank = async (col: PaletteColor, file: File | undefined) => {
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
          isZh ? `已上传「${col.name}」自拍/实拍空白母版` : `Uploaded blank mockup for ${col.name}`
        );
      } else {
        onToast(data.error || "上传失败");
      }
    } finally {
      setUploadingColor(null);
    }
  };

  const toggleNicheProp = (prop: NichePropOption) => {
    setSelectedPropIds((prev) => {
      const exists = prev.includes(prop.id);
      const nextIds = exists
        ? prev.filter((id) => id !== prop.id)
        : [...prev, prop.id].slice(-3); // Strictly max 3 small edge props (low-CPC discipline!)
      const chosen = propPool.filter((p) => nextIds.includes(p.id));
      if (chosen.length) {
        const zones = [
          "in the extreme bottom-left corner",
          "in the extreme bottom-right corner",
          "near the outer top-right corner",
        ];
        const built =
          chosen.map((p, idx) => `${p.en} ${zones[idx % zones.length]}`).join(", ") + ".";
        setNicheProps(built);
      }
      return nextIds;
    });
  };

  const handleDeleteBlank = async (col: PaletteColor) => {
    // Safety guard: if currently previewing a try-on design, ONLY clear the try-on design and keep the blank mockup!
    if (tryOnPreviews[col.name]) {
      setTryOnPreviews((prev) => {
        const next = { ...prev };
        delete next[col.name];
        return next;
      });
      onToast(isZh ? `已移除「${col.name}」的试套设计图，原空白母版完整保留！` : `Removed try-on preview; blank master kept!`);
      return;
    }

    if (
      typeof window !== "undefined" &&
      !window.confirm(
        isZh
          ? `确定要删除「${col.name}」的空白 Mock-up 母版吗？（如只想移除试套设计，请先切回空白图）`
          : `Delete the blank mockup master for ${col.name}?`
      )
    ) {
      return;
    }

    const res = await fetch(`/api/mockups?color=${encodeURIComponent(col.name)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (res.ok && data.state) {
      setLockedColors((prev) => ({ ...prev, [col.name]: false }));
      onStateReplaced(
        data.state,
        isZh ? `已删除「${col.name}」母版，可重新生成或上传` : `Deleted ${col.name} blank master`
      );
    } else {
      onToast(data.error || "删除失败");
    }
  };

  const handleTryDesignOnBlank = async (
    col: PaletteColor,
    mockupImageUrl: string,
    file: File | undefined
  ) => {
    if (!file) return;
    setTryingColor(col.name);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mockupImageUrl", mockupImageUrl);
      fd.append("isDarkGarment", String(col.isDark));
      const res = await fetch("/api/mockups/try-design", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.previewDataUri) {
        setTryOnPreviews((prev) => ({ ...prev, [col.name]: data.previewDataUri }));
        onToast(
          isZh
            ? `已实时试套设计图到「${col.name}」母版（原空白母版未被修改，点左上角可切回空白图）！`
            : `Previewed design on ${col.name} blank master!`
        );
      } else {
        onToast(data.error || "试套失败");
      }
    } finally {
      setTryingColor(null);
    }
  };

  const activeCpcColor =
    bs.palette.find((c) => c.name.toLowerCase() === cpcColorName.toLowerCase()) ||
    supplierColors.find((c) => c.name.toLowerCase() === cpcColorName.toLowerCase()) ||
    bs.palette[0];

  // Auto-load persisted FB CPC slots & permanent historical mockup gallery so refreshing NEVER loses images!
  const loadPersistedCpc = useCallback(async () => {
    const targetColor = activeCpcColor?.name || "Pepper";
    try {
      const res = await fetch(
        `/api/mockups/cpc-pack?brandId=${encodeURIComponent(state.activeBrandId)}&color=${encodeURIComponent(targetColor)}`
      );
      const data = await res.json();
      if (res.ok) {
        const savedMap = (data.slots || {}) as Record<
          string,
          { slot: number; blankUrl?: string; deltaRgb?: number }
        >;
        setCpcSlots(
          DEFAULT_CPC_8_SLOTS.map((base) => {
            const hit = savedMap[String(base.slot)];
            return hit?.blankUrl
              ? { ...base, blankUrl: hit.blankUrl, deltaRgb: hit.deltaRgb ?? 0 }
              : { ...base };
          })
        );
        if (Array.isArray(data.history)) {
          setHistoryGallery(data.history);
        }
      }
    } catch {
      // ignore
    }
  }, [activeCpcColor?.name, state.activeBrandId]);

  useEffect(() => {
    loadPersistedCpc();
  }, [loadPersistedCpc]);

  const compositeCpcSlot = async (slotNum: number, blankUrl: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("mockupImageUrl", blankUrl);
    fd.append("isDarkGarment", String(activeCpcColor?.isDark ?? true));
    const res = await fetch("/api/mockups/try-design", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok && data.previewDataUri) {
      setCpcSlots((prev) =>
        prev.map((s) => (s.slot === slotNum ? { ...s, compositedDataUri: data.previewDataUri } : s))
      );
    }
  };

  const handleGenerateCpcSlot = async (slotObj: CpcTestSlot) => {
    if (!activeCpcColor) return;
    if (cpcBusySlots[slotObj.slot]) return;
    setCpcBusySlots((prev) => ({ ...prev, [slotObj.slot]: Date.now() }));
    try {
      const res = await fetch("/api/mockups/generate-blank", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          garmentColor: activeCpcColor.name,
          garmentHex: activeCpcColor.hex,
          isDarkGarment: activeCpcColor.isDark,
          garmentName: blueprint.name,
          surface: slotObj.surface,
          stylingPrompt: slotObj.stylingPrompt,
          nicheProps: slotObj.propsPrompt,
          saveToLibrary: false, // keep main color master untouched until user crowns a CPC champion!
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || `场景 ${slotObj.slot} 生成失败`);
        return;
      }
      const blankUrl = data.imageUrl as string;
      const deltaRgb = data.calibration?.deltaRgb;
      setCpcSlots((prev) =>
        prev.map((s) =>
          s.slot === slotObj.slot
            ? { ...s, blankUrl, deltaRgb, compositedDataUri: undefined }
            : s
        )
      );
      // Persist immediately to disk so refresh never loses it!
      fetch("/api/mockups/cpc-pack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandId: state.activeBrandId,
          color: activeCpcColor.name,
          slot: slotObj.slot,
          blankUrl,
          deltaRgb,
        }),
      })
        .then((r) => r.json())
        .then((saved) => {
          if (Array.isArray(saved.history)) setHistoryGallery(saved.history);
        })
        .catch(() => {});
      if (cpcDesignFile && blankUrl) {
        await compositeCpcSlot(slotObj.slot, blankUrl, cpcDesignFile);
      }
      onToast(
        isZh
          ? `FB 测款场景 #${slotObj.slot}（${activeCpcColor.name} · ΔRGB=${deltaRgb ?? 0}）已生成！`
          : `FB CPC Scene #${slotObj.slot} generated!`
      );
    } finally {
      setCpcBusySlots((prev) => {
        const next = { ...prev };
        delete next[slotObj.slot];
        return next;
      });
    }
  };

  const handleApplyDesignToAllCpc = async (file: File | undefined) => {
    if (!file) return;
    setCpcDesignFile(file);
    setCpcDesignLabel(file.name);
    const readySlots = cpcSlots.slice(0, cpcCount).filter((s) => Boolean(s.blankUrl));
    await Promise.all(
      readySlots.map((s) => (s.blankUrl ? compositeCpcSlot(s.slot, s.blankUrl, file) : Promise.resolve()))
    );
    onToast(
      isZh
        ? `已锁定同一测试设计「${file.name}」${readySlots.length ? `并自动套入 ${readySlots.length} 张已生成的测款场景` : "，生成场景后将自动套图"}！`
        : `Locked test design "${file.name}"!`
    );
  };

  const handleGenerateAllCpc = async () => {
    setCpcRunningAll(true);
    try {
      const targets = cpcSlots.slice(0, cpcCount);
      const missing = targets.filter((s) => !s.blankUrl);
      // If all slots already exist, redo all of them in parallel; otherwise generate all missing ones in parallel!
      const batch = missing.length > 0 ? missing : targets;
      await Promise.all(batch.map((s) => handleGenerateCpcSlot(s)));
    } finally {
      setCpcRunningAll(false);
    }
  };

  const handlePromoteCpcChampion = async (slotObj: CpcTestSlot) => {
    if (!activeCpcColor || !slotObj.blankUrl) return;
    const res = await fetch("/api/mockups/set-champion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        garmentColor: activeCpcColor.name,
        garmentHex: activeCpcColor.hex,
        isDarkGarment: activeCpcColor.isDark,
        imageUrl: slotObj.blankUrl,
        sceneName: slotObj.labelZh,
      }),
    });
    const data = await res.json();
    if (res.ok && data.state) {
      onStateReplaced(
        data.state,
        isZh
          ? `🏆 已将「${slotObj.labelZh}」设为 ${activeCpcColor.name} 的永久主力冠军母版！`
          : `Promoted Scene #${slotObj.slot} as ${activeCpcColor.name} champion master!`
      );
    }
  };

  const filteredSupplierColors = supplierColors.filter((c) =>
    c.name.toLowerCase().includes(colorSearch.trim().toLowerCase())
  );

  return (
    <div className="space-y-5 max-w-6xl">
      {/* Mode Switcher: Multi-Color Masters vs Facebook CPC Single-Variable 6-8 Scene Pack */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-full bg-white/90 border border-indigo-100 shadow-xs text-xs">
          <button
            type="button"
            onClick={() => setWorkspaceMode("colors")}
            className={`px-4 py-2 rounded-full font-bold transition cursor-pointer ${
              workspaceMode === "colors"
                ? "bg-[#5b5ce6] text-white shadow-xs"
                : "text-[#5f6678] hover:text-[#171923]"
            }`}
          >
            {isZh ? `各色主力空白母版 (${coveredCount}/${bs.palette.length})` : `Color Blank Masters (${coveredCount}/${bs.palette.length})`}
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceMode("fb-cpc")}
            className={`px-4 py-2 rounded-full font-bold transition cursor-pointer ${
              workspaceMode === "fb-cpc"
                ? "bg-gradient-to-r from-[#5b5ce6] to-[#7c5dfa] text-white shadow-xs"
                : "text-[#5f6678] hover:text-[#171923]"
            }`}
          >
            {isZh ? "🔥 Facebook CPC 测款包（同色同设计 × 6–8 场景）" : "🔥 FB CPC Test Pack (6–8 Scenes)"}
          </button>
        </div>

        <button
          type="button"
          onClick={onNextStep}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 cursor-pointer"
        >
          {isZh ? "下一步：Step 3 单图精做与审核" : "Next: Step 3 Design Studio"}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {workspaceMode === "fb-cpc" ? (
        <div className="space-y-5">
          {/* FB CPC Single-Variable Control Card */}
          <section className="glass-card rounded-[24px] p-5 space-y-4 border border-indigo-200/80">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-indigo-50 text-[#5b5ce6]">
                    <Trophy className="w-3.5 h-3.5" />
                    {isZh ? "Facebook 低 CPC 单变量测款纪律（CPC = CPM ÷ 1000 ÷ CTR）" : "Low-CPC Single-Variable Protocol"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSquintTestMode((v) => !v)}
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1 rounded-full border cursor-pointer transition-all ${
                      squintTestMode
                        ? "bg-amber-500 text-white border-amber-500 shadow-xs"
                        : "bg-white text-amber-800 border-amber-200 hover:bg-amber-50"
                    }`}
                    title={isZh ? "开启模糊模拟：检查 0.5 秒内眯着眼是否仍能一眼读懂胸口设计" : "Simulate 0.5s squint test"}
                  >
                    👁️ {squintTestMode ? (isZh ? "退出眯眼测试" : "Exit Squint Test") : isZh ? "0.5 秒眯眼测试" : "0.5s Squint Test"}
                  </button>
                </div>
                <h2 className="text-base font-bold text-[#171923] mt-1.5">
                  {isZh
                    ? "严格控制变量：同 1 色 + 同 1 设计 × 6 套大反差真实底材（94% 主角 T 恤 · ≤3 边缘小道具），跑出最低 CPC 冠军"
                    : "Same Color + Same Design × 6 High-Contrast Real Surfaces (94% Hero Tee · ≤3 Edge Props)"}
                </h2>
                <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[10px]">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-semibold">
                    ✓ 94% 固定底衫主角（去领标·极淡阴影）
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 font-semibold">
                    ✓ 最多 2–3 件外角小道具（中心 14 英寸留空）
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-semibold">
                    ✓ 验证安全测款色：
                  </span>
                  {(["Pepper", "Black", "Moss", "Navy"] as const).map((safeName) => {
                    const hit = supplierColors.find((c) => c.name.toLowerCase() === safeName.toLowerCase());
                    if (!hit) return null;
                    const active = activeCpcColor?.name.toLowerCase() === hit.name.toLowerCase();
                    return (
                      <button
                        key={hit.name}
                        type="button"
                        onClick={() => setCpcColorName(hit.name)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-semibold cursor-pointer ${
                          active
                            ? "bg-[#5b5ce6] text-white border-[#5b5ce6]"
                            : "bg-white text-[#2d3345] border-indigo-200 hover:bg-indigo-50"
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/20"
                          style={{ backgroundColor: hit.hex }}
                        />
                        {hit.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs">
              <div className="md:col-span-3 space-y-1 relative">
                <label className="font-bold text-[#171923] block">
                  {isZh ? "1. 锁定同一测试颜色（Printify 色板）" : "1. Lock Test Color (Swatch)"}
                </label>
                <button
                  type="button"
                  onClick={() => setShowCpcColorPalette((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-white border border-indigo-200 hover:border-[#5b5ce6] font-semibold text-[#171923] cursor-pointer"
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="w-4 h-4 rounded-full border border-black/15 shrink-0 shadow-xs"
                      style={{ backgroundColor: activeCpcColor?.hex || "#5F605B" }}
                    />
                    <span className="truncate">{activeCpcColor?.name || "Pepper"}</span>
                    <span className="font-mono text-[10px] text-[#7b849b]">
                      {activeCpcColor?.hex || "#5F605B"}
                    </span>
                  </span>
                  <Palette className="w-3.5 h-3.5 text-[#5b5ce6] shrink-0" />
                </button>

                {/* Quick inline swatch dots for active brand palette */}
                <div className="flex flex-wrap items-center gap-1 pt-1">
                  {bs.palette.slice(0, 9).map((c) => {
                    const active = activeCpcColor?.name.toLowerCase() === c.name.toLowerCase();
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => {
                          setCpcColorName(c.name);
                          setShowCpcColorPalette(false);
                        }}
                        title={`${c.name} (${c.hex})`}
                        className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                          active
                            ? "ring-2 ring-[#5b5ce6] ring-offset-1 scale-110 border-white"
                            : "border-black/15 hover:scale-110"
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setShowCpcColorPalette((v) => !v)}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-[#5b5ce6] hover:bg-indigo-100 cursor-pointer"
                  >
                    {showCpcColorPalette ? (isZh ? "收起" : "Hide") : `+${supplierColors.length}色`}
                  </button>
                </div>

                {showCpcColorPalette && (
                  <div className="absolute left-0 top-full mt-2 z-30 w-[340px] max-w-[90vw] p-3.5 rounded-2xl bg-white border border-indigo-200 shadow-xl space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#171923]">
                        {isZh
                          ? `Printify 官方色板（${supplierColors.length} 色）`
                          : `Printify Swatches (${supplierColors.length})`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowCpcColorPalette(false)}
                        className="p-1 rounded-full hover:bg-slate-100 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5 text-[#5f6678]" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={cpcColorSearch}
                      onChange={(e) => setCpcColorSearch(e.target.value)}
                      placeholder={isZh ? "搜索颜色，如 Blue Jean / Yam / Moss..." : "Search color..."}
                      className="w-full px-3 py-1.5 rounded-xl border border-indigo-100 text-[11px] outline-none focus:border-[#5b5ce6]"
                    />
                    <div className="grid grid-cols-6 gap-1.5 max-h-52 overflow-y-auto pr-1">
                      {supplierColors
                        .filter(
                          (c) =>
                            !cpcColorSearch.trim() ||
                            c.name.toLowerCase().includes(cpcColorSearch.trim().toLowerCase()) ||
                            c.hex.toLowerCase().includes(cpcColorSearch.trim().toLowerCase())
                        )
                        .map((c) => {
                          const active = activeCpcColor?.name.toLowerCase() === c.name.toLowerCase();
                          return (
                            <button
                              key={c.name}
                              type="button"
                              onClick={() => {
                                setCpcColorName(c.name);
                                setShowCpcColorPalette(false);
                              }}
                              title={`${c.name} (${c.hex})`}
                              className={`flex flex-col items-center gap-1 p-1 rounded-xl border cursor-pointer ${
                                active
                                  ? "border-[#5b5ce6] bg-indigo-50"
                                  : "border-transparent hover:bg-slate-50"
                              }`}
                            >
                              <span
                                className="w-6 h-6 rounded-full border border-black/15 shadow-xs"
                                style={{ backgroundColor: c.hex }}
                              />
                              <span className="text-[9px] text-[#2d3345] truncate w-full text-center leading-tight">
                                {c.name}
                              </span>
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="font-bold text-[#171923] block">
                  {isZh ? "2. 测款数量" : "2. Count"}
                </label>
                <div className="inline-flex p-1 rounded-2xl bg-white border border-indigo-200 w-full">
                  {([6, 8] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCpcCount(n)}
                      className={`flex-1 py-1.5 rounded-xl font-bold cursor-pointer ${
                        cpcCount === n ? "bg-[#5b5ce6] text-white" : "text-[#5f6678]"
                      }`}
                    >
                      {n} {isZh ? "款" : "scenes"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-4 space-y-1">
                <label className="font-bold text-[#171923] block">
                  {isZh ? "3. 上传同一张测试设计图 PNG（自动套入全部场景）" : "3. Lock 1 Test Design PNG"}
                </label>
                <label className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-white border border-indigo-200 hover:border-[#5b5ce6] cursor-pointer">
                  <span className="truncate font-medium text-[#2d3345]">
                    {cpcDesignLabel || (isZh ? "点击选择 1 张设计图 PNG..." : "Choose 1 PNG design...")}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-semibold shrink-0">
                    {isZh ? "选图" : "Pick"}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      handleApplyDesignToAllCpc(f);
                    }}
                  />
                </label>
              </div>

              <div className="md:col-span-3 space-y-1">
                <button
                  type="button"
                  disabled={cpcRunningAll}
                  onClick={handleGenerateAllCpc}
                  className="w-full btn-gradient inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-2xl font-semibold cursor-pointer disabled:opacity-50"
                >
                  {cpcRunningAll || activeCpcCount > 0 ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  {cpcRunningAll || activeCpcCount > 0
                    ? isZh
                      ? `并发生成中（${activeCpcCount} 张同时跑）`
                      : `Running ${activeCpcCount} in parallel`
                    : cpcSlots.slice(0, cpcCount).every((s) => s.blankUrl)
                    ? isZh
                      ? `一键并发重做全部 ${cpcCount} 套`
                      : `Redo All ${cpcCount} in Parallel`
                    : isZh
                    ? `一键并发生成全部 ${cpcCount} 套`
                    : `Generate All ${cpcCount} in Parallel`}
                </button>
              </div>
            </div>
            {activeCpcCount > 0 && (() => {
              const activeEntries = Object.entries(cpcBusySlots);
              const avgPct = Math.round(
                activeEntries.reduce((acc, [, start]) => acc + calcProg(start).pct, 0) / activeEntries.length
              );
              const maxSec = Math.max(...activeEntries.map(([, start]) => calcProg(start).elapsedSec));
              const slotTags = activeEntries.map(([k]) => `#${k}`).join("、");
              return (
                <ImageGenProgressBar
                  pct={avgPct}
                  stage={
                    isZh
                      ? `正在并发重做 ${activeCpcCount} 张（${slotTags}）· 各卡片独立进度`
                      : `Running ${activeCpcCount} scenes (${slotTags}) in parallel`
                  }
                  elapsedSec={maxSec}
                />
              );
            })()}
          </section>

          {/* 6 or 8 Scene CPC Grid */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {cpcSlots.slice(0, cpcCount).map((s) => {
              const busy = Boolean(cpcBusySlots[s.slot]);
              const slotProg = calcProg(cpcBusySlots[s.slot]);
              const showBlank = Boolean(cpcShowBlankOnly[s.slot]);
              const displayImg = !showBlank && s.compositedDataUri ? s.compositedDataUri : s.blankUrl;

              return (
                <div key={s.slot} className="glass-card rounded-[20px] overflow-hidden flex flex-col border border-indigo-100">
                  <div className="relative aspect-square bg-[#f4f5fb] flex items-center justify-center overflow-hidden">
                    {busy && (
                      <ImageGenCardOverlay
                        pct={slotProg.pct}
                        stage={slotProg.stage}
                        elapsedSec={slotProg.elapsedSec}
                      />
                    )}
                    {displayImg ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={displayImg}
                          alt={s.labelZh}
                          className={`w-full h-full object-cover transition-all duration-300 ${
                            squintTestMode ? "blur-[2.5px] scale-[0.96]" : ""
                          }`}
                        />
                        {s.compositedDataUri && (
                          <button
                            type="button"
                            onClick={() =>
                              setCpcShowBlankOnly((prev) => ({ ...prev, [s.slot]: !prev[s.slot] }))
                            }
                            className="absolute bottom-2.5 left-2.5 text-[10px] font-bold px-2.5 py-1 rounded-full bg-black/75 text-white cursor-pointer"
                          >
                            {showBlank ? (isZh ? "看套图效果" : "Show Art") : isZh ? "看空白母版" : "Show Blank"}
                          </button>
                        )}
                      </>
                    ) : (
                      <div className="p-4 text-center space-y-1.5">
                        <div
                          className="w-10 h-10 rounded-full mx-auto border-2 border-white shadow"
                          style={{ backgroundColor: activeCpcColor?.hex || "#5F605B" }}
                        />
                        <div className="text-[11px] font-bold text-[#171923]">{s.labelZh}</div>
                        <div className="text-[10px] text-[#7b849b]">{s.stylingName}</div>
                      </div>
                    )}
                    <span className="absolute top-2.5 left-2.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/95 text-[#171923] shadow-xs">
                      #{s.slot} · {activeCpcColor?.name}
                    </span>
                    {typeof s.deltaRgb === "number" && (
                      <span className="absolute top-2.5 right-2.5 text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500 text-white shadow-xs">
                        Δ{s.deltaRgb}
                      </span>
                    )}
                  </div>

                  <div className="p-2.5 bg-white space-y-2 text-[11px]">
                    <div className="font-semibold text-[#171923] truncate" title={s.labelZh}>
                      {s.labelZh}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleGenerateCpcSlot(s)}
                        className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-full font-semibold cursor-pointer disabled:opacity-50 ${
                          s.blankUrl
                            ? "bg-white border border-indigo-200 text-[#5b5ce6] hover:bg-indigo-50"
                            : "btn-gradient"
                        }`}
                      >
                        {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : s.blankUrl ? <RotateCcw className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
                        {busy ? `${slotProg.pct}%` : s.blankUrl ? (isZh ? "重做" : "Redo") : isZh ? "生成" : "Gen"}
                      </button>

                      {displayImg && (
                        <a
                          href={displayImg}
                          download={`fb-cpc-scene-${s.slot}-${(activeCpcColor?.name || "tee").toLowerCase()}.jpg`}
                          className="p-1.5 rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100 shrink-0"
                          title={isZh ? "下载测款图" : "Download"}
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      )}

                      {s.blankUrl && (
                        <button
                          type="button"
                          onClick={() => handlePromoteCpcChampion(s)}
                          className="p-1.5 rounded-full bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer shrink-0"
                          title={isZh ? "设为该颜色永久冠军母版" : "Set as Champion Blank Master"}
                        >
                          <Trophy className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      ) : (
        <>
      {/* STEP 2.1: Choose Garment Blank, Printify Supplier & Colors */}
      <section className="glass-card rounded-[24px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-indigo-50 text-[#5b5ce6]">
              <Sparkles className="w-3.5 h-3.5" />
              {isZh ? "STEP 2 · Mock-up 图生成工作台" : "STEP 2 · Mock-up Studio"}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">
              <ShieldCheck className="w-3.5 h-3.5" />
              {isZh ? `已覆盖 ${coveredCount}/${bs.palette.length} 色 · Printify 官方色准校验` : `${coveredCount}/${bs.palette.length} Covered`}
            </span>
            {syncedNiche && (
              <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-amber-50 text-amber-800">
                {isZh ? `赛道：${syncedNiche.slice(0, 28)}` : `Niche: ${syncedNiche.slice(0, 28)}`}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onNextStep}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 cursor-pointer"
          >
            {isZh ? "下一步：Step 3 单图精做与审核" : "Next: Step 3 Design Studio"}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Row 1: Supplier + Garment Style + Color Picker Button */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs">
          <div className="md:col-span-4 space-y-1">
            <label className="font-bold text-[#171923] block">
              {isZh ? "① 选择 T 恤款式（如 Comfort Colors 1717）" : "1. Garment Style"}
            </label>
            <select
              value={bs.garmentBlankId}
              onChange={(e) => handleSelectBlank(e.target.value as GarmentBlankId)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-indigo-200 font-semibold text-[#171923]"
            >
              {PRINTIFY_CATALOG.map((bp) => (
                <option key={bp.id} value={bp.id}>
                  {bp.name} (Blueprint #{bp.blueprintId})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 space-y-1">
            <label className="font-bold text-[#171923] block">
              {isZh ? "选择 Printify 供应商（自动对齐有货色）" : "Printify Supplier"}
            </label>
            <select
              value={bs.printifyProviderId}
              onChange={(e) => handleSelectProvider(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-indigo-200 font-semibold text-[#171923]"
            >
              {blueprint.providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.location}) · {p.supportedColorNames.length} 色
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowColorPicker((v) => !v)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl font-semibold transition cursor-pointer ${
                showColorPicker
                  ? "bg-[#5b5ce6] text-white shadow-sm"
                  : "bg-indigo-50 text-[#5b5ce6] hover:bg-indigo-100"
              }`}
            >
              <Palette className="w-4 h-4" />
              {isZh ? `选择 T 恤底色 (${bs.palette.length} 色)` : `Select Colors (${bs.palette.length})`}
            </button>
            <button
              type="button"
              disabled={syncingColors}
              onClick={handleSyncSupplierSwatches}
              className="px-3 py-2.5 rounded-2xl bg-white border border-indigo-200 text-[#5b5ce6] font-semibold hover:bg-indigo-50 cursor-pointer disabled:opacity-50"
              title={isZh ? "从已连接的 Printify 实时同步最新官方色值" : "Sync live Printify HEX"}
            >
              {syncingColors ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Expandable Interactive Color Selector (Click to auto-add / auto-remove cards below!) */}
        {showColorPicker && (
          <div className="p-4 rounded-2xl bg-white border border-indigo-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-bold text-[#171923]">
                  {isZh
                    ? `点选 ${blueprint.name} × ${provider.name} 官方底色（点击自动增加或减少下方 Mock-up 卡片）`
                    : `Toggle ${blueprint.name} colors (auto adds/removes cards below)`}
                </span>
                <span className="ml-2 text-[11px] font-mono text-[#5b5ce6]">
                  {bs.palette.length}/16 {isZh ? "已选" : "selected"}
                </span>
              </div>
              <input
                type="text"
                value={colorSearch}
                onChange={(e) => setColorSearch(e.target.value)}
                placeholder={isZh ? "搜索颜色名 e.g. Pepper / Moss / Ivory..." : "Filter colors..."}
                className="px-3 py-1.5 rounded-full bg-[#f6f7fd] border border-indigo-100 text-xs w-56"
              />
            </div>

            <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto p-1">
              {filteredSupplierColors.map((c) => {
                const selected = bs.palette.some(
                  (p) => p.name.toLowerCase() === c.name.toLowerCase()
                );
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => togglePaletteColor(c)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                      selected
                        ? "bg-indigo-50 border-[#5b5ce6] text-[#171923] font-semibold shadow-xs"
                        : "bg-white border-indigo-100 text-[#5f6678] hover:border-indigo-300"
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15 flex items-center justify-center"
                      style={{ backgroundColor: c.hex }}
                    >
                      {selected && (
                        <Check className={`w-2.5 h-2.5 ${c.isDark ? "text-white" : "text-[#171923]"}`} />
                      )}
                    </span>
                    <span>{c.name}</span>
                    <span className="font-mono text-[9px] text-[#7b849b]">{c.hex}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Row 2: Styling / Folding Mode Switcher (Mock-up GEM vs Self-Upload) */}
        <div className="pt-2 border-t border-indigo-100/80 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#171923]">
                {isZh ? "② T 恤样式、摆放与褶皱方式：" : "2. Tee Styling & Folding Mode:"}
              </span>
              <div className="inline-flex p-1 rounded-full bg-white border border-indigo-100">
                <button
                  type="button"
                  onClick={() => setStyleMode("gem")}
                  className={`px-3 py-1 rounded-full font-semibold transition cursor-pointer ${
                    styleMode === "gem" ? "bg-[#5b5ce6] text-white" : "text-[#5f6678]"
                  }`}
                >
                  {isZh ? "遵循 Mock-up GEM 规范生成" : "Mock-up GEM Rules"}
                </button>
                <button
                  type="button"
                  onClick={() => setStyleMode("upload")}
                  className={`px-3 py-1 rounded-full font-semibold transition cursor-pointer ${
                    styleMode === "upload" ? "bg-[#5b5ce6] text-white" : "text-[#5f6678]"
                  }`}
                >
                  {isZh ? "自己上传实拍空白母版" : "Upload My Own Blanks"}
                </button>
              </div>
            </div>

            {styleMode === "gem" && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleQuickSwapScene}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#5b5ce6] text-white text-xs font-semibold hover:bg-indigo-600 cursor-pointer shadow-xs"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  {isZh ? "不满意？一键立刻更换场景与道具" : "Swap Scene & Props"}
                </button>
                <button
                  type="button"
                  disabled={loadingScenes}
                  onClick={() => loadGemScenes(false)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-indigo-200 text-xs font-semibold text-[#5b5ce6] hover:bg-indigo-50 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingScenes ? "animate-spin" : ""}`} />
                  {isZh ? "重出 4 套" : "New 4"}
                </button>
              </div>
            )}
          </div>

          {styleMode === "gem" ? (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50/75 to-white border border-indigo-100 space-y-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {gemScenes.map((sc, idx) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setActiveSceneIdx(idx);
                      applyScene(sc);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                      idx === activeSceneIdx
                        ? "bg-[#5b5ce6] text-white shadow-xs"
                        : "bg-white border border-indigo-100 text-[#4b5563] hover:border-[#5b5ce6]"
                    }`}
                  >
                    {idx + 1}. {sc.labelZh}
                  </button>
                ))}
              </div>

              {/* Niche-Matched Prop Pool Picker (Pick 2-3 authentic props for this exact niche BEFORE placing!) */}
              {propPool.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-bold text-[#171923]">
                    {isZh
                      ? `本赛道专属道具库（先选定 2–3 件「${syncedNiche.slice(0, 22)}」道具，再自动摆放至四角，已选 ${selectedPropIds.length}/3）：`
                      : `Curated Niche Props (Pick 2–3 props to place in corners, ${selectedPropIds.length}/3 selected):`}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {propPool.map((p) => {
                      const active = selectedPropIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => toggleNicheProp(p)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] border transition cursor-pointer ${
                            active
                              ? "bg-emerald-50 border-emerald-500 text-emerald-800 font-semibold"
                              : "bg-white border-indigo-100 text-[#4b5563] hover:border-indigo-300"
                          }`}
                        >
                          {active && <Check className="w-3 h-3 text-emerald-600" />}
                          <span>{p.zh}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold text-[#171923] block text-[11px]">
                    {isZh ? "背景材质（Background Surface）" : "Background Surface"}
                  </label>
                  <input
                    type="text"
                    value={surface}
                    onChange={(e) => setSurface(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-indigo-100 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-[#171923] block text-[11px]">
                    {isZh ? `衣身摆放与褶皱（${stylingName}）` : `Styling & Folds (${stylingName})`}
                  </label>
                  <input
                    type="text"
                    value={stylingPrompt}
                    onChange={(e) => setStylingPrompt(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-indigo-100 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-[#171923] block text-[11px]">
                    {isZh ? "角落服饰 + 赛道道具（裁切 50–70%）" : "Corner Apparel + Niche Props"}
                  </label>
                  <input
                    type="text"
                    value={nicheProps}
                    onChange={(e) => setNicheProps(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-indigo-100 text-xs"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 text-xs text-[#2d3345]">
              {isZh
                ? "当前为「自己上传实拍空白母版」模式：你可以直接在下方对应颜色卡片点「上传」，替换为你自己拍摄或购买的高清空白 T 恤图（不会影响其他颜色卡片，也可随时切回 Mock-up GEM 自动生成）。"
                : "Manual upload mode: click Upload on any color card below to use your own studio blank photos."}
            </div>
          )}
        </div>
      </section>

      {/* Color-by-Color Blank Master Grid (Each card has independent Redo / Upload / Download / Lock!) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {bs.palette.map((col) => {
          const tpl = state.mockupTemplates.find(
            (m) => m.garmentColor.toLowerCase() === col.name.toLowerCase()
          );
          const isGen = Boolean(generatingColors[col.name]);
          const cardProg = calcProg(generatingColors[col.name]);
          const isUp = uploadingColor === col.name;
          const isTrying = tryingColor === col.name;
          const isLocked = Boolean(lockedColors[col.name]);
          const tryPreview = tryOnPreviews[col.name];

          return (
            <div
              key={col.name}
              className={`glass-card rounded-[22px] overflow-hidden flex flex-col border ${
                isLocked ? "border-emerald-300 ring-1 ring-emerald-200" : "border-indigo-100/80"
              }`}
            >
              <div className="relative aspect-square bg-[#f4f5fb] flex items-center justify-center overflow-hidden">
                {(isGen || isUp || isTrying) && (
                  <ImageGenCardOverlay
                    pct={isGen ? cardProg.pct : isUp ? uploadProg.pct : tryProg.pct}
                    stage={isGen ? cardProg.stage : isUp ? uploadProg.stage : tryProg.stage}
                    elapsedSec={isGen ? cardProg.elapsedSec : isUp ? uploadProg.elapsedSec : tryProg.elapsedSec}
                  />
                )}
                {tpl?.imageUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={tryPreview || tpl.imageUrl}
                      alt={`${col.name} blank master`}
                      className="w-full h-full object-cover"
                    />
                    {tryPreview && (
                      <button
                        type="button"
                        onClick={() =>
                          setTryOnPreviews((prev) => {
                            const next = { ...prev };
                            delete next[col.name];
                            return next;
                          })
                        }
                        className="absolute bottom-3 left-3 inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1.5 rounded-full bg-rose-600 text-white hover:bg-rose-700 cursor-pointer shadow-md"
                      >
                        <X className="w-3.5 h-3.5" />
                        {isZh ? "移除试套图（恢复空白）" : "Remove Try-On"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setLockedColors((prev) => ({ ...prev, [col.name]: !prev[col.name] }))
                      }
                      className={`absolute top-3 right-3 inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full shadow cursor-pointer ${
                        isLocked
                          ? "bg-emerald-600 text-white"
                          : "bg-white/95 text-[#2d3345] border border-indigo-100 hover:bg-emerald-50"
                      }`}
                      title={isZh ? "锁定已确定的 Mock-up，防止误点重做" : "Lock confirmed mockup"}
                    >
                      {isLocked ? (
                        <>
                          <Lock className="w-3 h-3" /> {isZh ? "已锁定确认" : "Locked"}
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" /> {isZh ? "已就绪" : "Ready"}
                        </>
                      )}
                    </button>
                  </>
                ) : (
                  <div className="text-center p-5 space-y-2">
                    <div
                      className="w-14 h-14 rounded-full mx-auto border-2 border-white shadow"
                      style={{ backgroundColor: col.hex }}
                    />
                    <div className="text-xs font-semibold text-[#5f6678]">
                      {blueprint.name} · {col.name}
                    </div>
                    <div className="text-[11px] font-mono text-[#7b849b]">
                      Printify 官方色值 {col.hex}
                    </div>
                  </div>
                )}

                <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 border border-indigo-100 shadow-xs text-[11px] font-semibold text-[#171923]">
                  <span
                    className="w-3 h-3 rounded-full border border-black/10"
                    style={{ backgroundColor: col.hex }}
                  />
                  <span>{col.name}</span>
                  <span className="font-mono text-[10px] text-[#7b849b]">{col.hex}</span>
                </div>
              </div>

              {/* Independent Per-Card Action Bar: Redo / Upload / Download */}
              <div className="p-3 bg-white/95 flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  disabled={isGen || isUp || isLocked}
                  onClick={() => handleGenerateBlank(col)}
                  className={`flex-1 inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-full font-semibold cursor-pointer disabled:opacity-45 ${
                    tpl
                      ? "bg-white border border-indigo-200 text-[#5b5ce6] hover:bg-indigo-50"
                      : "btn-gradient"
                  }`}
                  title={
                    isLocked
                      ? isZh
                        ? "已锁定，点击右上角解锁后可重做"
                        : "Unlock first to redo"
                      : isZh
                      ? "仅重做当前这一张，不影响其他已确定的 Mock-up"
                      : "Redo only this mockup"
                  }
                >
                  {isGen ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : tpl ? (
                    <RotateCcw className="w-3.5 h-3.5" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  {isGen
                    ? `${isZh ? "生成中" : "Working"} ${cardProg.pct}%`
                    : tpl
                    ? isZh
                      ? "重做"
                      : "Redo"
                    : isZh
                    ? "生成母版"
                    : "Generate"}
                </button>

                <label
                  className="inline-flex items-center gap-1 py-2 px-2.5 rounded-full bg-indigo-50 text-[#5b5ce6] font-semibold hover:bg-indigo-100 cursor-pointer shrink-0"
                  title={isZh ? "上传你自己的空白 T 恤实拍母版" : "Upload your own blank tee photo"}
                >
                  {isUp ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
                  <span>{isUp ? `${uploadProg.pct}%` : isZh ? "传空白" : "Upload"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      handleUploadBlank(col, f);
                    }}
                  />
                </label>

                {tpl?.imageUrl && (
                  <label
                    className="inline-flex items-center gap-1 py-2 px-2.5 rounded-full bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100 cursor-pointer shrink-0"
                    title={isZh ? "上传设计图实时试套看效果（不改动原空白母版）" : "Try a design PNG on this blank"}
                  >
                    {isTrying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>{isTrying ? `${tryProg.pct}%` : isZh ? "试套图" : "Try Art"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        handleTryDesignOnBlank(col, tpl.imageUrl, f);
                      }}
                    />
                  </label>
                )}

                {tpl?.imageUrl && (
                  <a
                    href={tryPreview || tpl.imageUrl}
                    download={`${tryPreview ? "preview" : "blank-master"}-${col.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.jpg`}
                    className="inline-flex items-center gap-1 py-2 px-2.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold hover:bg-emerald-100 shrink-0"
                    title={isZh ? "下载高清图" : "Download"}
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                )}

                {tpl?.imageUrl && (
                  <button
                    type="button"
                    onClick={() => handleDeleteBlank(col)}
                    className="p-2 rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer shrink-0"
                    title={isZh ? "删除当前母版（清空该色卡片）" : "Delete this mockup"}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}

                {tpl?.imageUrl && isLocked && (
                  <button
                    type="button"
                    onClick={() => setLockedColors((prev) => ({ ...prev, [col.name]: false }))}
                    className="p-2 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer shrink-0"
                    title={isZh ? "解锁" : "Unlock"}
                  >
                    <Unlock className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>
        </>
      )}

      {/* Permanent Historical Generated Mockup Library (Auto-saved to disk — NEVER lost on refresh!) */}
      {historyGallery.length > 0 && (
        <section className="glass-card rounded-[24px] p-5 space-y-3 border border-indigo-100/80">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#171923]">
                {isZh
                  ? `🖼️ 历史已生成空白母版图库（共 ${historyGallery.length} 张 · 永久落盘不丢失）`
                  : `🖼️ Saved Blank Mockup Library (${historyGallery.length} files persisted on disk)`}
              </h3>
              <p className="text-[11px] text-[#5f6678]">
                {isZh
                  ? "所有花 Token 生成过的空白母版都会自动归档在这里，刷新页面、切颜色或重做旧图都绝不丢失，随时下载或设为冠军母版。"
                  : "Every AI-generated blank mockup is permanently archived here so tokens are never wasted."}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {historyGallery.slice(0, 24).map((h) => (
              <div
                key={h.filename}
                className="rounded-2xl overflow-hidden border border-indigo-100 bg-white flex flex-col"
              >
                <div className="relative aspect-square bg-[#f4f5fb]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={h.imageUrl} alt={h.filename} className="w-full h-full object-cover" />
                  <span className="absolute top-1.5 left-1.5 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-white/95 text-[#171923] shadow-xs">
                    {h.colorSlug}
                  </span>
                </div>
                <div className="p-1.5 flex items-center justify-between gap-1 text-[10px]">
                  <a
                    href={h.imageUrl}
                    download={h.filename}
                    className="flex-1 text-center py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold hover:bg-emerald-100"
                  >
                    {isZh ? "下载" : "Save"}
                  </a>
                  <button
                    type="button"
                    onClick={async () => {
                      const matched = bs.palette.find(
                        (c) => c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === h.colorSlug
                      );
                      const targetCol = matched || activeCpcColor;
                      if (!targetCol) return;
                      const res = await fetch("/api/mockups/set-champion", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          garmentColor: targetCol.name,
                          garmentHex: targetCol.hex,
                          isDarkGarment: targetCol.isDark,
                          imageUrl: h.imageUrl,
                          sceneName: "历史图库恢复",
                        }),
                      });
                      const d = await res.json();
                      if (res.ok && d.state) {
                        onStateReplaced(
                          d.state,
                          isZh ? `已将历史图设为「${targetCol.name}」主力母版！` : `Restored as ${targetCol.name} master!`
                        );
                      }
                    }}
                    className="flex-1 text-center py-1 rounded-full bg-indigo-50 text-[#5b5ce6] font-semibold hover:bg-indigo-100 cursor-pointer"
                  >
                    {isZh ? "用这张" : "Use"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
