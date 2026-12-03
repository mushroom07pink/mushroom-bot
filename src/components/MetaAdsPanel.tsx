"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  KeyRound,
  Layers,
  Loader2,
  Megaphone,
  PauseCircle,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { ImageGenProgressBar, useImageGenProgress } from "@/components/ImageGenProgress";

interface MetaPack {
  id: string;
  label: string;
  dir: string;
  count: number;
  files: { name: string; fullPath: string }[];
}

interface HookPreset {
  id: string;
  label: string;
  primaryText: string;
  headline: string;
  description: string;
}

interface MetaStatusPayload {
  connected: boolean;
  hasToken: boolean;
  tokenHint: string;
  connectionError: string;
  defaultAdAccountId: string;
  defaultPageId: string;
  accounts: { id: string; name: string; account_id: string; currency?: string }[];
  pages: { id: string; name: string }[];
  packs: MetaPack[];
  hookPresets: HookPreset[];
}

interface LaunchResult {
  fileName: string;
  ok: boolean;
  adId?: string;
  adSetId?: string;
  error?: string;
}

interface GeneratedVariant {
  id: string;
  angle: string;
  persona: string;
  primaryText: string;
  headline: string;
  description: string;
}

export function MetaAdsPanel({
  lang,
  onToast,
}: {
  lang: Lang;
  onToast: (msg: string) => void;
}) {
  const isZh = lang === "zh";
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<MetaStatusPayload | null>(null);
  const [tokenInput, setTokenInput] = useState("");
  const [savingToken, setSavingToken] = useState(false);

  // Selection state
  const [adAccountId, setAdAccountId] = useState("");
  const [pageId, setPageId] = useState("");
  const [campaigns, setCampaigns] = useState<{ id: string; name: string; status: string }[]>([]);
  const [campaignId, setCampaignId] = useState("");
  const [adSets, setAdSets] = useState<{ id: string; name: string; status: string }[]>([]);
  const [sourceAdSetId, setSourceAdSetId] = useState("");

  // Batch & Copy state
  const [selectedPackId, setSelectedPackId] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [batchName, setBatchName] = useState("LG21-APARIGRAHA-Pepper-10Mockup");
  const [mode, setMode] = useState<"single_adset" | "per_creative">("single_adset");
  const [primaryText, setPrimaryText] = useState("");
  const [headline, setHeadline] = useState("");
  const [description, setDescription] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("https://www.leftglowing.com/");
  const [ctaType, setCtaType] = useState("SHOP_NOW");
  const [launchPaused, setLaunchPaused] = useState(true);

  const [launching, setLaunching] = useState(false);
  const [launchResults, setLaunchResults] = useState<LaunchResult[]>([]);
  const metaUploadProg = useImageGenProgress(launching, Math.max(15, selectedFiles.length * 4), isZh, "sync");

  // AI Ad Copy Studio (SCALE Skills) state
  const [copyBrand, setCopyBrand] = useState("left-glowing");
  const [copyProduct, setCopyProduct] = useState("LG-21 APARIGRAHA (Art of Letting Go Tee)");
  const [copyPersona, setCopyPersona] = useState("Mindful Maya");
  const [copyMode, setCopyMode] = useState<"ad_variants" | "hooks_20" | "ugc_script">("ad_variants");
  const [generatingCopy, setGeneratingCopy] = useState(false);
  const [generatedVariants, setGeneratedVariants] = useState<GeneratedVariant[]>([]);
  const [generatedMarkdown, setGeneratedMarkdown] = useState("");
  const [copySource, setCopySource] = useState("");

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/meta-ads");
      const data = (await res.json()) as MetaStatusPayload;
      setStatus(data);
      if (data.defaultAdAccountId) setAdAccountId((prev) => prev || data.defaultAdAccountId);
      if (data.defaultPageId) setPageId((prev) => prev || data.defaultPageId);
      if (data.packs.length > 0) {
        setSelectedPackId((prev) => {
          const id = prev || data.packs[0].id;
          const pack = data.packs.find((p) => p.id === id) || data.packs[0];
          setSelectedFiles((cur) => (cur.length ? cur : pack.files.map((f) => f.fullPath)));
          return id;
        });
      }
      if (data.hookPresets.length > 0 && !primaryText) {
        const first = data.hookPresets[0];
        setPrimaryText(first.primaryText);
        setHeadline(first.headline);
        setDescription(first.description);
      }
    } catch {
      onToast(isZh ? "加载 Meta Ads 模块失败" : "Failed to load Meta Ads module");
    } finally {
      setLoading(false);
    }
  }, [isZh, onToast, primaryText]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    if (!status?.connected || !adAccountId) return;
    fetch("/api/meta-ads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "campaigns", adAccountId }),
    })
      .then((r) => r.json())
      .then((d) => {
        const list = Array.isArray(d.campaigns) ? d.campaigns : [];
        setCampaigns(list);
        if (list.length > 0) setCampaignId(list[0].id);
      })
      .catch(() => {});
  }, [status?.connected, adAccountId]);

  useEffect(() => {
    if (!status?.connected || !campaignId) return;
    fetch("/api/meta-ads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "adsets", campaignId }),
    })
      .then((r) => r.json())
      .then((d) => {
        const list = Array.isArray(d.adsets) ? d.adsets : [];
        setAdSets(list);
        if (list.length > 0) setSourceAdSetId(list[0].id);
      })
      .catch(() => {});
  }, [status?.connected, campaignId]);

  const handleSaveToken = async () => {
    if (!tokenInput.trim()) return;
    setSavingToken(true);
    try {
      const res = await fetch("/api/meta-ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_token", accessToken: tokenInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Token verification failed");
      setTokenInput("");
      onToast(isZh ? "Meta Access Token 验证成功并已保存" : "Meta Access Token connected!");
      await loadStatus();
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Token error");
    } finally {
      setSavingToken(false);
    }
  };

  const handlePackSwitch = (packId: string) => {
    setSelectedPackId(packId);
    const pack = status?.packs.find((p) => p.id === packId);
    if (pack) {
      setSelectedFiles(pack.files.map((f) => f.fullPath));
    }
  };

  const toggleFile = (fp: string) => {
    setSelectedFiles((prev) => (prev.includes(fp) ? prev.filter((x) => x !== fp) : [...prev, fp]));
  };

  const applyHookPreset = (preset: HookPreset) => {
    setPrimaryText(preset.primaryText);
    setHeadline(preset.headline);
    setDescription(preset.description);
    onToast(isZh ? `已套用：${preset.label}` : `Applied: ${preset.label}`);
  };

  const handleGenerateAdCopy = async () => {
    setGeneratingCopy(true);
    setGeneratedVariants([]);
    setGeneratedMarkdown("");
    try {
      const res = await fetch("/api/ad-copy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandSlug: copyBrand,
          mode: copyMode,
          product: copyProduct,
          persona: copyPersona,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ad copy generation failed");
      setCopySource(data.source || "");
      if (Array.isArray(data.variants)) setGeneratedVariants(data.variants);
      if (data.markdown) setGeneratedMarkdown(data.markdown);
      onToast(isZh ? "AI 广告文案已生成，可一键填入下方投放框" : "Ad copy generated!");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Failed to generate ad copy");
    } finally {
      setGeneratingCopy(false);
    }
  };

  const handleLaunchBatch = async () => {
    if (!status?.connected) {
      onToast(isZh ? "请先连接 Meta Access Token" : "Please connect Meta Access Token first");
      return;
    }
    if (selectedFiles.length === 0) {
      onToast(isZh ? "请至少选择 1 张素材图" : "Select at least 1 image");
      return;
    }
    setLaunching(true);
    setLaunchResults([]);
    try {
      const res = await fetch("/api/meta-ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "launch_batch",
          adAccountId,
          pageId,
          campaignId,
          sourceAdSetId,
          mode,
          batchName,
          primaryText,
          headline,
          description,
          websiteUrl,
          ctaType,
          launchPaused,
          filePaths: selectedFiles,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Launch failed");
      setLaunchResults(data.results || []);
      onToast(
        isZh
          ? `批量推送完成：${data.launched}/${data.total} 条广告已创建（状态：${data.status}）`
          : `Launched ${data.launched}/${data.total} ads (${data.status})`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Launch failed");
    } finally {
      setLaunching(false);
    }
  };

  const activePack = status?.packs.find((p) => p.id === selectedPackId);

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="glass-panel rounded-[22px] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1877F2] to-[#4f46e5] text-white flex items-center justify-center shadow-sm">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#171923]">
              {isZh ? "Meta 广告批量上传器（SCALE Bulk Uploader）" : "Meta Ads Bulk Uploader"}
            </h2>
            <p className="text-xs text-[#606776]">
              {isZh
                ? "一键载入 10-Mockup 测款包 + SCALE 品牌钩子，批量直推 Meta Ads Manager（默认 Paused 安全模式）"
                : "Load 10-Mockup packs + SCALE brand hooks and bulk-launch to Meta Ads Manager (Paused by default)"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full ${
              status?.connected
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-amber-50 text-amber-700 border border-amber-200"
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${status?.connected ? "bg-emerald-500" : "bg-amber-500"}`} />
            {status?.connected
              ? isZh
                ? `Meta API 已连接 (${status.tokenHint})`
                : `Meta Connected (${status.tokenHint})`
              : isZh
              ? "未配置 Meta Access Token"
              : "Meta Token Not Connected"}
          </span>
          <button
            onClick={loadStatus}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl bg-white/80 hover:bg-white border border-black/10 text-xs font-medium flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            {isZh ? "刷新" : "Refresh"}
          </button>
        </div>
      </div>

      {/* AI Ad Copy Studio (SCALE Skills — Multi-Brand) */}
      <div className="glass-panel rounded-[22px] p-5 space-y-4 border border-amber-200/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#171923]">
            <Sparkles className="w-4 h-4 text-amber-600" />
            {isZh
              ? "AI 广告文案工坊（自动读取品牌 DNA / Voice / ICP 三地基）"
              : "SCALE AI Ad Copy Studio (Brand DNA + Voice + ICP)"}
          </div>
          {copySource && (
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
              {copySource}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div>
            <label className="block text-xs text-[#606776] mb-1">{isZh ? "品牌目录" : "Brand"}</label>
            <select
              value={copyBrand}
              onChange={(e) => setCopyBrand(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white/90 border border-black/10 text-xs"
            >
              <option value="left-glowing">Left Glowing (冥想/古典瑜伽)</option>
              <option value="golf-pod">Golf POD (高尔夫 POD)</option>
              <option value="sourdough-pod">Sourdough POD (酸面包 POD)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#606776] mb-1">{isZh ? "产品/主推款" : "Product / SKU"}</label>
            <input
              value={copyProduct}
              onChange={(e) => setCopyProduct(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white/90 border border-black/10 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-[#606776] mb-1">{isZh ? "目标画像 (ICP)" : "Target Persona"}</label>
            <input
              value={copyPersona}
              onChange={(e) => setCopyPersona(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white/90 border border-black/10 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-[#606776] mb-1">{isZh ? "生成模式" : "Mode"}</label>
            <select
              value={copyMode}
              onChange={(e) => setCopyMode(e.target.value as "ad_variants" | "hooks_20" | "ugc_script")}
              className="w-full px-3 py-2 rounded-xl bg-white/90 border border-black/10 text-xs"
            >
              <option value="ad_variants">{isZh ? "5 组完整 Meta 广告变体（可一键回填）" : "5 Meta Ad Variations"}</option>
              <option value="hooks_20">{isZh ? "20 条 10 大直效框架钩子" : "20 DR Framework Hooks"}</option>
              <option value="ugc_script">{isZh ? "20 秒 Reels / UGC 短视频脚本" : "20s Reels / UGC Script"}</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            onClick={handleGenerateAdCopy}
            disabled={generatingCopy}
            className="px-4 py-2 rounded-xl bg-[#35241E] hover:opacity-90 disabled:opacity-50 text-[#F8F5EF] text-xs font-semibold flex items-center gap-1.5"
          >
            {generatingCopy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {isZh ? "一键生成品牌广告文案" : "Generate Brand Ad Copy"}
          </button>
        </div>

        {generatedVariants.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {generatedVariants.map((v) => (
              <div key={v.id} className="p-3.5 rounded-2xl bg-white/85 border border-black/10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                    {v.angle}
                  </span>
                  <button
                    onClick={() => {
                      setPrimaryText(v.primaryText);
                      setHeadline(v.headline);
                      setDescription(v.description);
                      onToast(isZh ? `已一键填入投放表单：${v.angle}` : `Filled: ${v.angle}`);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-medium"
                  >
                    {isZh ? "一键填入投放框" : "Use in Ad Form"}
                  </button>
                </div>
                <div className="text-xs font-semibold text-[#171923]">{v.headline}</div>
                <p className="text-[11.5px] text-[#5D534D] whitespace-pre-line leading-relaxed">{v.primaryText}</p>
                <div className="text-[11px] text-[#7A7068]">Desc: {v.description}</div>
              </div>
            ))}
          </div>
        )}

        {generatedMarkdown && (
          <pre className="p-4 rounded-2xl bg-white/90 border border-black/10 text-xs text-[#171923] whitespace-pre-wrap max-h-72 overflow-y-auto leading-relaxed font-sans">
            {generatedMarkdown}
          </pre>
        )}
      </div>

      {/* Step 1: Meta Token Connection */}
      <div className="glass-panel rounded-[22px] p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#171923]">
          <KeyRound className="w-4 h-4 text-[#1877F2]" />
          {isZh ? "第 1 步：连接 Meta Ads Access Token（仅保存于本机 data/meta-config.json）" : "Step 1: Connect Meta Ads Access Token"}
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="password"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder={
              status?.connected
                ? isZh
                  ? "已连接，如需更换请粘贴新的 Meta Access Token..."
                  : "Connected. Paste a new Meta Access Token to replace..."
                : isZh
                ? "粘贴你的 Meta Marketing API Access Token (EAA...)..."
                : "Paste your Meta Marketing API Access Token (EAA...)..."
            }
            className="flex-1 px-3.5 py-2 rounded-xl bg-white/90 border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30"
          />
          <button
            onClick={handleSaveToken}
            disabled={savingToken || !tokenInput.trim()}
            className="px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#1565d8] disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-1.5"
          >
            {savingToken && <Loader2 className="w-4 h-4 animate-spin" />}
            {isZh ? "验证并连接" : "Verify & Connect"}
          </button>
        </div>
        {status?.connectionError && (
          <p className="text-xs text-red-600">{status.connectionError}</p>
        )}
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Creative Pack Selector */}
        <div className="glass-panel rounded-[22px] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#171923]">
              <Layers className="w-4 h-4 text-indigo-600" />
              {isZh ? "第 2 步：选择本地 10-Mockup 测试包" : "Step 2: Select Local 10-Mockup Pack"}
            </div>
            <div className="flex items-center gap-2">
              {activePack && activePack.files.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedFiles(
                      selectedFiles.length === activePack.files.length
                        ? []
                        : activePack.files.map((f) => f.fullPath)
                    )
                  }
                  className="text-[11px] font-medium text-[#5f6678] hover:text-[#171923] px-2 py-1 rounded-lg bg-white/80 border border-black/10 cursor-pointer"
                >
                  {selectedFiles.length === activePack.files.length
                    ? isZh
                      ? "取消全选"
                      : "Deselect all"
                    : isZh
                    ? "全选"
                    : "Select all"}
                </button>
              )}
              <span className="text-xs font-medium text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full">
                {isZh ? `已选 ${selectedFiles.length} 张` : `${selectedFiles.length} selected`}
              </span>
            </div>
          </div>

          <select
            value={selectedPackId}
            onChange={(e) => handlePackSwitch(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-white/90 border border-black/10 text-sm"
          >
            {(status?.packs || []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} ({p.count} files)
              </option>
            ))}
          </select>

          <div className="max-h-[420px] overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2.5 pr-1">
            {(activePack?.files || []).map((f) => {
              const checked = selectedFiles.includes(f.fullPath);
              const previewSrc = `/api/meta-ads?preview=${encodeURIComponent(f.fullPath)}`;
              const shortLabel = f.name.replace(/\.[^.]+$/, "").replace(/__LG_\d+_.+$/i, "");
              return (
                <label
                  key={f.fullPath}
                  title={f.name}
                  className={`group relative rounded-2xl overflow-hidden border cursor-pointer transition-all bg-white/90 flex flex-col ${
                    checked
                      ? "border-indigo-500 ring-2 ring-indigo-400/40 shadow-sm"
                      : "border-black/10 opacity-70 hover:opacity-100"
                  }`}
                >
                  <div className="relative aspect-square bg-[#f2f4fb] overflow-hidden">
                    <img
                      src={previewSrc}
                      alt={f.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                    <div className="absolute top-2 left-2 bg-white/90 backdrop-blur px-1.5 py-1 rounded-lg border border-black/10 flex items-center">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFile(f.fullPath)}
                        className="rounded cursor-pointer"
                      />
                    </div>
                    {checked && (
                      <CheckCircle2 className="w-4 h-4 text-indigo-600 bg-white rounded-full absolute top-2 right-2 shadow-xs" />
                    )}
                  </div>
                  <div className="px-2 py-1.5 text-[10px] font-mono text-[#2d3345] truncate bg-white">
                    {shortLabel}
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Right: Copy + Campaign Settings */}
        <div className="glass-panel rounded-[22px] p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#171923]">
            <Sparkles className="w-4 h-4 text-amber-600" />
            {isZh ? "第 3 步：一键套用 SCALE 品牌钩子文案" : "Step 3: Apply SCALE Brand Hook Copy"}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(status?.hookPresets || []).map((preset) => (
              <button
                key={preset.id}
                onClick={() => applyHookPreset(preset)}
                className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[11px] font-medium text-amber-900"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-medium text-[#606776] mb-1">Primary Text</label>
              <textarea
                rows={4}
                value={primaryText}
                onChange={(e) => setPrimaryText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/90 border border-black/10 text-xs leading-relaxed"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[#606776] mb-1">Headline</label>
                <input
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/90 border border-black/10 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#606776] mb-1">Description</label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/90 border border-black/10 text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[#606776] mb-1">Landing Page URL</label>
                <input
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/90 border border-black/10 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#606776] mb-1">CTA</label>
                <select
                  value={ctaType}
                  onChange={(e) => setCtaType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/90 border border-black/10 text-xs"
                >
                  <option value="SHOP_NOW">Shop Now</option>
                  <option value="LEARN_MORE">Learn More</option>
                  <option value="ORDER_NOW">Order Now</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Step 4: Campaign, Mode & Safe Launch */}
      <div className="glass-panel rounded-[22px] p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#171923]">
            <Rocket className="w-4 h-4 text-emerald-600" />
            {isZh ? "第 4 步：选择广告账户、测款结构并安全发布" : "Step 4: Target Campaign, Mode & Safe Launch"}
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full cursor-pointer">
            <input
              type="checkbox"
              checked={launchPaused}
              onChange={(e) => setLaunchPaused(e.target.checked)}
            />
            <ShieldCheck className="w-3.5 h-3.5" />
            {isZh ? "强制以 Paused 暂停状态发布（推荐防误烧）" : "Launch as Paused (Recommended)"}
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs text-[#606776] mb-1">{isZh ? "批次名称" : "Batch Name"}</label>
            <input
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white/90 border border-black/10 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-[#606776] mb-1">{isZh ? "Ad Account" : "Ad Account"}</label>
            <select
              value={adAccountId}
              onChange={(e) => setAdAccountId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white/90 border border-black/10 text-xs"
            >
              {(status?.accounts || []).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.account_id})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#606776] mb-1">Facebook Page</label>
            <select
              value={pageId}
              onChange={(e) => setPageId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white/90 border border-black/10 text-xs"
            >
              {(status?.pages || []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#606776] mb-1">Campaign</label>
            <select
              value={campaignId}
              onChange={(e) => setCampaignId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white/90 border border-black/10 text-xs"
            >
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#606776] mb-1">{isZh ? "复制定向的源 Ad Set" : "Copy Settings From Ad Set"}</label>
            <select
              value={sourceAdSetId}
              onChange={(e) => setSourceAdSetId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white/90 border border-black/10 text-xs"
            >
              {adSets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() => setMode("single_adset")}
              className={`px-3 py-1.5 rounded-xl border font-medium ${
                mode === "single_adset"
                  ? "bg-[#171923] text-white border-[#171923]"
                  : "bg-white/80 text-[#606776] border-black/10"
              }`}
            >
              {isZh ? "Single Ad Set（10-Mockup 单变量赛马）" : "Single Ad Set (10-Mockup Test)"}
            </button>
            <button
              onClick={() => setMode("per_creative")}
              className={`px-3 py-1.5 rounded-xl border font-medium ${
                mode === "per_creative"
                  ? "bg-[#171923] text-white border-[#171923]"
                  : "bg-white/80 text-[#606776] border-black/10"
              }`}
            >
              {isZh ? "Per Creative（每图独立 Ad Set）" : "Per Creative (1 Ad Set Each)"}
            </button>
          </div>

          <button
            onClick={handleLaunchBatch}
            disabled={launching || !status?.connected || selectedFiles.length === 0}
            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#1877F2] to-indigo-600 hover:opacity-95 disabled:opacity-45 text-white text-sm font-semibold shadow-sm flex items-center gap-2"
          >
            {launching ? <Loader2 className="w-4 h-4 animate-spin" /> : <PauseCircle className="w-4 h-4" />}
            {launching
              ? `${isZh ? "正在批量上传 Meta 广告" : "Uploading to Meta"} · ${metaUploadProg.pct}%`
              : isZh
              ? `批量推送 ${selectedFiles.length} 条广告到 Meta（${launchPaused ? "Paused" : "Active"}）`
              : `Launch ${selectedFiles.length} Ads to Meta (${launchPaused ? "Paused" : "Active"})`}
          </button>
        </div>

        {launching && (
          <div className="mt-3">
            <ImageGenProgressBar
              pct={metaUploadProg.pct}
              stage={metaUploadProg.stage}
              elapsedSec={metaUploadProg.elapsedSec}
            />
          </div>
        )}

        {launchResults.length > 0 && (
          <div className="mt-3 p-3 rounded-xl bg-white/80 border border-black/10 space-y-1 text-xs">
            {launchResults.map((r) => (
              <div key={r.fileName} className="flex items-center justify-between">
                <span className="font-mono">{r.fileName}</span>
                {r.ok ? (
                  <span className="text-emerald-700 font-medium">OK · Ad ID: {r.adId}</span>
                ) : (
                  <span className="text-red-600">FAIL · {r.error}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
