"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  Compass,
  ExternalLink,
  Globe,
  Loader2,
  Search,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import type { Lang } from "@/lib/i18n";
import type { WorkspaceState } from "@/lib/types";

interface DiscoveryBoard {
  niche: string;
  overview: string;
  subNiches: { name: string; demand: string; angle: string; sampleBuyer: string }[];
  benchmarks: { name: string; url: string; positioning: string; priceTier: string; whyStudy: string }[];
  recommendedMockup?: { surface: string; nicheProps: string; lighting: string };
}

interface StrategyData {
  brandId: string;
  brandName: string;
  niche: string;
  targetAudience: string;
  benchmarkUrls: string[];
  updatedAt: string;
  marketResearch: {
    summary: string;
    painPoints: string[];
    buyingTriggers: string[];
    priceRange: string;
    searchKeywords: string[];
  };
  benchmarkAudit: {
    url: string;
    title: string;
    strengths: string[];
    gapsToWin: string[];
  }[];
  brandPositioning: {
    oneLiner: string;
    tagline: string;
    visualAesthetic: string;
    voiceDo: string[];
    voiceDont: string[];
    icpSummary: string;
  };
  growthStrategy: {
    contentPillars: { name: string; share: string; angle: string }[];
    pricingStrategy: string;
    seoPlan: string;
    paidAdsPlan: string;
  };
  recommendedMockup?: {
    surface: string;
    nicheProps: string;
    lighting: string;
  };
}

interface Props {
  lang: Lang;
  state: WorkspaceState;
  onToast: (msg: string) => void;
  onNextStep: () => void;
}

const NICHE_PRESETS = [
  { label: "冥想与古典瑜伽", niche: "Quiet-Luxury Meditation, Breathwork & Classical Yoga Apparel" },
  { label: "高尔夫精品礼赠", niche: "Vintage Golf Club & Weekend Golfer Heavyweight Tees" },
  { label: "酸面包烘焙日常", niche: "Artisan Sourdough Baking & Slow Kitchen Heavyweight Tees" },
  { label: "户外露营咖啡", niche: "Slow Morning National Park Camping & Pour-Over Coffee Tees" },
];

export function BrandStrategyPanel({ lang, state, onToast, onNextStep }: Props) {
  const isZh = lang === "zh";
  const [niche, setNiche] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [selectedBenchmarks, setSelectedBenchmarks] = useState<string[]>([]);
  const [customBenchmarkInput, setCustomBenchmarkInput] = useState("");
  const [discovery, setDiscovery] = useState<DiscoveryBoard | null>(null);
  const [discovering, setDiscovering] = useState(false);
  const [strategy, setStrategy] = useState<StrategyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const loadStrategy = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/strategy?brandId=${encodeURIComponent(state.activeBrandId)}`);
      const data = await res.json();
      if (data.exists && data.strategy) {
        setStrategy(data.strategy);
        setNiche(data.strategy.niche || "");
        setTargetAudience(data.strategy.targetAudience || "");
        setSelectedBenchmarks(data.strategy.benchmarkUrls || []);
      } else {
        setStrategy(null);
      }
    } finally {
      setLoading(false);
    }
  }, [state.activeBrandId]);

  useEffect(() => {
    loadStrategy();
  }, [loadStrategy]);

  const handleDiscover = async (overrideNiche?: string) => {
    const q = (overrideNiche ?? niche).trim();
    if (!q) {
      onToast(isZh ? "请先输入细分市场关键词" : "Enter a niche first");
      return;
    }
    setDiscovering(true);
    try {
      const res = await fetch("/api/strategy/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ niche: q }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || "调研浏览失败");
        return;
      }
      setDiscovery(data);
      const foundUrls = (data.benchmarks || []).slice(0, 3).map((b: { url: string }) => b.url);
      setSelectedBenchmarks(foundUrls);
      onToast(
        isZh
          ? `AI 看板已找出 ${data.subNiches?.length || 0} 个细分机会与 ${data.benchmarks?.length || 0} 个真实对标网站！`
          : `Found ${data.benchmarks?.length || 0} benchmark stores!`
      );
    } finally {
      setDiscovering(false);
    }
  };

  const toggleBenchmark = (url: string) => {
    setSelectedBenchmarks((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url].slice(0, 3)
    );
  };

  const handleGenerateStrategy = async () => {
    if (!niche.trim()) {
      onToast(isZh ? "请先填写细分市场方向" : "Please enter a niche first");
      return;
    }
    const mergedUrls = [
      ...selectedBenchmarks,
      ...customBenchmarkInput
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ].slice(0, 3);

    setGenerating(true);
    try {
      const res = await fetch("/api/strategy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandId: state.activeBrandId,
          brandName: state.brandSettings.brandName,
          niche,
          targetAudience,
          benchmarkUrls: mergedUrls,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || "生成失败");
        return;
      }
      setStrategy(data.strategy);
      onToast(
        isZh
          ? "已完成全链路调研并同步给 Step 2 Mock-up、Step 3 出图、Step 4 Hero 与 Step 5 SEO！"
          : "Full strategy generated and synced across all steps!"
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Phase 1A: Niche Input + AI Discovery Board Trigger */}
      <section className="glass-card rounded-[24px] p-6 space-y-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-indigo-50 text-[#5b5ce6]">
            <Compass className="w-3.5 h-3.5" />
            {isZh ? "STEP 1 · AI 细分市场浏览看板 → 自动找对标站 → 生成品牌定位" : "STEP 1 · AI Niche Board → Auto Benchmarks → Strategy"}
          </span>
          <h2 className="text-lg font-bold text-[#171923] mt-2">
            {isZh
              ? "输入细分市场，先在 AI 看板里浏览机会与自动找出的对标网站，再一键出策略"
              : "Explore Sub-Niches & Auto-Discovered Benchmarks, Then Lock Your Brand Strategy"}
          </h2>
          <p className="text-xs text-[#5f6678] mt-1">
            {isZh
              ? `当前品牌：${state.brandSettings.brandName}。无需自己瞎找竞品链接——先点「浏览市场与自动找对标网站」，勾选心仪对标站后一键生成全套品牌 DNA、Mock-up 场景道具与增长策略。`
              : `Active brand: ${state.brandSettings.brandName}. Discover benchmarks automatically first, then synthesize your Brand DNA.`}
          </p>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#7b849b] font-medium">{isZh ? "一键试跑赛道：" : "Try a niche:"}</span>
          {NICHE_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setNiche(p.niche);
                handleDiscover(p.niche);
              }}
              className="px-3 py-1 rounded-full bg-white border border-indigo-100 text-[#2d3345] hover:border-[#5b5ce6] hover:text-[#5b5ce6] transition cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Search-style Niche Explorer Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleDiscover()}
            placeholder={isZh ? "输入你想做的细分市场，例如：Golf / Sourdough Baking / Meditation Yoga..." : "Enter your target niche..."}
            className="flex-1 min-w-[240px] px-4 py-3 rounded-2xl bg-white border border-indigo-200 text-xs font-medium text-[#171923]"
          />
          <button
            type="button"
            disabled={discovering}
            onClick={() => handleDiscover()}
            className="btn-gradient inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {discovering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {discovering
              ? isZh
                ? "AI 正在浏览市场并搜索对标站..."
                : "Exploring niche & benchmarks..."
              : isZh
              ? "浏览市场看板 & 自动找对标网站"
              : "Explore Niche & Find Benchmarks"}
          </button>
        </div>

        {/* AI Discovery Board (Interactive Sub-Niches + Auto-Discovered Benchmark Stores) */}
        {discovery && (
          <div className="pt-3 border-t border-indigo-100 space-y-4">
            <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-xs text-[#2d3345] leading-relaxed">
              <span className="font-bold text-[#5b5ce6] mr-1.5">{isZh ? "AI 市场洞察：" : "Market Pulse:"}</span>
              {discovery.overview}
            </div>

            {/* Sub-niches grid */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#171923]">
                {isZh ? "细分切入方向浏览（点击任意卡片可精准聚焦该方向）：" : "Sub-Niche Opportunities (Click to focus):"}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {discovery.subNiches.map((sn, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setNiche(`${sn.name} — ${discovery.niche}`);
                      setTargetAudience(sn.sampleBuyer);
                      onToast(isZh ? `已聚焦细分方向：${sn.name}` : `Focused: ${sn.name}`);
                    }}
                    className="p-3 rounded-2xl bg-white border border-indigo-100 hover:border-[#5b5ce6] text-left transition cursor-pointer space-y-1"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-xs text-[#171923]">{sn.name}</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 shrink-0">
                        {sn.demand}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5f6678] leading-snug">{sn.angle}</p>
                    <div className="text-[10px] font-mono text-[#7b849b]">{sn.sampleBuyer}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Auto-discovered Benchmark URLs */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#171923]">
                  {isZh
                    ? `AI 调研找出的真实对标网站（勾选 1–3 个用于深度拆解，已选 ${selectedBenchmarks.length}/3）：`
                    : `Auto-Discovered Benchmark Stores (${selectedBenchmarks.length}/3 selected):`}
                </span>
                <input
                  type="text"
                  value={customBenchmarkInput}
                  onChange={(e) => setCustomBenchmarkInput(e.target.value)}
                  placeholder={isZh ? "可选：补充自定义对标网址 https://..." : "Optional: add custom URL"}
                  className="px-3 py-1 rounded-full bg-white border border-indigo-100 font-mono text-[11px] w-64"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {discovery.benchmarks.map((b) => {
                  const checked = selectedBenchmarks.includes(b.url);
                  return (
                    <div
                      key={b.url}
                      onClick={() => toggleBenchmark(b.url)}
                      className={`p-3.5 rounded-2xl border transition cursor-pointer flex items-start gap-3 ${
                        checked
                          ? "bg-indigo-50/80 border-[#5b5ce6] shadow-xs"
                          : "bg-white border-indigo-100 hover:border-indigo-300"
                      }`}
                    >
                      <div
                        className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                          checked ? "bg-[#5b5ce6] text-white" : "border border-indigo-200 bg-white"
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </div>
                      <div className="min-w-0 flex-1 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#171923]">{b.name}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white border border-indigo-100 text-[#5b5ce6]">
                            {b.priceTier}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="text-[#5b5ce6] font-medium">{b.positioning}</span>
                          <a
                            href={b.url}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-0.5 font-mono text-[#7b849b] hover:text-[#5b5ce6]"
                          >
                            {b.url.replace(/^https?:\/\//, "")} <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                        <p className="text-[11px] text-[#5f6678]">{b.whyStudy}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Action Row: Generate Full Strategy */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            disabled={generating || !niche.trim()}
            onClick={handleGenerateStrategy}
            className="btn-gradient inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {generating
              ? isZh
                ? "正在拆解勾选的对标站并生成完整品牌策略..."
                : "Building full brand strategy..."
              : strategy
              ? isZh
                ? "基于当前选择重新生成品牌定位与策略"
                : "Regenerate Brand Strategy"
              : isZh
              ? "生成完整品牌定位、DNA 与全链路策略（自动同步至后续步骤）"
              : "Generate Brand DNA & Full Strategy"}
          </button>

          {strategy && (
            <button
              type="button"
              onClick={onNextStep}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 cursor-pointer"
            >
              {isZh ? "下一步：Step 2 Mock-up 图生成" : "Next: Step 2 Mock-up Studio"}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* 4-Stage Strategy Output */}
      {loading ? (
        <div className="glass-card rounded-[24px] p-10 text-center text-xs text-[#5f6678]">
          <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#5b5ce6] mb-2" />
          {isZh ? "加载品牌策略档案..." : "Loading strategy..."}
        </div>
      ) : strategy ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* 1A. Market Research */}
          <section className="glass-card rounded-[24px] p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#5b5ce6]">
              <Target className="w-4 h-4" />
              <span>{isZh ? "① 细分市场深度调研" : "1. Niche Market Research"}</span>
            </div>
            <p className="text-xs text-[#2d3345] leading-relaxed">{strategy.marketResearch.summary}</p>
            <div className="text-[11px] font-mono px-3 py-1.5 rounded-xl bg-indigo-50/70 text-[#5b5ce6] inline-block">
              {isZh ? "建议定价带：" : "Price Band: "} {strategy.marketResearch.priceRange}
            </div>
            <ul className="list-disc pl-4 space-y-1 text-xs text-[#4b5563]">
              {strategy.marketResearch.painPoints.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {strategy.marketResearch.searchKeywords.map((kw, i) => (
                <span key={i} className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-white border border-indigo-100 text-[#2d3345]">
                  #{kw}
                </span>
              ))}
            </div>
          </section>

          {/* 1B. Benchmark Audit */}
          <section className="glass-card rounded-[24px] p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#5b5ce6]">
              <Globe className="w-4 h-4" />
              <span>{isZh ? "② 对标网站拆解与破局机会" : "2. Benchmark Store Teardown"}</span>
            </div>
            <div className="space-y-3">
              {strategy.benchmarkAudit.map((b, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-white/90 border border-indigo-100 text-xs space-y-2">
                  <div className="font-bold text-[#171923] flex items-center justify-between gap-2">
                    <span className="truncate">{b.title}</span>
                    <a href={b.url} target="_blank" rel="noreferrer" className="text-[11px] font-mono text-[#5b5ce6] hover:underline shrink-0">
                      {b.url.replace(/^https?:\/\//, "").slice(0, 28)}
                    </a>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2 rounded-xl bg-slate-50">
                      <div className="font-semibold text-[#2d3345] mb-1">{isZh ? "值得借鉴" : "Strengths"}</div>
                      <ul className="list-disc pl-3.5 space-y-0.5 text-[#5f6678]">
                        {b.strengths.map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                    <div className="p-2 rounded-xl bg-emerald-50/70">
                      <div className="font-semibold text-emerald-800 mb-1">{isZh ? "我们的胜出点" : "Gaps to Win"}</div>
                      <ul className="list-disc pl-3.5 space-y-0.5 text-emerald-700">
                        {b.gapsToWin.map((g, i) => <li key={i}>{g}</li>)}
                      </ul>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 1C. Brand Positioning & Visual DNA */}
          <section className="glass-card rounded-[24px] p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#5b5ce6]">
              <Sparkles className="w-4 h-4" />
              <span>{isZh ? "③ 品牌定位、视觉 DNA 与受众画像 (ICP)" : "3. Brand Positioning & Visual DNA"}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-100 space-y-1">
              <div className="text-[11px] font-mono text-[#5b5ce6]">TAGLINE: &ldquo;{strategy.brandPositioning.tagline}&rdquo;</div>
              <div className="text-xs font-semibold text-[#171923]">{strategy.brandPositioning.oneLiner}</div>
            </div>
            <p className="text-xs text-[#4b5563] leading-relaxed">
              <strong className="text-[#171923]">{isZh ? "视觉调性：" : "Aesthetic: "}</strong>
              {strategy.brandPositioning.visualAesthetic}
            </p>
            <p className="text-xs text-[#4b5563] leading-relaxed">
              <strong className="text-[#171923]">{isZh ? "受众画像：" : "ICP: "}</strong>
              {strategy.brandPositioning.icpSummary}
            </p>
            <div className="grid grid-cols-2 gap-2.5 text-[11px]">
              <div className="p-2.5 rounded-xl bg-emerald-50/60">
                <div className="font-bold text-emerald-800 mb-1">✓ {isZh ? "品牌语气坚持" : "Voice DO"}</div>
                <ul className="space-y-0.5 text-emerald-700">
                  {strategy.brandPositioning.voiceDo.map((v, i) => <li key={i}>• {v}</li>)}
                </ul>
              </div>
              <div className="p-2.5 rounded-xl bg-rose-50/60">
                <div className="font-bold text-rose-700 mb-1">✕ {isZh ? "严格禁用" : "Voice DON'T"}</div>
                <ul className="space-y-0.5 text-rose-600">
                  {strategy.brandPositioning.voiceDont.map((v, i) => <li key={i}>• {v}</li>)}
                </ul>
              </div>
            </div>
          </section>

          {/* 1D. Growth Strategy */}
          <section className="glass-card rounded-[24px] p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#5b5ce6]">
              <TrendingUp className="w-4 h-4" />
              <span>{isZh ? "④ 选品支柱与全链路增长策略" : "4. Product Pillars & Growth Strategy"}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {strategy.growthStrategy.contentPillars.map((cp, i) => (
                <div key={i} className="p-3 rounded-2xl bg-white/90 border border-indigo-100">
                  <div className="flex items-center justify-between font-bold text-[#171923]">
                    <span>{cp.name}</span>
                    <span className="text-[11px] font-mono text-[#5b5ce6]">{cp.share}</span>
                  </div>
                  <p className="text-[11px] text-[#5f6678] mt-1">{cp.angle}</p>
                </div>
              ))}
            </div>
            <div className="space-y-2 text-xs pt-1">
              <div className="p-2.5 rounded-xl bg-white/80 border border-indigo-50">
                <span className="font-semibold text-[#171923]">{isZh ? "定价策略：" : "Pricing: "}</span>
                <span className="text-[#4b5563]">{strategy.growthStrategy.pricingStrategy}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/80 border border-indigo-50">
                <span className="font-semibold text-[#171923]">{isZh ? "SEO 获客：" : "SEO Plan: "}</span>
                <span className="text-[#4b5563]">{strategy.growthStrategy.seoPlan}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/80 border border-indigo-50">
                <span className="font-semibold text-[#171923]">{isZh ? "Meta 测款：" : "Paid Ads: "}</span>
                <span className="text-[#4b5563]">{strategy.growthStrategy.paidAdsPlan}</span>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
