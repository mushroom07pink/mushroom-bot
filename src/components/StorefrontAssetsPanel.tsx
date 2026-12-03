"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Sparkles,
} from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { ImageGenProgressBar, useImageGenProgress } from "@/components/ImageGenProgress";
import type { WorkspaceState } from "@/lib/types";

interface BrandVisualAsset {
  id: string;
  brandId: string;
  assetType: string;
  label: string;
  aspectRatio: string;
  imageUrl: string;
  createdAt: string;
}

interface Props {
  lang: Lang;
  state: WorkspaceState;
  onToast: (msg: string) => void;
  onNextStep: () => void;
}

const ASSET_TYPES = [
  { id: "desktop_hero_lifestyle", zh: "桌面端实穿 Hero 大图 (16:9)", en: "Desktop Lifestyle Hero (16:9)", desc: "Class-to-Coffee 真实上身场景，左侧 45% 留白放标题按钮" },
  { id: "desktop_hero_flatlay", zh: "桌面端真印花平铺 Hero (16:9)", en: "Desktop Flatlay Hero (16:9)", desc: "右侧展开展示真实印花成衣，左侧洞石叶影留白区" },
  { id: "mobile_hero", zh: "手机端竖版 Hero 头图 (4:5)", en: "Mobile Vertical Hero (4:5)", desc: "顶部自然留白无缝一体实拍，适配 80% 移动端广告流量" },
  { id: "collection_cover", zh: "系列合集封面图 (4:3)", en: "Collection Cover (4:3)", desc: "用于 Bestsellers / New Arrivals / Gift Guide 栏目封面" },
  { id: "brand_story", zh: "品牌故事 About Us 配图 (4:3)", en: "Brand Story Editorial (4:3)", desc: "强化重磅棉面料肌理与静奢品牌信任感" },
] as const;

export function StorefrontAssetsPanel({ lang, state, onToast, onNextStep }: Props) {
  const isZh = lang === "zh";
  const [assets, setAssets] = useState<BrandVisualAsset[]>([]);
  const [assetType, setAssetType] = useState<string>("desktop_hero_lifestyle");
  const [strategySynced, setStrategySynced] = useState<boolean>(false);
  const [nicheContext, setNicheContext] = useState("");
  const [brandAesthetic, setBrandAesthetic] = useState("");
  const [referenceImageUrl, setReferenceImageUrl] = useState<string>("");
  const [generating, setGenerating] = useState(false);
  const assetProg = useImageGenProgress(generating, 50, isZh);

  const loadAssets = useCallback(async () => {
    const res = await fetch(`/api/brand-assets?brandId=${encodeURIComponent(state.activeBrandId)}`);
    const data = await res.json();
    setAssets(data.assets || []);
  }, [state.activeBrandId]);

  useEffect(() => {
    loadAssets();
    // Strictly pull Step 1 Brand Strategy (niche + positioning + visual aesthetic)
    fetch(`/api/strategy?brandId=${encodeURIComponent(state.activeBrandId)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.exists && d.strategy) {
          setStrategySynced(true);
          setNicheContext(
            `${d.strategy.brandName} (${d.strategy.niche}) — ${d.strategy.brandPositioning?.oneLiner || ""}`
          );
          setBrandAesthetic(d.strategy.brandPositioning?.visualAesthetic || "");
        } else {
          setStrategySynced(false);
          setNicheContext(`${state.brandSettings.brandName} — ${state.brandSettings.garmentName}`);
          setBrandAesthetic("Editorial daylight photography matching brand identity");
        }
      })
      .catch(() => {});
  }, [loadAssets, state.activeBrandId, state.brandSettings.brandName, state.brandSettings.garmentName]);

  // Collect available approved composited product photos so Hero banner features REAL graphic apparel!
  const productPreviews: { label: string; url: string }[] = [];
  for (const d of state.designs) {
    const entries = Object.entries(d.renderedMockups || {});
    for (const [color, url] of entries.slice(0, 2)) {
      productPreviews.push({ label: `${d.skuCode} · ${d.title} (${color})`, url });
    }
  }

  // Auto-select first real composited product as reference so Hero never generates a blank shirt!
  useEffect(() => {
    if (!referenceImageUrl && productPreviews.length > 0) {
      setReferenceImageUrl(productPreviews[0].url);
    }
  }, [productPreviews.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await fetch("/api/brand-assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandId: state.activeBrandId,
          brandName: state.brandSettings.brandName,
          assetType,
          nicheContext,
          brandAesthetic,
          referenceImageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || "生成失败");
        return;
      }
      onToast(isZh ? "官网 2K 高清视觉素材已生成！" : "Generated 2K storefront visual asset!");
      await loadAssets();
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <section className="glass-card rounded-[24px] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-indigo-50 text-[#5b5ce6]">
                <ImageIcon className="w-3.5 h-3.5" />
                {isZh ? "STEP 4 · 官网视觉素材工坊（Hero 图 / 手机头图 / 合集封面）" : "STEP 4 · Storefront Visual Asset Studio"}
              </span>
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                  strategySynced ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                }`}
              >
                {strategySynced
                  ? isZh
                    ? "✓ 已自动锁定 Step 1 品牌调研与定位"
                    : "✓ Synced with Step 1 Strategy"
                  : isZh
                  ? "提示：先完成 Step 1 调研，素材将自动匹配品牌调性"
                  : "Complete Step 1 first for auto-matched visuals"}
              </span>
            </div>
            <h2 className="text-lg font-bold text-[#171923] mt-2">
              {isZh
                ? "根据品牌定位 + 真实商品参考图，一键生成整套 Shopify 开店视觉素材"
                : "Generate On-Brand Shopify Hero Banners, Mobile Headers & Collection Covers"}
            </h2>
            <p className="text-xs text-[#5f6678] mt-1">
              {isZh
                ? "强烈建议在下方勾选 1 款已合成好印花的真实成衣图作为参考，生成的桌面端/手机端 Hero 图会直接穿着你的真实印花衣服，绝不出现空白衣！"
                : "Select a real composited product mockup below so your Hero Banners display your actual graphic tees, never blank shirts."}
            </p>
          </div>
          <button
            type="button"
            onClick={onNextStep}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 cursor-pointer"
          >
            {isZh ? "下一步：SEO 自然流量引擎" : "Next: SEO Studio"}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Asset Type Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
          {ASSET_TYPES.map((t) => {
            const active = assetType === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setAssetType(t.id)}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                  active
                    ? "bg-indigo-50/90 border-[#5b5ce6] text-[#171923] shadow-xs"
                    : "bg-white/85 border-indigo-100 text-[#4b5563] hover:bg-white"
                }`}
              >
                <div className="font-bold text-[12px]">{isZh ? t.zh : t.en}</div>
                <div className="text-[11px] text-[#7b849b] mt-1 leading-snug">{t.desc}</div>
              </button>
            );
          })}
        </div>

        {/* Prompt & Real Garment Reference Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-[#171923] block">
              {isZh ? "锁定真实印花成衣参考图（强烈推荐）" : "Lock Real Garment Reference (Recommended)"}
            </label>
            <select
              value={referenceImageUrl}
              onChange={(e) => setReferenceImageUrl(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-indigo-100 text-xs"
            >
              <option value="">{isZh ? "不指定（纯氛围图）" : "None (Editorial mood only)"}</option>
              {productPreviews.map((p) => (
                <option key={p.url} value={p.url}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-[#171923] block">
              {isZh ? "品牌定位摘要（自动读取 Step 1）" : "Brand Positioning Context"}
            </label>
            <input
              type="text"
              value={nicheContext}
              onChange={(e) => setNicheContext(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-indigo-100 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-[#171923] block">
              {isZh ? "视觉摄影调性（自动读取 Step 1）" : "Visual Aesthetic Direction"}
            </label>
            <input
              type="text"
              value={brandAesthetic}
              onChange={(e) => setBrandAesthetic(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-indigo-100 text-xs"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={generating}
          onClick={handleGenerate}
          className="btn-gradient inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-50"
        >
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {generating
            ? isZh
              ? `正在生成高清官网素材 · ${assetProg.pct}%`
              : `Generating Asset · ${assetProg.pct}%`
            : isZh
            ? "一键生成 2K 高清官网素材"
            : "Generate 2K Storefront Asset"}
        </button>

        {generating && (
          <ImageGenProgressBar
            pct={assetProg.pct}
            stage={assetProg.stage}
            elapsedSec={assetProg.elapsedSec}
          />
        )}
      </section>

      {/* Generated Gallery */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold text-[#171923]">
          {isZh ? `已生成的官网素材库 (${assets.length})` : `Generated Storefront Assets (${assets.length})`}
        </h3>
        {assets.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assets.map((a) => (
              <div key={a.id} className="glass-card rounded-[22px] overflow-hidden border border-indigo-100">
                <div className="bg-[#f4f5fb] relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.imageUrl} alt={a.label} className="w-full max-h-[340px] object-contain" />
                  <span className="absolute top-3 left-3 text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/95 text-[#171923] shadow-xs">
                    {a.label}
                  </span>
                </div>
                <div className="p-3.5 bg-white flex items-center justify-between text-xs">
                  <span className="font-mono text-[11px] text-[#7b849b]">{a.aspectRatio} · 2K PNG</span>
                  <div className="flex items-center gap-2">
                    <a
                      href={a.imageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-indigo-50 text-[#5b5ce6] font-semibold hover:bg-indigo-100"
                    >
                      <ExternalLink className="w-3 h-3" /> {isZh ? "查看大图" : "View"}
                    </a>
                    <a
                      href={a.imageUrl}
                      download
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#5b5ce6] text-white font-semibold hover:bg-indigo-600"
                    >
                      <Download className="w-3 h-3" /> {isZh ? "下载" : "Download"}
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="glass-card rounded-[22px] p-10 text-center text-xs text-[#7b849b]">
            {isZh
              ? "还没有生成官网素材。在上方选好 Hero 图类型与真实印花参考图，点击「一键生成」即可直接出 2K 大图！"
              : "No storefront assets yet. Choose an asset type above and generate your first 2K banner!"}
          </div>
        )}
      </section>
    </div>
  );
}
