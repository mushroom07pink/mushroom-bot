"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CloudUpload,
  Compass,
  CreditCard,
  Download,
  Eye,
  Globe,
  History,
  Image as ImageIcon,
  Layers,
  Loader2,
  Megaphone,
  Package,
  Plus,
  Rocket,
  Search,
  Settings2,
  Shirt,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { DICT, type Lang } from "@/lib/i18n";
import { AutomationPanel } from "./AutomationPanel";
import { BrandSettingsPanel } from "./BrandSettingsPanel";
import { ImageGenProgressBar, useImageGenProgress } from "./ImageGenProgress";
import { BrandStrategyPanel } from "./BrandStrategyPanel";
import { MetaAdsPanel } from "./MetaAdsPanel";
import { MockupMasterPanel } from "./MockupMasterPanel";
import { MushroomLogo } from "./MushroomLogo";
import { PlacementEditorModal } from "./PlacementEditorModal";
import { PreLaunchChecklistPanel } from "./PreLaunchChecklistPanel";
import { SeoStudioPanel } from "./SeoStudioPanel";
import { SingleDesignGateStudio } from "./SingleDesignGateStudio";
import { StorefrontAssetsPanel } from "./StorefrontAssetsPanel";
import type {
  DesignAsset,
  PlanTier,
  ProductPlacement,
  ProductRecord,
  ProductStatus,
  WorkspaceState,
} from "@/lib/types";

type NavTab =
  | "strategy"
  | "mockup-masters"
  | "designs"
  | "storefront"
  | "seo"
  | "meta-ads"
  | "prelaunch"
  | "products"
  | "automation"
  | "settings"
  | "history";

export function MushroomStudio() {
  const [lang, setLang] = useState<Lang>("zh");
  const [showGuide, setShowGuide] = useState(true);
  const [state, setState] = useState<WorkspaceState | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>("strategy");

  // Designs state
  const [selectedDesignIds, setSelectedDesignIds] = useState<string[]>([]);
  const [cardActiveColor, setCardActiveColor] = useState<Record<string, string>>({});
  const [cardShowRawPng, setCardShowRawPng] = useState<Record<string, boolean>>({});
  const [isUploading, setIsUploading] = useState(false);
  const [isDraggingDesign, setIsDraggingDesign] = useState(false);
  const [inspectDesign, setInspectDesign] = useState<DesignAsset | null>(null);
  const [designModalTab, setDesignModalTab] = useState<"mockups" | "timeline">("mockups");

  // Products state
  const [productFilter, setProductFilter] = useState<"all" | ProductStatus>("all");
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [inspectProduct, setInspectProduct] = useState<ProductRecord | null>(null);
  const [placementProduct, setPlacementProduct] = useState<ProductRecord | null>(null);

  // Batch Mockups & Publishing
  const [isBatchCompositing, setIsBatchCompositing] = useState(false);
  const [contactSheetUrl, setContactSheetUrl] = useState<string>("");
  const [batchMockupCount, setBatchMockupCount] = useState<number>(0);
  const [isLaunching, setIsLaunching] = useState(false);

  const launchProg = useImageGenProgress(isLaunching, 30, lang === "zh", "sync");
  const uploadProg = useImageGenProgress(isUploading, 12, lang === "zh", "upload");
  const batchProg = useImageGenProgress(isBatchCompositing, 18, lang === "zh", "upload");

  // Live API optional tokens
  const [livePrintifyToken, setLivePrintifyToken] = useState("");
  const [liveShopifyToken, setLiveShopifyToken] = useState("");

  // New Brand modal
  const [newBrandOpen, setNewBrandOpen] = useState(false);
  const [newBrandName, setNewBrandName] = useState("");
  const [newBrandDomain, setNewBrandDomain] = useState("");
  const newBrandDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = newBrandDialogRef.current;
    if (!d) return;
    if (newBrandOpen && !d.open) d.showModal();
    if (!newBrandOpen && d.open) d.close();
  }, [newBrandOpen]);

  // Toast
  const [toast, setToast] = useState<string>("");
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }, []);

  const sheetDialogRef = useRef<HTMLDialogElement>(null);
  const designDialogRef = useRef<HTMLDialogElement>(null);
  const productDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("mb_lang") : null;
    if (saved === "zh" || saved === "en") setLang(saved);
  }, []);

  const toggleLang = (next: Lang) => {
    setLang(next);
    if (typeof window !== "undefined") localStorage.setItem("mb_lang", next);
  };

  const t = DICT[lang];

  const fetchWorkspace = useCallback(async () => {
    const res = await fetch("/api/workspace");
    const data = (await res.json()) as WorkspaceState;
    setState(data);
    setSelectedDesignIds((prev) => (prev.length ? prev : data.designs.map((d) => d.id)));
  }, []);

  useEffect(() => {
    fetchWorkspace();
  }, [fetchWorkspace]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const oauthStatus = params.get("shopify_oauth");
    if (!oauthStatus) return;

    if (oauthStatus === "success") {
      const shop = params.get("shop") || "Shopify";
      showToast(
        lang === "zh"
          ? `Shopify OAuth 授权成功！已连通「${shop}」，POD 上架与 SEO 博客推草稿已全部解锁`
          : `Shopify OAuth connected to ${shop}!`
      );
      fetchWorkspace();
    } else if (oauthStatus === "error") {
      const reason = params.get("reason") || "unknown";
      showToast(
        lang === "zh"
          ? `Shopify 授权未完成（${reason}），请检查店铺域名或 Client ID/Secret`
          : `Shopify OAuth failed (${reason})`
      );
      setActiveTab("settings");
    }
    window.history.replaceState({}, "", window.location.pathname);
  }, [fetchWorkspace, lang]);

  useEffect(() => {
    const d = designDialogRef.current;
    if (!d) return;
    if (inspectDesign && !d.open) d.showModal();
    if (!inspectDesign && d.open) d.close();
  }, [inspectDesign]);

  useEffect(() => {
    const d = productDialogRef.current;
    if (!d) return;
    if (inspectProduct && !d.open) d.showModal();
    if (!inspectProduct && d.open) d.close();
  }, [inspectProduct]);

  const handleSaveWorkspace = async (patch: Record<string, unknown>) => {
    const res = await fetch("/api/workspace", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      setState(await res.json());
      showToast(lang === "zh" ? "设置已保存" : "Settings saved");
    }
  };

  const handleUploadDesigns = async (fileList: FileList | null) => {
    if (!fileList?.length) return;
    setIsUploading(true);
    try {
      const fd = new FormData();
      Array.from(fileList).forEach((f) => fd.append("files", f));
      fd.append("removeWhiteBg", "false");
      fd.append("dualTrack", "false");
      fd.append("pillar", "NEW");
      const res = await fetch("/api/designs", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.state) {
        setState(data.state);
        setSelectedDesignIds(data.state.designs.map((d: DesignAsset) => d.id));
        showToast(
          lang === "zh"
            ? `已导入 ${data.created.length} 张设计并套用到实拍图`
            : `Imported ${data.created.length} design(s) onto mapped mockups`
        );
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteDesign = async (id: string) => {
    const res = await fetch(`/api/designs?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const data = await res.json();
    if (data.state) {
      setState(data.state);
      setSelectedDesignIds((prev) => prev.filter((x) => x !== id));
      showToast(lang === "zh" ? "已移除设计稿" : "Design removed");
    }
  };

  const handleUpdateProduct = async (patch: Record<string, unknown>, toastMsg: string) => {
    const res = await fetch("/api/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (data.state) {
      setState(data.state);
      if (inspectProduct) {
        const refreshed = (data.state.products as ProductRecord[]).find(
          (p) => p.id === inspectProduct.id
        );
        if (refreshed) setInspectProduct(refreshed);
      }
      showToast(toastMsg);
    }
  };

  const handleSavePlacement = async (productId: string, placement: ProductPlacement) => {
    await handleUpdateProduct(
      { productId, placement, status: "pending_updates" },
      lang === "zh" ? "已更新印花位置并重渲染套图" : "Placement updated & mockups re-rendered"
    );
  };

  const handleBatchContactSheet = async () => {
    setIsBatchCompositing(true);
    try {
      const res = await fetch("/api/mockups/composite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "batch", designIds: selectedDesignIds }),
      });
      const data = await res.json();
      if (data.contactSheetUrl) {
        setContactSheetUrl(data.contactSheetUrl);
        setBatchMockupCount(data.count || 0);
        sheetDialogRef.current?.showModal();
      }
    } finally {
      setIsBatchCompositing(false);
    }
  };

  const handleDownloadZip = async () => {
    setIsBatchCompositing(true);
    try {
      const res = await fetch("/api/mockups/composite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "zip", designIds: selectedDesignIds }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `mushroom-bot-mockups-${Date.now()}.zip`;
        a.click();
        URL.revokeObjectURL(url);
        showToast(lang === "zh" ? "已导出全部套图 ZIP 包" : "Exported Mockups ZIP");
      }
    } finally {
      setIsBatchCompositing(false);
    }
  };

  const handleBulkLaunch = async (overrideDesignIds?: string[]) => {
    const ids = overrideDesignIds ?? selectedDesignIds;
    if (!ids.length) {
      showToast(lang === "zh" ? "请先至少勾选 1 款设计" : "Select at least 1 design");
      return;
    }
    setIsLaunching(true);
    try {
      const res = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          designIds: ids,
          printifyToken: livePrintifyToken,
          shopifyToken: liveShopifyToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Sync failed");
        return;
      }
      if (data.job) {
        setState(data.state);
        setActiveTab("history");
        showToast(
          lang === "zh"
            ? `批量上架完成：${data.job.completedItems}/${data.job.totalItems} 款已同步`
            : `Synced ${data.job.completedItems}/${data.job.totalItems} products`
        );
      }
    } finally {
      setIsLaunching(false);
    }
  };

  if (!state) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="glass-card px-5 py-3 rounded-full flex items-center gap-2.5 text-sm text-[#5f6678]">
          <Loader2 className="w-4 h-4 animate-spin text-[#5b5ce6]" />
          <span>Loading Mushroom Bot...</span>
        </div>
      </div>
    );
  }

  const bs = state.brandSettings;
  const attentionCount = state.products.filter(
    (p) => p.status === "needs_attention" || p.status === "pending_updates"
  ).length;
  const filteredProducts = state.products.filter((p) =>
    productFilter === "all" ? true : p.status === productFilter
  );

  const navItems: { id: NavTab; step?: string; label: string; badge?: string; alert?: boolean; icon: React.ReactNode }[] = [
    { id: "strategy", step: "1", label: lang === "zh" ? "市场调研与定位" : "1. Niche & Strategy", icon: <Compass className="w-4 h-4" /> },
    {
      id: "mockup-masters",
      step: "2",
      label: lang === "zh" ? "Mock-up 图生成" : "2. Mock-up Studio",
      badge: `${state.mockupTemplates.length}/${bs.palette.length}`,
      icon: <Shirt className="w-4 h-4" />,
    },
    { id: "designs", step: "3", label: lang === "zh" ? "单图精做与上架" : "3. Design & Audit", badge: String(state.designs.length), icon: <Layers className="w-4 h-4" /> },
    { id: "storefront", step: "4", label: lang === "zh" ? "官网素材 (Hero)" : "4. Storefront Assets", icon: <ImageIcon className="w-4 h-4" /> },
    { id: "seo", step: "5", label: lang === "zh" ? "SEO 增长中心" : "5. SEO Studio", badge: "SEO", icon: <Search className="w-4 h-4" /> },
    { id: "meta-ads", step: "6", label: lang === "zh" ? "Meta 广告放量" : "6. Meta Ads", badge: "ADS", icon: <Megaphone className="w-4 h-4" /> },
    { id: "prelaunch", step: "7", label: lang === "zh" ? "上线前全检" : "7. Launch Audit", badge: "CHECK", icon: <ClipboardCheck className="w-4 h-4" /> },
  ];

  const toolItems: { id: NavTab; label: string; badge?: string; alert?: boolean; icon: React.ReactNode }[] = [
    {
      id: "products",
      label: t.nav.products,
      badge: attentionCount ? String(attentionCount) : String(state.products.length),
      alert: attentionCount > 0,
      icon: <Package className="w-3.5 h-3.5" />,
    },
    { id: "automation", label: t.nav.automation, icon: <Wand2 className="w-3.5 h-3.5" /> },
    { id: "settings", label: lang === "zh" ? "店铺与授权设置" : "Store & OAuth", icon: <Settings2 className="w-3.5 h-3.5" /> },
    { id: "history", label: t.nav.history, icon: <History className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row p-3 lg:p-4 gap-4">
      {/* Floating Apple Frosted Glass Sidebar */}
      <aside className="lg:w-64 shrink-0 glass-panel rounded-[26px] p-4 flex flex-col justify-between lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)]">
        <div>
          {/* Brand Logo */}
          <div className="flex items-center gap-3 px-1.5 mb-5">
            <MushroomLogo className="w-10 h-10 shrink-0 shadow-sm" />
            <div>
              <div className="font-bold text-[16px] tracking-tight text-[#171923] leading-none">
                Mushroom Bot
              </div>
              <div className="text-[11px] text-[#5f6678] mt-1">{t.brandSub}</div>
            </div>
          </div>

          {/* Multi-Brand Selector + New Brand Button */}
          <div className="mb-4 flex items-center gap-1.5">
            <select
              aria-label="Brand switcher"
              value={state.activeBrandId}
              onChange={(e) => handleSaveWorkspace({ activeBrandId: e.target.value })}
              className="flex-1 min-w-0 px-3 py-2 rounded-2xl bg-white/85 border border-indigo-100/80 text-xs font-semibold text-[#171923] shadow-xs cursor-pointer"
            >
              {state.brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setNewBrandOpen(true)}
              title={lang === "zh" ? "新建品牌" : "Create New Brand"}
              className="shrink-0 p-2 rounded-2xl bg-white/85 border border-indigo-100/80 text-[#5b5ce6] hover:bg-indigo-50 hover:border-indigo-300 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Nav Pills: 7-Step Customer Journey */}
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#7b849b] px-2 mb-1.5">
            {lang === "zh" ? "从 0 建品牌 · 7 步流程" : "7-Step Brand Launch"}
          </div>
          <nav className="space-y-1" aria-label="Main Navigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-2xl text-[13px] transition-all cursor-pointer ${
                    active
                      ? "bg-gradient-to-r from-[#5b5ce6] to-[#7c5dfa] text-white font-semibold shadow-[0_6px_18px_-4px_rgba(91,92,230,0.45)]"
                      : "text-[#4a5162] hover:bg-white/75 hover:text-[#171923]"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {item.step && (
                      <span
                        className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 ${
                          active ? "bg-white/25 text-white" : "bg-indigo-50 text-[#5b5ce6]"
                        }`}
                      >
                        {item.step}
                      </span>
                    )}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full shrink-0 ${
                        item.alert
                          ? active
                            ? "bg-white/25 text-white"
                            : "bg-rose-100 text-rose-600 font-semibold"
                          : active
                          ? "bg-white/20 text-white"
                          : "bg-indigo-50 text-indigo-700"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Compact Utilities */}
          <div className="mt-3 pt-3 border-t border-indigo-100/70">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#7b849b] px-2 mb-1">
              {lang === "zh" ? "店铺与系统工具" : "Store Tools"}
            </div>
            <div className="space-y-0.5">
              {toolItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs transition-all cursor-pointer ${
                      active
                        ? "bg-indigo-50 text-[#5b5ce6] font-semibold"
                        : "text-[#5f6678] hover:bg-white/75 hover:text-[#171923]"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {item.icon}
                      {item.label}
                    </span>
                    {item.badge && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-white text-[#5b5ce6] border border-indigo-100">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Glass Quota Bento */}
        <div className="mt-6 space-y-3">
          <div className="p-3.5 rounded-2xl bg-white/75 border border-white shadow-xs space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#5f6678]">{t.quotaTitle}</span>
              <span className="font-mono font-semibold text-[#5b5ce6]">
                {state.monthlyUsed}/{state.monthlyQuota}
              </span>
            </div>
            <progress value={state.monthlyUsed} max={state.monthlyQuota} className="w-full h-1.5 rounded-full" />
            <div className="flex items-center justify-between text-[11px] text-[#5f6678]">
              <span className="truncate">{bs.garmentName}</span>
              <button
                type="button"
                onClick={() => setActiveTab("history")}
                className="text-[#5b5ce6] font-medium hover:underline cursor-pointer shrink-0"
              >
                {t.quotaUpgrade}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between px-2 text-[11px] text-[#5f6678]">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" />
              Printify · Shopify
            </span>
            <span className="font-mono uppercase text-[10px] px-2 py-0.5 rounded-full bg-white/80 border border-indigo-100">
              {state.connections.printify.mode}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 flex flex-col gap-4">
        {/* Top Frosted Glass Header Bar with 中文 / EN Toggle */}
        <header className="bg-white/95 backdrop-blur-md border border-white/90 shadow-sm rounded-[22px] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-4 z-20">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[#171923]">
              {activeTab === "strategy" && (lang === "zh" ? "Step 1 · 细分市场调研与品牌策略" : "Step 1 · Market Research & Brand Strategy")}
              {activeTab === "mockup-masters" && (lang === "zh" ? "Step 2 · Mock-up 图生成（纯空白母版）" : "Step 2 · Blank Mock-up Generator")}
              {activeTab === "designs" && (lang === "zh" ? "Step 3 · 单图精做、评分审核与上架" : "Step 3 · Single Design Studio & Rubric Gate")}
              {activeTab === "storefront" && (lang === "zh" ? "Step 4 · 官网视觉素材工坊 (Hero 图)" : "Step 4 · Storefront Visual Assets")}
              {activeTab === "seo" && (lang === "zh" ? "Step 5 · SEO 自然流量增长中心" : "Step 5 · SEO Growth Studio")}
              {activeTab === "meta-ads" && (lang === "zh" ? "Step 6 · Meta 广告批量投流" : "Step 6 · Meta Ads Bulk Uploader")}
              {activeTab === "prelaunch" && (lang === "zh" ? "Step 7 · 店铺上线前全项体检" : "Step 7 · Pre-Launch Readiness Audit")}
              {activeTab === "products" && t.header.productsTitle}
              {activeTab === "automation" && (lang === "zh" ? "品牌自动化工厂" : "Brand Automation Studio")}
              {activeTab === "settings" && t.header.settingsTitle}
              {activeTab === "history" && t.header.historyTitle}
            </h1>
            <p className="text-xs text-[#5f6678]">
              {bs.garmentName} · {bs.providerName} · {state.mockupTemplates.length}/{bs.palette.length}{" "}
              {t.settings.mapped}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Bilingual Segmented Control */}
            <div
              role="group"
              aria-label="Language switch"
              className="inline-flex items-center p-1 rounded-full bg-white/85 border border-indigo-100 text-xs shadow-xs"
            >
              <Globe className="w-3.5 h-3.5 text-[#5b5ce6] ml-1.5 mr-1" />
              <button
                type="button"
                onClick={() => toggleLang("zh")}
                className={`px-2.5 py-1 rounded-full font-medium transition-all cursor-pointer ${
                  lang === "zh" ? "bg-[#5b5ce6] text-white shadow-xs" : "text-[#5f6678] hover:text-[#171923]"
                }`}
              >
                中文
              </button>
              <button
                type="button"
                onClick={() => toggleLang("en")}
                className={`px-2.5 py-1 rounded-full font-medium transition-all cursor-pointer ${
                  lang === "en" ? "bg-[#5b5ce6] text-white shadow-xs" : "text-[#5f6678] hover:text-[#171923]"
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={handleBatchContactSheet}
              disabled={isBatchCompositing || !selectedDesignIds.length}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-white/85 border border-indigo-100 hover:bg-white text-[#171923] disabled:opacity-50 cursor-pointer"
            >
              {isBatchCompositing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5 text-[#5b5ce6]" />}
              {t.header.contactSheet}
            </button>

            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={isBatchCompositing || !selectedDesignIds.length}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-white/85 border border-indigo-100 hover:bg-white text-[#171923] disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#5b5ce6]" />
              {t.header.exportZip}
            </button>

            <button
              type="button"
              onClick={() => handleBulkLaunch()}
              disabled={isLaunching || !selectedDesignIds.length}
              className="btn-gradient inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {isLaunching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Rocket className="w-3.5 h-3.5" />}
              {isLaunching
                ? `${lang === "zh" ? "同步上架中" : "Syncing"} ${launchProg.pct}%`
                : `${t.header.syncNow} (${selectedDesignIds.length})`}
            </button>
          </div>
        </header>

        {(isLaunching || isBatchCompositing) && (
          <div className="glass-card rounded-[20px] px-5 py-3 border border-indigo-200">
            <ImageGenProgressBar
              pct={isLaunching ? launchProg.pct : batchProg.pct}
              stage={
                isLaunching
                  ? lang === "zh"
                    ? `一键同步上架 (${selectedDesignIds.length} 款) · ${launchProg.stage}`
                    : `Syncing ${selectedDesignIds.length} products · ${launchProg.stage}`
                  : lang === "zh"
                  ? `批量合成导出中 · ${batchProg.stage}`
                  : `Batch exporting · ${batchProg.stage}`
              }
              elapsedSec={isLaunching ? launchProg.elapsedSec : batchProg.elapsedSec}
            />
          </div>
        )}

        <div className="space-y-5 pb-16">
          {/* ==================== TAB 1: DESIGNS ==================== */}
          {activeTab === "designs" && (
            <>
              <SingleDesignGateStudio
                lang={lang}
                state={state}
                onStateReplaced={(next, msg) => {
                  setState(next);
                  setSelectedDesignIds(next.designs.map((d) => d.id));
                  showToast(msg);
                }}
                onToast={showToast}
              />
              {/* 3-Step Friendly Chinese/English Bento Quick Start Guide */}
              {showGuide ? (
                <section className="glass-card rounded-[24px] p-5 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5b5ce6] bg-indigo-50 px-3 py-1 rounded-full">
                      <Sparkles className="w-3.5 h-3.5" />
                      {t.guide.badge}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowGuide(false)}
                      className="text-xs text-[#5f6678] hover:text-[#171923] cursor-pointer"
                    >
                      {t.guide.hide}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab("settings")}
                      className="text-left p-4 rounded-2xl bg-white/80 hover:bg-white border border-indigo-100/80 transition-all cursor-pointer"
                    >
                      <div className="text-xs font-bold text-[#171923]">{t.guide.s1Title}</div>
                      <p className="text-[11px] text-[#5f6678] mt-1 leading-relaxed">{t.guide.s1Desc}</p>
                    </button>
                    <div className="p-4 rounded-2xl bg-white/80 border border-indigo-100/80">
                      <div className="text-xs font-bold text-[#171923]">{t.guide.s2Title}</div>
                      <p className="text-[11px] text-[#5f6678] mt-1 leading-relaxed">{t.guide.s2Desc}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white/80 border border-indigo-100/80">
                      <div className="text-xs font-bold text-[#171923]">{t.guide.s3Title}</div>
                      <p className="text-[11px] text-[#5f6678] mt-1 leading-relaxed">{t.guide.s3Desc}</p>
                    </div>
                  </div>
                </section>
              ) : (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowGuide(true)}
                    className="text-xs text-[#5b5ce6] hover:underline cursor-pointer"
                  >
                    {t.guide.show}
                  </button>
                </div>
              )}

              {/* Frosted Glass Dropzone with Real Drag-and-Drop */}
              <div className="glass-card rounded-[24px] p-4">
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (!isDraggingDesign) setIsDraggingDesign(true);
                  }}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDraggingDesign(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDraggingDesign(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDraggingDesign(false);
                    if (e.dataTransfer.files?.length) {
                      handleUploadDesigns(e.dataTransfer.files);
                    }
                  }}
                  className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-2 border-dashed transition-all cursor-pointer ${
                    isDraggingDesign
                      ? "border-[#5b5ce6] bg-indigo-50/90 scale-[1.005] shadow-[0_0_0_4px_rgba(91,92,230,0.14)]"
                      : "border-indigo-200 hover:border-[#5b5ce6] bg-white/60 hover:bg-white/90"
                  }`}
                >
                  <div className="w-11 h-11 rounded-2xl bg-indigo-50 flex items-center justify-center shrink-0">
                    {isUploading ? (
                      <Loader2 className="w-5 h-5 animate-spin text-[#5b5ce6]" />
                    ) : (
                      <CloudUpload className="w-5 h-5 text-[#5b5ce6]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-[#171923]">
                      {isUploading
                        ? `${t.designs.dropUploading} · ${uploadProg.pct}%`
                        : t.designs.dropTitle}
                    </div>
                    <div className="text-xs text-[#5f6678] mt-0.5">
                      {t.designs.dropHintPrefix} {state.mockupTemplates.length} {t.designs.dropHintMid}（
                      {state.mockupTemplates.map((m) => m.garmentColor).join(" / ")}）{t.designs.dropHintSuffix}
                    </div>
                    {isUploading && (
                      <div className="mt-2">
                        <ImageGenProgressBar
                          pct={uploadProg.pct}
                          stage={uploadProg.stage}
                          elapsedSec={uploadProg.elapsedSec}
                        />
                      </div>
                    )}
                  </div>
                  <input
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/svg+xml"
                    className="hidden"
                    onChange={(e) => handleUploadDesigns(e.target.files)}
                  />
                </label>
              </div>

              {/* Bento Real Mockup Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {state.designs.map((d) => {
                  const selected = selectedDesignIds.includes(d.id);
                  const linkedProduct = state.products.find((p) => p.designId === d.id);
                  const availableColors = Object.keys(d.renderedMockups || {});
                  const currentColor =
                    cardActiveColor[d.id] ?? linkedProduct?.leadColor ?? availableColors[0] ?? "Ivory";
                  const showRaw = Boolean(cardShowRawPng[d.id]);
                  const mockupUrl = d.renderedMockups?.[currentColor] ?? d.lightPngUrl;

                  return (
                    <article
                      key={d.id}
                      className={`group glass-card rounded-[24px] overflow-hidden flex flex-col transition-all ${
                        selected ? "ring-2 ring-[#5b5ce6]/60" : ""
                      }`}
                    >
                      <div className="relative aspect-square bg-[#eef0f9] overflow-hidden">
                        <img
                          src={showRaw ? d.lightPngUrl : mockupUrl}
                          alt={`${d.title} on ${currentColor}`}
                          onClick={() => {
                            setDesignModalTab("mockups");
                            setInspectDesign(d);
                          }}
                          className={`w-full h-full cursor-pointer transition-transform duration-300 group-hover:scale-[1.03] ${
                            showRaw ? "object-contain p-8 bg-white/90" : "object-cover"
                          }`}
                        />

                        {/* Solid high-contrast pill badges */}
                        <label className="absolute top-3 left-3 bg-white/95 px-2.5 py-1 rounded-full border border-indigo-100 flex items-center gap-1.5 text-[11px] font-mono text-[#171923] shadow-sm cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() =>
                              setSelectedDesignIds((prev) =>
                                prev.includes(d.id) ? prev.filter((x) => x !== d.id) : [...prev, d.id]
                              )
                            }
                          />
                          <span>{currentColor}</span>
                        </label>

                        <button
                          type="button"
                          onClick={() =>
                            setCardShowRawPng((prev) => ({ ...prev, [d.id]: !prev[d.id] }))
                          }
                          className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/95 border border-indigo-100 text-[11px] font-medium text-[#171923] hover:bg-white shadow-sm cursor-pointer"
                        >
                          {showRaw ? t.designs.viewMockup : t.designs.viewRaw}
                        </button>
                      </div>

                      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {bs.palette
                                .filter((c) => availableColors.includes(c.name))
                                .map((c) => {
                                  const isCurrent = c.name === currentColor && !showRaw;
                                  return (
                                    <button
                                      key={c.name}
                                      type="button"
                                      title={c.name}
                                      onClick={() => {
                                        setCardShowRawPng((prev) => ({ ...prev, [d.id]: false }));
                                        setCardActiveColor((prev) => ({ ...prev, [d.id]: c.name }));
                                      }}
                                      className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                                        isCurrent
                                          ? "ring-2 ring-[#5b5ce6] ring-offset-2 scale-110 border-black/20"
                                          : "border-black/20 hover:scale-105"
                                      }`}
                                      style={{ backgroundColor: c.hex }}
                                    />
                                  );
                                })}
                            </div>
                            <span className="text-[11px] font-mono text-[#5f6678]">
                              {availableColors.length} {t.designs.colorsCount}
                            </span>
                          </div>

                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="text-sm font-semibold text-[#171923] truncate">{d.title}</h3>
                              <span
                                className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 ${
                                  d.status === "live"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                                    : "bg-indigo-50 text-indigo-700 border border-indigo-100"
                                }`}
                              >
                                {d.status}
                              </span>
                            </div>
                            <div className="text-[11px] font-mono text-[#7b849b] truncate mt-0.5">
                              {d.originalFileName}
                            </div>
                          </div>
                        </div>

                        <div className="pt-2.5 border-t border-indigo-100/60 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setDesignModalTab("mockups");
                                setInspectDesign(d);
                              }}
                              className="font-semibold text-[#5b5ce6] hover:underline cursor-pointer"
                            >
                              {t.designs.allMockups}
                            </button>
                            {linkedProduct && (
                              <button
                                type="button"
                                onClick={() => setPlacementProduct(linkedProduct)}
                                className="inline-flex items-center gap-1 text-[#5f6678] hover:text-[#171923] cursor-pointer"
                              >
                                <SlidersHorizontal className="w-3 h-3" /> {t.designs.adjustPos}
                              </button>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteDesign(d.id)}
                            aria-label={`Delete ${d.title}`}
                            className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}

          {/* ==================== TAB 2: PRODUCTS ==================== */}
          {activeTab === "products" && (
            <div className="space-y-4">
              {attentionCount > 0 && (
                <div className="glass-card rounded-2xl px-5 py-3.5 border border-rose-200/80 bg-rose-50/70 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs text-rose-800">
                    <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>
                      <strong>{attentionCount}</strong> {t.products.attentionPrefix}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProductFilter("needs_attention")}
                    className="px-3.5 py-1.5 rounded-full bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    {t.products.viewAttention}
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {(
                    [
                      { id: "all", label: `${t.products.filterAll} (${state.products.length})` },
                      { id: "live", label: `${t.products.filterLive} (${state.products.filter((p) => p.status === "live").length})` },
                      { id: "draft", label: `${t.products.filterDraft} (${state.products.filter((p) => p.status === "draft").length})` },
                      {
                        id: "pending_updates",
                        label: `${t.products.filterPending} (${state.products.filter((p) => p.status === "pending_updates").length})`,
                      },
                      {
                        id: "needs_attention",
                        label: `${t.products.filterAttention} (${state.products.filter((p) => p.status === "needs_attention").length})`,
                      },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setProductFilter(f.id)}
                      className={`px-3.5 py-1.5 rounded-full font-medium transition-all cursor-pointer ${
                        productFilter === f.id
                          ? "bg-[#5b5ce6] text-white shadow-sm"
                          : "bg-white/80 border border-indigo-100 text-[#4a5162] hover:bg-white"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {selectedProductIds.length > 0 && (
                  <div className="flex items-center gap-2 text-xs bg-[#171923] text-white px-3.5 py-1.5 rounded-full shadow-md">
                    <span className="font-mono">{selectedProductIds.length}</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateProduct(
                          { bulkProductIds: selectedProductIds, status: "draft" },
                          lang === "zh" ? "已批量转为草稿" : "Set selected as draft"
                        )
                      }
                      className="px-2.5 py-0.5 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
                    >
                      {t.products.setDraft}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateProduct(
                          { bulkProductIds: selectedProductIds, status: "live" },
                          lang === "zh" ? "已批量上架" : "Published selected"
                        )
                      }
                      className="px-2.5 py-0.5 rounded-full bg-[#5b5ce6] font-semibold cursor-pointer"
                    >
                      {t.products.publishLive}
                    </button>
                  </div>
                )}
              </div>

              <div tabIndex={0} role="region" aria-label="Products table" className="mb-table-wrapper">
                <table className="mb-table">
                  <thead>
                    <tr>
                      <th className="w-10">✓</th>
                      <th>{t.products.colProduct}</th>
                      <th>{t.products.colStatus}</th>
                      <th>{t.products.colLead}</th>
                      <th>{t.products.colPrice}</th>
                      <th>{t.products.colActions}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((p) => {
                      const leadImg = p.renderedMockups?.[p.leadColor] || Object.values(p.renderedMockups || {})[0];
                      const checked = selectedProductIds.includes(p.id);
                      return (
                        <tr key={p.id}>
                          <td data-label="✓">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSelectedProductIds((prev) =>
                                  prev.includes(p.id) ? prev.filter((x) => x !== p.id) : [...prev, p.id]
                                )
                              }
                            />
                          </td>
                          <th>
                            <div className="flex items-center gap-3">
                              {leadImg && (
                                <img
                                  src={leadImg}
                                  alt={p.fullTitle}
                                  className="w-12 h-12 rounded-xl object-cover border border-indigo-100 shrink-0"
                                />
                              )}
                              <div>
                                <div className="font-semibold text-[#171923]">{p.fullTitle}</div>
                                <div className="text-[11px] font-mono text-[#7b849b]">/{p.shopifyHandle}</div>
                              </div>
                            </div>
                          </th>
                          <td data-label={t.products.colStatus}>
                            <span
                              className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full ${
                                p.status === "live"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : p.status === "needs_attention"
                                  ? "bg-rose-50 text-rose-600"
                                  : p.status === "pending_updates"
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-indigo-50 text-indigo-700"
                              }`}
                            >
                              {p.status}
                            </span>
                          </td>
                          <td data-label={t.products.colLead}>
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                              {p.leadColor}
                            </span>
                          </td>
                          <td data-label={t.products.colPrice} className="text-xs font-mono text-[#5f6678]">
                            ${(p.fromPriceCents / 100).toFixed(2)} · {p.activeColors.length} colors
                          </td>
                          <td data-label={t.products.colActions}>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setInspectProduct(p)}
                                className="px-3 py-1 rounded-full border border-indigo-100 bg-white text-xs font-medium hover:bg-indigo-50 cursor-pointer"
                              >
                                {t.products.manage}
                              </button>
                              <button
                                type="button"
                                onClick={() => setPlacementProduct(p)}
                                className="px-3 py-1 rounded-full bg-indigo-50 text-[#5b5ce6] text-xs font-semibold hover:bg-indigo-100 cursor-pointer"
                              >
                                {t.products.editPlacement}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== STEP 1: STRATEGY & RESEARCH ==================== */}
          {activeTab === "strategy" && (
            <BrandStrategyPanel
              lang={lang}
              state={state}
              onToast={showToast}
              onNextStep={() => setActiveTab("mockup-masters")}
            />
          )}

          {/* ==================== STEP 2: BLANK MOCKUP MASTERS ==================== */}
          {activeTab === "mockup-masters" && (
            <MockupMasterPanel
              lang={lang}
              state={state}
              onStateReplaced={(next, msg) => {
                setState(next);
                showToast(msg);
              }}
              onSaveWorkspace={handleSaveWorkspace}
              onToast={showToast}
              onNextStep={() => setActiveTab("designs")}
            />
          )}

          {/* ==================== STEP 4: STOREFRONT HERO ASSETS ==================== */}
          {activeTab === "storefront" && (
            <StorefrontAssetsPanel
              lang={lang}
              state={state}
              onToast={showToast}
              onNextStep={() => setActiveTab("seo")}
            />
          )}

          {/* ==================== STEP 7: PRE-LAUNCH AUDIT ==================== */}
          {activeTab === "prelaunch" && (
            <PreLaunchChecklistPanel
              lang={lang}
              onJumpTab={(tab) => setActiveTab(tab as NavTab)}
              onToast={showToast}
            />
          )}

          {/* ==================== TAB 3: BRAND AUTOMATION STUDIO ==================== */}
          {activeTab === "automation" && (
            <AutomationPanel
              lang={lang}
              state={state}
              onStateReplaced={(next, msg) => {
                setState(next);
                setSelectedDesignIds(next.designs.map((d) => d.id));
                showToast(msg);
              }}
              onGoToDesigns={() => setActiveTab("designs")}
            />
          )}

          {/* ==================== TAB 4: SEO GROWTH STUDIO ==================== */}
          {activeTab === "seo" && (
            <SeoStudioPanel lang={lang} onToast={showToast} />
          )}

          {/* ==================== TAB 4B: META ADS BULK UPLOADER ==================== */}
          {activeTab === "meta-ads" && (
            <MetaAdsPanel lang={lang} onToast={showToast} />
          )}

          {/* ==================== TAB 5: BRAND & PRINTIFY ==================== */}
          {activeTab === "settings" && (
            <BrandSettingsPanel
              lang={lang}
              state={state}
              livePrintifyToken={livePrintifyToken}
              liveShopifyToken={liveShopifyToken}
              setLivePrintifyToken={setLivePrintifyToken}
              setLiveShopifyToken={setLiveShopifyToken}
              onSaveWorkspace={handleSaveWorkspace}
              onStateReplaced={(next, msg) => {
                setState(next);
                showToast(msg);
              }}
            />
          )}

          {/* ==================== TAB 4: HISTORY & SAAS ==================== */}
          {activeTab === "history" && (
            <div className="space-y-6">
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#5b5ce6]" />
                    {t.history.plansTitle}
                  </h2>
                  <span className="text-xs font-mono text-[#5f6678]">
                    {t.history.usedPrefix} {state.monthlyUsed} / {state.monthlyQuota} SKUs
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {(
                    [
                      {
                        id: "sprout" as PlanTier,
                        name: lang === "zh" ? "Sprout 体验版" : "Sprout Starter",
                        price: "$0",
                        quota: "30 SKUs / 月",
                        desc: lang === "zh" ? "适合新卖家冷启动测试" : "Test Printify → Shopify sync",
                      },
                      {
                        id: "pro" as PlanTier,
                        name: lang === "zh" ? "Mycelium 专业版" : "Mycelium Pro",
                        price: "$49",
                        quota: "500 SKUs / 月",
                        desc: lang === "zh" ? "主力品牌多店铺高频上新" : "Multi-brand growth automation",
                        highlight: true,
                      },
                      {
                        id: "scale" as PlanTier,
                        name: lang === "zh" ? "Forest 团队版" : "Forest Scale",
                        price: "$129",
                        quota: "5,000 SKUs / 月",
                        desc: lang === "zh" ? "矩阵团队与无限品牌协作" : "Unlimited brands & team RLS",
                      },
                    ]
                  ).map((tier) => {
                    const isCurrent = state.plan === tier.id;
                    return (
                      <div
                        key={tier.id}
                        className={`rounded-[24px] p-6 flex flex-col justify-between transition-all ${
                          tier.highlight
                            ? "bg-gradient-to-br from-[#4f46e5] via-[#6d5df6] to-[#9333ea] text-white shadow-[0_16px_40px_-10px_rgba(91,92,230,0.5)]"
                            : "glass-card text-[#171923]"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span>{tier.name}</span>
                            {tier.highlight && (
                              <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px]">
                                Popular
                              </span>
                            )}
                          </div>
                          <div className="mt-3 flex items-baseline gap-1">
                            <span className="text-3xl font-bold tracking-tight">{tier.price}</span>
                            <span className="text-xs opacity-75">/ mo</span>
                          </div>
                          <p className="text-xs opacity-80 mt-1.5">{tier.desc}</p>
                          <div className="mt-4 py-1.5 px-3 rounded-xl font-mono text-xs bg-black/10 inline-block">
                            {tier.quota}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isCurrent}
                          onClick={() => handleSaveWorkspace({ plan: tier.id })}
                          className={`mt-5 w-full py-2.5 rounded-full text-xs font-semibold cursor-pointer ${
                            isCurrent
                              ? "opacity-60 bg-black/15 cursor-default"
                              : tier.highlight
                              ? "bg-white text-[#5b5ce6] hover:bg-indigo-50"
                              : "btn-gradient"
                          }`}
                        >
                          {isCurrent ? t.history.currentPlan : `${t.history.switchTo} ${tier.name}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-3">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#5b5ce6]" />
                  {t.history.jobsTitle} ({state.jobs.length})
                </h2>
                <div className="space-y-3">
                  {state.jobs.map((job) => (
                    <div key={job.id} className="glass-card rounded-[20px] p-4 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-[#171923]">
                          {job.id} · <span className="font-sans font-normal text-[#5f6678]">{job.templateName}</span>
                        </span>
                        <span className="font-mono px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                          {job.completedItems}/{job.totalItems} {job.status}
                        </span>
                      </div>
                      <div className="rounded-2xl bg-[#181b28] text-indigo-100 p-3.5 font-mono text-[11px] space-y-1">
                        {job.logs.map((l, i) => (
                          <div key={i}>
                            <span className="text-indigo-400 mr-2">[{l.ts}]</span>
                            <span>{l.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      </main>

      {/* Dialog 1: Design All Mockups & Timeline */}
      <dialog
        ref={designDialogRef}
        aria-labelledby="design-detail-title"
        onClose={() => setInspectDesign(null)}
        {...({ closedby: "any" } as Record<string, string>)}
        className="w-[min(860px,94vw)]"
      >
        {inspectDesign && (
          <div className="flex flex-col max-h-[86vh]">
            <div className="px-6 py-4 border-b border-indigo-100/70 flex items-center justify-between bg-white/85">
              <div>
                <h1 id="design-detail-title" className="text-base font-semibold">
                  {inspectDesign.title}
                </h1>
                <div className="text-xs font-mono text-[#5f6678]">{inspectDesign.originalFileName}</div>
              </div>
              <form method="dialog">
                <button type="submit" aria-label="Close" className="p-2 rounded-full hover:bg-indigo-50 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </form>
            </div>

            <div className="px-6 pt-2.5 border-b border-indigo-100/70 flex gap-5 text-xs bg-[#f7f8fe]">
              <button
                type="button"
                onClick={() => setDesignModalTab("mockups")}
                className={`pb-2.5 font-semibold border-b-2 cursor-pointer ${
                  designModalTab === "mockups" ? "border-[#5b5ce6] text-[#5b5ce6]" : "border-transparent text-[#5f6678]"
                }`}
              >
                {t.designs.tabMockups} ({Object.keys(inspectDesign.renderedMockups || {}).length})
              </button>
              <button
                type="button"
                onClick={() => setDesignModalTab("timeline")}
                className={`pb-2.5 font-semibold border-b-2 cursor-pointer ${
                  designModalTab === "timeline" ? "border-[#5b5ce6] text-[#5b5ce6]" : "border-transparent text-[#5f6678]"
                }`}
              >
                {t.designs.tabTimeline} ({inspectDesign.timeline.length})
              </button>
            </div>

            <div className="p-6 bg-[#f6f7fd] overflow-auto">
              {designModalTab === "mockups" ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {Object.entries(inspectDesign.renderedMockups || {}).map(([color, url]) => (
                    <div key={color} className="rounded-2xl bg-white border border-indigo-100 overflow-hidden shadow-xs">
                      <img src={url} alt={`${inspectDesign.title} ${color}`} className="w-full aspect-square object-cover" />
                      <div className="px-3.5 py-2.5 text-xs font-medium flex items-center justify-between">
                        <span>{color}</span>
                        <a
                          href={url}
                          download={`${inspectDesign.skuCode}_${color}.jpg`}
                          className="text-[#5b5ce6] font-semibold hover:underline"
                        >
                          {t.designs.download}
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <ol className="space-y-2.5 text-xs">
                  {inspectDesign.timeline.map((ti, i) => (
                    <li key={i} className="p-3.5 rounded-2xl bg-white border border-indigo-100 flex items-start gap-3">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold">{ti.step}</div>
                        <div className="text-[#5f6678] mt-0.5">{ti.detail}</div>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
      </dialog>

      {/* Dialog 2: Product Detail */}
      <dialog
        ref={productDialogRef}
        aria-labelledby="product-detail-title"
        onClose={() => setInspectProduct(null)}
        {...({ closedby: "any" } as Record<string, string>)}
        className="w-[min(820px,94vw)]"
      >
        {inspectProduct && (
          <div className="flex flex-col max-h-[86vh]">
            <div className="px-6 py-4 border-b border-indigo-100/70 flex items-center justify-between bg-white/85">
              <div>
                <h1 id="product-detail-title" className="text-base font-semibold">
                  {inspectProduct.fullTitle}
                </h1>
                <div className="text-xs font-mono text-[#5f6678]">
                  {state.connections.shopify.shopDomain}/products/{inspectProduct.shopifyHandle}
                </div>
              </div>
              <form method="dialog">
                <button type="submit" aria-label="Close" className="p-2 rounded-full hover:bg-indigo-50 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </form>
            </div>

            <div className="p-6 bg-[#f6f7fd] space-y-5 text-xs overflow-auto">
              {inspectProduct.conflictNote && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
                  <div className="font-semibold text-rose-800 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-rose-500" /> {t.products.conflictTitle}
                  </div>
                  <p className="text-rose-700">{inspectProduct.conflictNote}</p>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateProduct(
                        { productId: inspectProduct.id, resolveConflict: true },
                        lang === "zh" ? "已保持店铺现状并解除锁定" : "Kept store as is"
                      )
                    }
                    className="px-3.5 py-1.5 rounded-full bg-rose-500 text-white font-semibold cursor-pointer"
                  >
                    {t.products.keepStore}
                  </button>
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{t.products.leadHint}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const target = inspectProduct;
                      setInspectProduct(null);
                      setPlacementProduct(target);
                    }}
                    className="btn-gradient px-3.5 py-1.5 rounded-full font-semibold cursor-pointer"
                  >
                    {t.products.editPlacement}
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {Object.entries(inspectProduct.renderedMockups || {}).map(([color, url]) => {
                    const isLead = inspectProduct.leadColor === color;
                    return (
                      <div
                        key={color}
                        className={`rounded-2xl bg-white border overflow-hidden ${
                          isLead ? "border-[#5b5ce6] ring-2 ring-indigo-200" : "border-indigo-100"
                        }`}
                      >
                        <img src={url} alt={color} className="w-full aspect-square object-cover" />
                        <div className="px-3 py-2 flex items-center justify-between">
                          <span className="font-medium">{color}</span>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateProduct(
                                { productId: inspectProduct.id, leadColor: color },
                                lang === "zh" ? `已将「${color}」设为主图首色` : `Set ${color} as lead`
                              )
                            }
                            className="cursor-pointer"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                isLead ? "fill-amber-400 text-amber-400" : "text-slate-300 hover:text-amber-400"
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </dialog>

      {/* Dialog 3: Placement Editor */}
      <PlacementEditorModal
        product={placementProduct}
        mockups={state.mockupTemplates}
        onClose={() => setPlacementProduct(null)}
        onSave={handleSavePlacement}
      />

      {/* Dialog 4: Contact Sheet */}
      <dialog
        ref={sheetDialogRef}
        aria-labelledby="contact-sheet-title"
        {...({ closedby: "any" } as Record<string, string>)}
      >
        <div className="px-5 py-4 border-b border-indigo-100/70 flex items-center justify-between bg-white/90 sticky top-0 z-10">
          <h1 id="contact-sheet-title" className="text-base font-semibold">
            {t.header.contactSheet} ({batchMockupCount})
          </h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadZip}
              className="btn-gradient px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
            >
              {t.header.exportZip}
            </button>
            <form method="dialog">
              <button type="submit" aria-label="Close" className="p-1.5 rounded-full hover:bg-indigo-50 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
        <div className="p-5 bg-[#f6f7fd] overflow-auto">
          {contactSheetUrl && <img src={contactSheetUrl} alt="Contact Sheet" className="w-full rounded-2xl border border-indigo-100" />}
        </div>
      </dialog>

      {/* Dialog 5: Create New Brand */}
      <dialog
        ref={newBrandDialogRef}
        aria-labelledby="new-brand-title"
        onClose={() => setNewBrandOpen(false)}
        {...({ closedby: "any" } as Record<string, string>)}
        className="w-[min(460px,92vw)]"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newBrandName.trim()) return;
            await handleSaveWorkspace({
              newBrand: { name: newBrandName.trim(), storeDomain: newBrandDomain.trim() },
            });
            setNewBrandName("");
            setNewBrandDomain("");
            setNewBrandOpen(false);
          }}
          className="flex flex-col"
        >
          <div className="px-6 py-4 border-b border-indigo-100/70 flex items-center justify-between bg-white">
            <h1 id="new-brand-title" className="text-base font-semibold text-[#171923]">
              {lang === "zh" ? "新建品牌工作区" : "Create New Brand"}
            </h1>
            <button
              type="button"
              onClick={() => setNewBrandOpen(false)}
              aria-label="Close"
              className="p-1.5 rounded-full hover:bg-indigo-50 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-6 bg-[#f6f7fd] space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-[#171923] mb-1">
                {lang === "zh" ? "品牌名称（必填）" : "Brand Name (Required)"}
              </label>
              <input
                required
                autoFocus
                type="text"
                value={newBrandName}
                onChange={(e) => setNewBrandName(e.target.value)}
                placeholder={lang === "zh" ? "例如：Golf Vibes / Left Glowing" : "e.g. Golf Vibes"}
                className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-100 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#171923] mb-1">
                {lang === "zh" ? "Shopify 店铺域名（选填）" : "Shopify Store Domain (Optional)"}
              </label>
              <input
                type="text"
                value={newBrandDomain}
                onChange={(e) => setNewBrandDomain(e.target.value)}
                placeholder="your-store.myshopify.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-100 bg-white font-mono"
              />
            </div>
          </div>
          <div className="px-6 py-3.5 border-t border-indigo-100/70 bg-white flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNewBrandOpen(false)}
              className="px-4 py-2 rounded-full border border-indigo-100 text-xs font-medium hover:bg-indigo-50 cursor-pointer"
            >
              {lang === "zh" ? "取消" : "Cancel"}
            </button>
            <button
              type="submit"
              className="btn-gradient px-5 py-2 rounded-full text-xs font-semibold cursor-pointer"
            >
              {lang === "zh" ? "创建并切换" : "Create Brand"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Glass Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#171923]/92 backdrop-blur-xl text-white text-xs font-medium px-4 py-3 rounded-full shadow-xl border border-white/15 flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4 text-indigo-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
