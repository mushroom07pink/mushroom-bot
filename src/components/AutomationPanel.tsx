"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Loader2,
  Rocket,
  Sparkles,
  Wand2,
} from "lucide-react";
import type { Lang } from "@/lib/i18n";
import type { WorkspaceState } from "@/lib/types";
import type { AutomationIdea } from "@/app/api/automation/route";

interface Props {
  lang: Lang;
  state: WorkspaceState;
  onStateReplaced: (next: WorkspaceState, msg: string) => void;
  onGoToDesigns: () => void;
}

const NICHE_EXAMPLES = [
  {
    labelZh: "高尔夫轻幽默",
    labelEn: "Golf Humor",
    niche: "Golf & Weekend Course Humor",
    theme: "Sunday Tee Time & Wildlife",
    vibe: "美式复古插画感、高尔夫球场轻幽默、日常可穿不土气",
    redlines: "不要廉价霓虹色；不要硬边实心大黑块；不要烂大街老土标语",
  },
  {
    labelZh: "宠物 / 铲屎官",
    labelEn: "Pet Lovers",
    niche: "Dog & Cat Owner Lifestyle",
    theme: "Cozy Walks & Pet Parents",
    vibe: "温暖治愈、极简手绘或复古版画风、适合作为送礼爆款",
    redlines: "不要杂乱多色渐变；不要低清照片直印；保持边缘干净易抠图",
  },
  {
    labelZh: "户外露营 / 徒步",
    labelEn: "Outdoor & Camp",
    niche: "National Parks & Camp Coffee",
    theme: "Mountain Mornings",
    vibe: "国家公园博物图鉴风、大地色系、重磅做旧棉质复古感",
    redlines: "不要花哨荧光色；不要超过 3 种主色；避免复杂背景框",
  },
  {
    labelZh: "咖啡 / 慢生活",
    labelEn: "Coffee & Slow Living",
    niche: "Artisan Coffee & Slow Mornings",
    theme: "Espresso Rituals",
    vibe: "极简杂志活版排版、法式/日系咖啡馆氛围、克制高级感",
    redlines: "不要卡通表情包；不要大面积色块遮挡棉布质感",
  },
];

export function AutomationPanel({ lang, state, onStateReplaced, onGoToDesigns }: Props) {
  const [niche, setNiche] = useState(NICHE_EXAMPLES[0].niche);
  const [theme, setTheme] = useState(NICHE_EXAMPLES[0].theme);
  const [vibe, setVibe] = useState(NICHE_EXAMPLES[0].vibe);
  const [redlines, setRedlines] = useState(NICHE_EXAMPLES[0].redlines);
  const [geminiKey, setGeminiKey] = useState("");
  const [ideas, setIdeas] = useState<AutomationIdea[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loadingResearch, setLoadingResearch] = useState(false);
  const [loadingRender, setLoadingRender] = useState(false);
  const [loadingExport, setLoadingExport] = useState(false);

  const isZh = lang === "zh";

  const applyExample = (ex: (typeof NICHE_EXAMPLES)[number]) => {
    setNiche(ex.niche);
    setTheme(ex.theme);
    setVibe(ex.vibe);
    setRedlines(ex.redlines);
  };

  const handleResearch = async () => {
    setLoadingResearch(true);
    try {
      const res = await fetch("/api/automation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "research",
          niche,
          theme,
          vibe,
          redlines,
          count: 6,
          geminiKey,
        }),
      });
      const data = await res.json();
      if (data.ideas) setIdeas(data.ideas);
    } finally {
      setLoadingResearch(false);
    }
  };

  const handleBatchRender = async () => {
    if (!ideas.length) return;
    setLoadingRender(true);
    try {
      const res = await fetch("/api/automation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "render_batch",
          ideas,
          inkLight: state.brandInkLight,
          inkDark: state.brandInkDark,
        }),
      });
      const data = await res.json();
      if (data.state) {
        onStateReplaced(
          data.state,
          isZh
            ? `已批量生成 ${data.created} 款 1080×1080 透明底设计并套进你的实拍图！`
            : `Rendered ${data.created} designs & applied to your mapped mockups!`
        );
        onGoToDesigns();
      }
    } finally {
      setLoadingRender(false);
    }
  };

  const handleExportMarketing = async () => {
    setLoadingExport(true);
    try {
      const res = await fetch("/api/automation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "export_marketing" }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `mushroom-bot-marketing-pack-${Date.now()}.zip`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } finally {
      setLoadingExport(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Overview: 5-Step Universal POD Brand SOP */}
      <section className="glass-card rounded-[24px] p-5 space-y-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5b5ce6] bg-indigo-50 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" />
            {isZh ? "通用 POD 品牌自动化方法论 · 适用任何细分赛道" : "Universal POD Brand Automation SOP · Works for Any Niche"}
          </span>
          <h2 className="text-base font-bold text-[#171923] mt-2">
            {isZh
              ? "5 步跑通「选品 → 出图 → 套实拍 → 上架 → 引流」全自动闭环"
              : "5-Step End-to-End POD Workflow: Niche → Ideas → Designs → Store → Ads"}
          </h2>
          <p className="text-xs text-[#5f6678] mt-1 leading-relaxed">
            {isZh
              ? "不管你卖高尔夫、宠物、户外露营还是咖啡文化，只要按下面 5 步走，每周 30 分钟就能稳定产出成体系的高转化新品，不再靠拍脑袋乱传图。"
              : "No matter your niche (golf, pets, outdoor, coffee, fitness), follow these 5 structured steps to launch cohesive, high-converting weekly drops in 30 minutes."}
          </p>
        </div>

        {/* Visual 5-Step Flow Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-[11px]">
          {[
            { n: "STEP 1", zh: "定赛道与红线", en: "Define Niche & Rules", subZh: "确定 4 大选品支柱配比", subEn: "Set 4-pillar mix" },
            { n: "STEP 2", zh: "AI 批量选题", en: "AI Batch Ideation", subZh: "生成标题+文案+绘画词", subEn: "Titles, copy & prompts" },
            { n: "STEP 3", zh: "出图并套实拍", en: "Render / Drop Art", subZh: "排版直出或生图拖入", subEn: "Typo or AI artwork" },
            { n: "STEP 4", zh: "一键同步店铺", en: "Sync Store", subZh: "推 Printify + Shopify", subEn: "Printify + Shopify" },
            { n: "STEP 5", zh: "导出引流素材", en: "Export Marketing", subZh: "2:3 Pin 图 + 广告表", subEn: "Pins + Ad Copy CSV" },
          ].map((s) => (
            <div key={s.n} className="p-3 rounded-2xl bg-white/80 border border-indigo-100/80">
              <div className="font-mono text-[10px] font-bold text-[#5b5ce6]">{s.n}</div>
              <div className="font-semibold text-[#171923] mt-0.5">{isZh ? s.zh : s.en}</div>
              <div className="text-[#5f6678] mt-0.5">{isZh ? s.subZh : s.subEn}</div>
            </div>
          ))}
        </div>
      </section>

      {/* STEP 1 & STEP 2: Define Your Niche + AI Batch Ideation */}
      <section className="glass-card rounded-[24px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#171923]">
              {isZh ? "第一步 & 第二步：填写你的细分赛道，一键生成 4 大支柱选题" : "Step 1 & 2: Define Your Niche & Generate 4-Pillar Weekly Batch"}
            </h3>
            <p className="text-xs text-[#5f6678] mt-0.5">
              {isZh
                ? "系统会自动按「30% 身份认同 + 30% 圈内轻幽默 + 25% 生活方式 + 15% 送礼爆款」配比出题，保证店铺款式结构健康。"
                : "Balances your drop across 30% Identity, 30% Insider Wit, 25% Lifestyle, and 15% Giftable angles."}
            </p>
          </div>
          {/* Quick Niche Example Switchers */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-[#5f6678]">{isZh ? "快速填入示例：" : "Try niche:"}</span>
            {NICHE_EXAMPLES.map((ex) => (
              <button
                key={ex.niche}
                type="button"
                onClick={() => applyExample(ex)}
                className="px-2.5 py-1 rounded-full bg-white/90 border border-indigo-100 hover:border-[#5b5ce6] text-[#2d3345] font-medium cursor-pointer"
              >
                {isZh ? ex.labelZh : ex.labelEn}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
          <div>
            <label className="block font-semibold text-[#171923] mb-1">
              {isZh ? "1. 你的细分赛道 (Niche)" : "1. Your Target Niche"}
            </label>
            <input
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="例如：Golf Humor / Dog Moms / Camp Coffee"
              className="w-full px-3.5 py-2 rounded-xl border border-indigo-100 bg-white/90"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#171923] mb-1">
              {isZh ? "2. 本周上新主题 (Weekly Theme)" : "2. Weekly Drop Theme"}
            </label>
            <input
              type="text"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="例如：Father's Day / Autumn Weekend"
              className="w-full px-3.5 py-2 rounded-xl border border-indigo-100 bg-white/90"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#171923] mb-1">
              {isZh ? "3. 品牌调性与目标受众 (Vibe)" : "3. Brand Vibe & Audience"}
            </label>
            <input
              type="text"
              value={vibe}
              onChange={(e) => setVibe(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-indigo-100 bg-white/90"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#171923] mb-1">
              {isZh ? "4. 审美红线 / 绝对禁区 (Redlines)" : "4. Aesthetic Redlines (Never Do)"}
            </label>
            <input
              type="text"
              value={redlines}
              onChange={(e) => setRedlines(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-indigo-100 bg-white/90"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold text-[#171923] mb-1">
              {isZh
                ? "5. Gemini API Key（选填：填入后由 AI 按你的赛道实时生成；留空可直接用通用框架试跑）"
                : "5. Gemini API Key (Optional — leave blank to preview with universal framework)"}
            </label>
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="AIzaSy... (可选)"
              className="w-full px-3.5 py-2 rounded-xl border border-indigo-100 bg-white/90 font-mono"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleResearch}
          disabled={loadingResearch}
          className="btn-gradient inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-50"
        >
          {loadingResearch ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {isZh ? "生成本周 6 款结构化选题方案" : "Generate 6 Structured Product Ideas"}
        </button>
      </section>

      {/* STEP 3: Generated Ideas + Two Clear Paths (Batch Typography Render OR Copy AI Art Prompt) */}
      {ideas.length > 0 && (
        <section className="space-y-4">
          <div className="glass-card rounded-[24px] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-[#171923]">
                {isZh ? "第三步：两种方式批量出图并套入实拍 Mockup" : "Step 3: Turn Ideas into Designs (2 Ways)"}
              </h3>
              <p className="text-xs text-[#5f6678] mt-1">
                {isZh
                  ? "方式 A（零成本极速）：直接点右侧按钮，一键把这 6 款渲染成极简活版透明底 PNG 并自动套进实拍图；方式 B（复杂插画）：复制下方每张卡片的「AI 绘画提示词」去生图，再拖进「设计图库」自动去背套实拍。"
                  : "Option A: Click the button to auto-render crisp typography PNGs onto your mockups. Option B: Copy each card's AI Art Prompt for Midjourney/Gemini, then drop into Designs."}
              </p>
            </div>
            <button
              type="button"
              onClick={handleBatchRender}
              disabled={loadingRender}
              className="shrink-0 btn-gradient inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {loadingRender ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              {isZh ? `方式 A：一键批量出图并套实拍 (${ideas.length} 款)` : `Auto-Render ${ideas.length} Designs`}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {ideas.map((it) => (
              <div key={it.id} className="glass-card rounded-[20px] p-4 space-y-2.5 text-xs flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-indigo-50 text-[#5b5ce6] font-semibold">
                      {it.pillar}
                    </span>
                    <span className="font-mono text-[10px] text-[#7b849b]">{it.id}</span>
                  </div>
                  <div className="text-sm font-bold text-[#171923]">{it.title}</div>
                  <div className="p-2.5 rounded-xl bg-white/90 border border-indigo-100/80 font-mono text-[11px] text-[#2d3345]">
                    <div>{it.headline}</div>
                    <div className="text-[10px] text-[#7b849b] mt-0.5">{it.subtitle}</div>
                  </div>
                  <div className="text-[11px] text-[#5f6678]">
                    <strong className="text-[#171923]">{isZh ? "广告钩子：" : "Ad Hook: "}</strong>
                    {it.fb_hook}
                  </div>
                </div>

                {/* Copy AI Art Prompt Button */}
                <div className="pt-2 border-t border-indigo-100/60">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(it.art_prompt);
                      setCopiedId(it.id);
                      setTimeout(() => setCopiedId(null), 1800);
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-white/90 border border-indigo-100 hover:border-[#5b5ce6] text-[11px] font-medium text-[#5b5ce6] cursor-pointer"
                  >
                    {copiedId === it.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> {isZh ? "已复制 AI 绘画提示词" : "Prompt Copied"}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> {isZh ? "复制 AI 绘画提示词 (方式 B)" : "Copy AI Art Prompt"}
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* STEP 4 & STEP 5: Store Sync & Marketing Pack Export */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="glass-card rounded-[24px] p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="font-mono text-[10px] font-bold text-[#5b5ce6]">STEP 4</div>
            <h3 className="text-sm font-bold text-[#171923] mt-1">
              {isZh ? "第四步：回到设计图库审图，一键同步 Printify & Shopify" : "Step 4: QA Review & One-Click Store Sync"}
            </h3>
            <p className="text-xs text-[#5f6678] mt-1.5 leading-relaxed">
              {isZh
                ? "所有生成的款式和拖入的插画都会汇集在「设计图库」。点「审图拼图」一眼检查全部颜色效果，再点「一键同步上架」，自动按你的分尺码定价和运费模板推送到店铺。"
                : "Review all designs via Contact Sheet in Design Vault, then sync directly to Printify & Shopify using your saved brand defaults."}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToDesigns}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-white/90 border border-indigo-200 text-xs font-semibold text-[#171923] hover:bg-white cursor-pointer"
          >
            <Rocket className="w-3.5 h-3.5 text-[#5b5ce6]" />
            {isZh ? "前往「设计图库」审图与上架" : "Open Design Vault"}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>

        <section className="glass-card rounded-[24px] p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="font-mono text-[10px] font-bold text-[#5b5ce6]">STEP 5</div>
            <h3 className="text-sm font-bold text-[#171923] mt-1">
              {isZh ? "第五步：一键导出 Pinterest + Meta 广告引流包" : "Step 5: Export Pinterest + Meta Marketing Pack"}
            </h3>
            <p className="text-xs text-[#5f6678] mt-1.5 leading-relaxed">
              {isZh
                ? "自动把当前图库里的实拍图做成 1000×1500（2:3 竖版）Pinterest 专属 Pin 图，同时打包导出 Pinterest 自动错峰排期表 CSV 与 Meta 广告 3 钩子文案表（带 UTM 追踪链接）。"
                : "Exports 1000×1500 (2:3) Pinterest Pin images, a staggered Pinterest bulk schedule CSV, and a 3-hook Meta Ads CSV with UTM links."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportMarketing}
            disabled={loadingExport}
            className="btn-gradient inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {loadingExport ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            {isZh ? "下载完整引流素材包 ZIP" : "Download Marketing Pack ZIP"}
          </button>
        </section>
      </div>
    </div>
  );
}
