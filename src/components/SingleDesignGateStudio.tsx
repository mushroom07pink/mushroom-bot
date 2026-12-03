"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Lightbulb,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { ImageGenProgressBar, useImageGenProgress } from "@/components/ImageGenProgress";
import type { WorkspaceState } from "@/lib/types";

interface CuratedConcept {
  id: string;
  pillar: string;
  title: string;
  headlineText: string;
  conceptZh: string;
  artMedium: string;
  recommendedTrack: "dark" | "light";
  heroColor: string;
  structuredPrompt: string;
}

interface CandidateResult {
  id: string;
  filename: string;
  imageUrl: string;
  prompt: string;
  garmentTrack: "dark" | "light";
  rubric: {
    totalScore: number;
    passed: boolean;
    dimensions: { name: string; score: number; max: number; note: string }[];
    verdict: string;
    suggestedTitle: string;
    suggestedPillar: string;
  };
}

interface Props {
  lang: Lang;
  state: WorkspaceState;
  onStateReplaced: (next: WorkspaceState, toastMsg: string) => void;
  onToast: (msg: string) => void;
}

export function SingleDesignGateStudio({ lang, state, onStateReplaced, onToast }: Props) {
  const isZh = lang === "zh";
  const [nicheLabel, setNicheLabel] = useState("");
  const [concepts, setConcepts] = useState<CuratedConcept[]>([]);
  const [ideating, setIdeating] = useState(false);
  const [selectedConceptId, setSelectedConceptId] = useState<string>("");

  const [selectedPillar, setSelectedPillar] = useState("Signature");
  const [garmentTrack, setGarmentTrack] = useState<"dark" | "light">("dark");
  const [prompt, setPrompt] = useState("");
  const [titleHint, setTitleHint] = useState("");

  const [generating, setGenerating] = useState(false);
  const designProg = useImageGenProgress(generating, 55, isZh);
  const [approving, setApproving] = useState(false);
  const [candidate, setCandidate] = useState<CandidateResult | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const applyConcept = useCallback((c: CuratedConcept) => {
    setSelectedConceptId(c.id);
    setSelectedPillar(c.pillar);
    setGarmentTrack(c.recommendedTrack === "light" ? "light" : "dark");
    setPrompt(c.structuredPrompt);
    setTitleHint(c.title);
    setCandidate(null);
  }, []);

  const handleIdeate = useCallback(
    async (silent = false) => {
      setIdeating(true);
      try {
        const res = await fetch("/api/designs/ideate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ brandId: state.activeBrandId, count: 6 }),
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data.concepts) && data.concepts.length) {
          setNicheLabel(data.nicheLabel || state.brandSettings.brandName);
          setConcepts(data.concepts);
          applyConcept(data.concepts[0]);
          if (!silent) {
            onToast(
              isZh
                ? `已根据 Step 1 品牌定位与调研自动策划 ${data.concepts.length} 个单款设计思路与结构化提示词！`
                : `Curated ${data.concepts.length} brand-aligned design concepts!`
            );
          }
        }
      } finally {
        setIdeating(false);
      }
    },
    [applyConcept, isZh, onToast, state.activeBrandId, state.brandSettings.brandName]
  );

  // Auto-generate curated concepts on load so the customer NEVER faces an empty prompt box!
  useEffect(() => {
    handleIdeate(true);
  }, [handleIdeate]);

  const handleGenerateOne = async () => {
    if (!prompt.trim()) {
      onToast(isZh ? "请先点选上方任意 1 个 AI 设计思路卡片" : "Select a design concept card above first");
      return;
    }
    setGenerating(true);
    setCandidate(null);
    try {
      const res = await fetch("/api/designs/generate-one", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          garmentTrack,
          pillar: selectedPillar,
          title: titleHint,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || "生成失败");
        return;
      }
      setCandidate(data.candidate);
      setEditTitle(titleHint || data.candidate?.rubric?.suggestedTitle || "Editorial Graphic Tee");
      const score = data.candidate?.rubric?.totalScore ?? 0;
      onToast(
        score >= 85
          ? isZh
            ? `单图精做完成！100 分质检得分 ${score}/100（通过门禁），确认无误即可点「审核通过入库」！`
            : `Passed rubric (${score}/100)! Ready to admit.`
          : isZh
          ? `单图评分 ${score}/100 未达 85 分门禁，已自动拦截，可换个思路或点重抽！`
          : `Score ${score}/100 below 85 threshold — blocked from catalog.`
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleApprove = async () => {
    if (!candidate) return;
    setApproving(true);
    try {
      const res = await fetch("/api/designs/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: candidate.imageUrl,
          title: editTitle || candidate.rubric.suggestedTitle,
          pillar: selectedPillar,
          score: candidate.rubric.totalScore,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || "入库失败");
        return;
      }
      if (data.state) {
        onStateReplaced(
          data.state,
          isZh
            ? `✅ 「${editTitle}」已通过审核并套进全部空白母版，正式显示在下方图库！`
            : `Approved and added to Design Library!`
        );
      }
      setCandidate(null);
    } finally {
      setApproving(false);
    }
  };

  const selectedConcept = concepts.find((c) => c.id === selectedConceptId);

  return (
    <section className="glass-card rounded-[24px] p-5 space-y-4 border border-indigo-200/80">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-indigo-50 text-[#5b5ce6]">
              <ShieldCheck className="w-3.5 h-3.5" />
              {isZh
                ? "AI 自动策展思路 → 自动编 DesignGPT v2 提示词 → 一对一单图精做 → 100 分审核门禁"
                : "AI Concepts → Auto Prompt → 1-to-1 Render → ≥85/100 Audit Gate"}
            </span>
            {nicheLabel && (
              <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                {isZh ? `已继承 Step 1 定位：${nicheLabel.slice(0, 32)}` : `Synced: ${nicheLabel.slice(0, 32)}`}
              </span>
            )}
          </div>
          <h3 className="text-sm font-bold text-[#171923] mt-1.5">
            {isZh
              ? "你不需要自己写提示词！点选下方任意 1 张 AI 策划的设计思路卡片，直接生成单图并交给 100 分质检审核"
              : "Zero manual prompt writing: pick 1 curated concept card below, generate 1 artwork, and pass the ≥85/100 audit gate"}
          </h3>
        </div>

        <button
          type="button"
          disabled={ideating}
          onClick={() => handleIdeate(false)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-indigo-200 text-xs font-semibold text-[#5b5ce6] hover:bg-indigo-50 cursor-pointer disabled:opacity-50"
        >
          {ideating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          {ideating
            ? isZh
              ? "正在根据品牌定位策划新思路..."
              : "Curating concepts..."
            : isZh
            ? "换一批 AI 设计思路"
            : "Refresh AI Concepts"}
        </button>
      </div>

      {/* Step 3A: Auto-Curated Design Concept Cards (Zero Typing!) */}
      {ideating && !concepts.length ? (
        <div className="p-8 rounded-2xl bg-white/80 border border-indigo-100 text-center text-xs text-[#5f6678]">
          <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#5b5ce6] mb-2" />
          {isZh
            ? "正在读取 Step 1 品牌定位与对标调研，自动生成 6 个错开画风的单款设计思路与结构化提示词..."
            : "Curating brand-aligned single-SKU design concepts..."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {concepts.map((c) => {
            const active = c.id === selectedConceptId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => applyConcept(c)}
                className={`p-3.5 rounded-2xl border text-left transition cursor-pointer space-y-1.5 ${
                  active
                    ? "bg-indigo-50/90 border-[#5b5ce6] shadow-xs ring-1 ring-[#5b5ce6]/30"
                    : "bg-white/90 border-indigo-100 hover:border-indigo-300"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 text-[10px]">
                  <span className="font-bold px-2 py-0.5 rounded-full bg-white border border-indigo-100 text-[#5b5ce6]">
                    {c.pillar}
                  </span>
                  <span className="font-mono text-[#7b849b] truncate">{c.artMedium}</span>
                </div>
                <div className="font-bold text-xs text-[#171923] flex items-center gap-1.5">
                  <Lightbulb className={`w-3.5 h-3.5 shrink-0 ${active ? "text-[#5b5ce6]" : "text-amber-500"}`} />
                  <span className="truncate">{c.title}</span>
                </div>
                <div className="text-[11px] font-mono text-[#5b5ce6] truncate">
                  &ldquo;{c.headlineText}&rdquo;
                </div>
                <p className="text-[11px] text-[#5f6678] leading-snug line-clamp-2">{c.conceptZh}</p>
                <div className="flex items-center justify-between text-[10px] pt-0.5 text-[#7b849b]">
                  <span>
                    {isZh ? "推荐本命色：" : "Hero: "}
                    <strong className="text-[#171923]">{c.heroColor}</strong>
                  </span>
                  <span>{c.recommendedTrack === "dark" ? (isZh ? "深色轨道" : "Dark Track") : isZh ? "浅色轨道" : "Light Track"}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Step 3B: Selected Concept Action Bar + Optional Advanced Prompt Tweaker */}
      {selectedConcept && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50/70 to-white border border-indigo-100 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="font-bold text-[#171923]">
                {isZh ? `当前已选单款：「${selectedConcept.title}」` : `Selected: "${selectedConcept.title}"`}
                <span className="ml-2 text-[11px] font-normal text-[#5b5ce6]">
                  ({selectedConcept.artMedium} · {selectedConcept.heroColor})
                </span>
              </div>
              <div className="text-[11px] text-[#5f6678]">
                {isZh
                  ? "已自动编译 DesignGPT v2 结构化英文提示词（0 品牌名、纯色平印、高对比），直接点右侧按钮生成这 1 张图即可。"
                  : "Auto-compiled DesignGPT v2 structured prompt ready — click to render & audit this single design."}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setGarmentTrack(garmentTrack === "dark" ? "light" : "dark")}
                className="px-3 py-2 rounded-full bg-white border border-indigo-200 text-[11px] font-semibold text-[#2d3345] cursor-pointer"
              >
                {garmentTrack === "dark" ? (isZh ? "深色底衫（米白墨）" : "Dark Tee Track") : isZh ? "浅色底衫（深咖墨）" : "Light Tee Track"}
              </button>

              <button
                type="button"
                disabled={generating}
                onClick={handleGenerateOne}
                className="btn-gradient inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {generating
                  ? isZh
                    ? `单图精做 + 100分审核中 · ${designProg.pct}%`
                    : `Rendering & Auditing · ${designProg.pct}%`
                  : isZh
                  ? "生成这 1 张图并提交 100 分评分审核"
                  : "Generate This 1 Artwork & Audit"}
              </button>
            </div>
          </div>

          {generating && (
            <ImageGenProgressBar
              pct={designProg.pct}
              stage={designProg.stage}
              elapsedSec={designProg.elapsedSec}
            />
          )}

          <details className="text-[11px] text-[#5f6678]">
            <summary className="cursor-pointer font-medium hover:text-[#5b5ce6] select-none">
              {isZh ? "查看 / 微调 AI 自动编译的结构化提示词（可选）" : "Inspect / edit auto-compiled prompt (Optional)"}
            </summary>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="mt-2 w-full p-3 rounded-xl bg-white border border-indigo-100 font-mono text-[11px] text-[#171923]"
            />
          </details>
        </div>
      )}

      {/* Step 3C: Candidate Staging & 100-Point Rubric Audit Gate */}
      {candidate && (
        <div className="p-4 rounded-2xl bg-white border border-indigo-200 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-4 rounded-2xl overflow-hidden border border-indigo-100 bg-[#111]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={candidate.imageUrl} alt="Candidate artwork" className="w-full aspect-square object-contain" />
          </div>

          <div className="md:col-span-8 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {candidate.rubric.passed ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    {candidate.rubric.totalScore}/100 · {isZh ? "通过 85 分审核门禁" : "PASSED"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-50 text-rose-600 font-bold">
                    <XCircle className="w-4 h-4" />
                    {candidate.rubric.totalScore}/100 · {isZh ? "未达 85 分门禁（禁止入库）" : "REJECTED (<85)"}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setCandidate(null)}
                className="text-[11px] text-[#7b849b] hover:text-rose-600 cursor-pointer"
              >
                {isZh ? "丢弃候选图" : "Discard"}
              </button>
            </div>

            <p className="text-[#2d3345] font-medium">{candidate.rubric.verdict}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {candidate.rubric.dimensions.map((d, idx) => (
                <div key={idx} className="p-2 rounded-xl bg-[#f7f8fd] border border-indigo-50 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#171923] truncate">{d.name}</div>
                    <div className="text-[10px] text-[#5f6678] truncate">{d.note}</div>
                  </div>
                  <span className="font-mono font-bold text-[#5b5ce6] shrink-0">
                    {d.score}/{d.max}
                  </span>
                </div>
              ))}
            </div>

            {candidate.rubric.passed ? (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="English Product Title"
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-indigo-200 bg-white font-medium"
                />
                <button
                  type="button"
                  disabled={approving}
                  onClick={handleApprove}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                >
                  {approving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  {approving
                    ? isZh
                      ? "正在去底并套图入库..."
                      : "Admitting..."
                    : isZh
                    ? "审核通过 · 正式显示到下方商品图库"
                    : "Approve & Add to Library"}
                </button>
              </div>
            ) : (
              <div className="text-[11px] text-rose-600 bg-rose-50/70 p-2.5 rounded-xl">
                {isZh
                  ? "未通过 85 分门禁的图片不会进入下方商品图库。可以直接点「生成这 1 张图」重抽，或换一张思路卡片。"
                  : "Designs below 85/100 are blocked from the catalog. Retry or select another concept."}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
