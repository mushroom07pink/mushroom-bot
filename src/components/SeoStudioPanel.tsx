"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Video,
  X,
} from "lucide-react";
import type { Lang } from "@/lib/i18n";

interface SeoBrand {
  id: string;
  name: string;
  sitemapUrl?: string;
}

interface QaCheck {
  key: string;
  label: string;
  pass: boolean;
  detail: string;
}

interface SeoJob {
  id: string;
  brandId?: string;
  topic?: string;
  keywords?: string;
  status?: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  shopifyUrl?: string | null;
  createdAt?: string;
  qa?: { passed: number; total: number; checks: QaCheck[] } | null;
}

interface Props {
  lang: Lang;
  onToast: (msg: string) => void;
}

export function SeoStudioPanel({ lang, onToast }: Props) {
  const isZh = lang === "zh";
  const [online, setOnline] = useState<boolean>(false);
  const [engineUrl, setEngineUrl] = useState<string>("http://localhost:5000");
  const [brands, setBrands] = useState<SeoBrand[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<string>("");
  const [jobs, setJobs] = useState<SeoJob[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Funnel Planner & Batch Creator
  const [nicheInput, setNicheInput] = useState<string>("Heavyweight Graphic Tees");
  const [batchText, setBatchText] = useState<string>("");
  const [submittingBatch, setSubmittingBatch] = useState<boolean>(false);
  const [busyJobId, setBusyJobId] = useState<string | null>(null);

  // New Brand inline form
  const [showNewBrand, setShowNewBrand] = useState(false);
  const [newBrandName, setNewBrandName] = useState("");
  const [newBrandSitemap, setNewBrandSitemap] = useState("");

  // Repurpose output modal
  const [repurposeModal, setRepurposeModal] = useState<{ title: string; text: string } | null>(null);
  const repurposeRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = repurposeRef.current;
    if (!d) return;
    if (repurposeModal && !d.open) d.showModal();
    if (!repurposeModal && d.open) d.close();
  }, [repurposeModal]);

  const loadSeoState = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/seo");
      const data = await res.json();
      setOnline(Boolean(data.online));
      setEngineUrl(data.engineUrl || "http://localhost:5000");
      setBrands(data.brands || []);
      setJobs(data.jobs || []);
      if (data.brands?.[0]?.id) {
        setSelectedBrandId((prev) => prev || data.brands[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSeoState();
  }, [loadSeoState]);

  const handlePlanFunnel = async () => {
    const res = await fetch("/api/seo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "plan_funnel", niche: nicheInput }),
    });
    const data = await res.json();
    if (Array.isArray(data.topics)) {
      const formatted = data.topics
        .map((t: { stage: string; topic: string; keywords: string }) => `${t.topic} | ${t.keywords}`)
        .join("\n");
      setBatchText(formatted);
      onToast(isZh ? "已按 TOFU / MOFU / BOFU 漏斗生成 6 篇选题" : "Generated 6 TOFU/MOFU/BOFU SEO topics");
    }
  };

  const handleCreateBatch = async (autoGenerate: boolean) => {
    const lines = batchText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length || !selectedBrandId) {
      onToast(isZh ? "请先选择品牌并填入至少 1 条选题" : "Select a brand and enter at least 1 topic");
      return;
    }

    const topics = lines.slice(0, 20).map((line) => {
      const [topic, keywords] = line.split("|").map((s) => s.trim());
      return { topic, keywords: keywords || topic };
    });

    setSubmittingBatch(true);
    try {
      const res = await fetch("/api/seo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_batch",
          brandId: selectedBrandId,
          topics,
          autoGenerate,
        }),
      });
      if (res.ok) {
        setBatchText("");
        onToast(
          isZh
            ? `已向 seo-writer 提交 ${topics.length} 篇 SEO 任务${autoGenerate ? "并启动生成" : ""}`
            : `Submitted ${topics.length} SEO topic(s) to seo-writer`
        );
        await loadSeoState();
      } else {
        onToast(isZh ? "提交失败，请检查 seo-writer 引擎状态" : "Batch submission failed");
      }
    } finally {
      setSubmittingBatch(false);
    }
  };

  const handleCreateBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrandName.trim()) return;
    const res = await fetch("/api/seo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_brand",
        name: newBrandName.trim(),
        sitemapUrl: newBrandSitemap.trim(),
      }),
    });
    if (res.ok) {
      setShowNewBrand(false);
      setNewBrandName("");
      setNewBrandSitemap("");
      onToast(isZh ? "已在 seo-writer 创建新品牌" : "Brand created in seo-writer");
      await loadSeoState();
    }
  };

  const handleJobAction = async (
    jobId: string,
    action: "generate_job" | "publish_shopify" | "repurpose",
    channel?: "linkedin" | "youtube"
  ) => {
    setBusyJobId(jobId);
    try {
      const res = await fetch("/api/seo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, jobId, channel }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || "Action failed");
        return;
      }

      if (action === "generate_job") {
        onToast(isZh ? "已触发 SERP 调研 + 自动内链深度成文" : "Triggered SEO article generation");
        await loadSeoState();
      } else if (action === "publish_shopify") {
        onToast(isZh ? "已通过安全阀推送为 Shopify 博客草稿 (published: false)" : "Pushed to Shopify as Draft");
        await loadSeoState();
      } else if (action === "repurpose") {
        const text =
          data.content || data.post || data.script || data.text || JSON.stringify(data, null, 2);
        setRepurposeModal({
          title: channel === "youtube" ? "YouTube 口播脚本" : "LinkedIn / X 纯文本长文",
          text,
        });
      }
    } finally {
      setBusyJobId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Engine Status & 5-Step Universal SEO Growth Strip */}
      <section className="glass-card rounded-[24px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full ${
                  online ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${online ? "bg-emerald-500" : "bg-amber-500"}`} />
                {online
                  ? isZh
                    ? `seo-writer 引擎在线 (${engineUrl})`
                    : `seo-writer Online (${engineUrl})`
                  : isZh
                  ? "seo-writer 引擎未启动"
                  : "seo-writer Offline"}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5b5ce6] bg-indigo-50 px-3 py-1 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5" />
                {isZh ? "内置 7 项发布前 QA 门禁" : "7-Point Pre-Publish QA Gate"}
              </span>
            </div>
            <h2 className="text-base font-bold text-[#171923] mt-2">
              {isZh
                ? "独立站全自动 SEO 增长中心（支持多品牌矩阵 · Sitemap 自动内链 · 一键推 Shopify 草稿）"
                : "Automated Store SEO Growth Studio (Multi-Brand · Sitemap Internal Links · Shopify Drafts)"}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={engineUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/90 border border-indigo-100 text-xs font-medium text-[#171923] hover:bg-white"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#5b5ce6]" />
              {isZh ? "打开 seo-writer 控制台" : "Open seo-writer"}
            </a>
            <button
              type="button"
              onClick={loadSeoState}
              className="p-2 rounded-full bg-white/90 border border-indigo-100 hover:bg-white cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 text-[#5b5ce6] ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* 5 Universal SEO Steps */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-[11px]">
          {[
            { n: "STEP 1", zh: "6 维度全站审计", en: "6-Axis Site Audit", subZh: "robots/sitemap/Meta", subEn: "Sitemap & Meta check" },
            { n: "STEP 2", zh: "全漏斗选题规划", en: "Funnel Planning", subZh: "TOFU 45% · MOFU 30% · BOFU 25%", subEn: "TOFU / MOFU / BOFU" },
            { n: "STEP 3", zh: "SERP 竞品+内链成文", en: "SERP + Auto Links", subZh: "3-7 条唯一站内链接", subEn: "3-7 unique internal links" },
            { n: "STEP 4", zh: "7 项 QA 门禁质检", en: "7-Point QA Gate", subZh: "0 死链 · 0 AI 黑词", subEn: "0 404s · 0 AI clichés" },
            { n: "STEP 5", zh: "推草稿 & 跨平台分发", en: "Draft & Repurpose", subZh: "Shopify 草稿 + 社媒", subEn: "Shopify + LinkedIn/YT" },
          ].map((s) => (
            <div key={s.n} className="p-3 rounded-2xl bg-white/80 border border-indigo-100/80">
              <div className="font-mono text-[10px] font-bold text-[#5b5ce6]">{s.n}</div>
              <div className="font-semibold text-[#171923] mt-0.5">{isZh ? s.zh : s.en}</div>
              <div className="text-[#5f6678] mt-0.5">{isZh ? s.subZh : s.subEn}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Multi-Brand Selector + Funnel Topic Planner & Batch Submission */}
      <section className="glass-card rounded-[24px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="font-semibold text-[#171923]">{isZh ? "SEO 品牌工作区：" : "SEO Brand:"}</span>
            <select
              value={selectedBrandId}
              onChange={(e) => setSelectedBrandId(e.target.value)}
              className="px-3.5 py-1.5 rounded-full bg-white border border-indigo-100 font-semibold text-[#171923]"
            >
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowNewBrand((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-indigo-50 text-[#5b5ce6] font-semibold hover:bg-indigo-100 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {isZh ? "新建品牌" : "New Brand"}
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <input
              type="text"
              value={nicheInput}
              onChange={(e) => setNicheInput(e.target.value)}
              placeholder={isZh ? "输入你的细分赛道..." : "Enter your niche..."}
              className="px-3.5 py-1.5 rounded-full bg-white border border-indigo-100 w-52"
            />
            <button
              type="button"
              onClick={handlePlanFunnel}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-indigo-200 text-[#5b5ce6] font-semibold hover:bg-indigo-50 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isZh ? "生成 TOFU/MOFU/BOFU 选题" : "Plan Funnel Topics"}
            </button>
          </div>
        </div>

        {showNewBrand && (
          <form onSubmit={handleCreateBrand} className="p-4 rounded-2xl bg-white/90 border border-indigo-100 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <input
              required
              value={newBrandName}
              onChange={(e) => setNewBrandName(e.target.value)}
              placeholder={isZh ? "品牌名 e.g. Golf POD Store" : "Brand Name"}
              className="px-3 py-2 rounded-xl border border-indigo-100"
            />
            <input
              value={newBrandSitemap}
              onChange={(e) => setNewBrandSitemap(e.target.value)}
              placeholder="https://yourstore.com/sitemap.xml"
              className="px-3 py-2 rounded-xl border border-indigo-100 font-mono"
            />
            <button type="submit" className="btn-gradient rounded-xl font-semibold cursor-pointer">
              {isZh ? "创建并接入 Sitemap" : "Create SEO Brand"}
            </button>
          </form>
        )}

        <div className="space-y-2 text-xs">
          <label className="block font-semibold text-[#171923]">
            {isZh
              ? "批量 SEO 选题队列（每行 1 篇，格式：文章标题 | 主关键词，单次最多 20 篇）"
              : "Batch SEO Topics (1 per line: Topic Title | Target Keywords, max 20)"}
          </label>
          <textarea
            rows={4}
            value={batchText}
            onChange={(e) => setBatchText(e.target.value)}
            placeholder={
              isZh
                ? "例如：\nComfort Colors 1717 vs Bella Canvas 3001 | comfort colors 1717, heavyweight tee\nHow to Wash Garment-Dyed Cotton Tees | wash garment dyed shirt"
                : "Topic Title | primary keyword, secondary keyword"
            }
            className="w-full p-3.5 rounded-2xl border border-indigo-100 bg-white/90 font-mono text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={submittingBatch || !online}
            onClick={() => handleCreateBatch(true)}
            className="btn-gradient inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {submittingBatch ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {isZh ? "批量创建并自动生成深度长文" : "Create Batch & Auto-Generate"}
          </button>
          <button
            type="button"
            disabled={submittingBatch || !online}
            onClick={() => handleCreateBatch(false)}
            className="px-4 py-2.5 rounded-full bg-white/90 border border-indigo-100 text-xs font-semibold text-[#171923] hover:bg-white cursor-pointer disabled:opacity-50"
          >
            {isZh ? "仅加入队列（稍后生成）" : "Queue Only"}
          </button>
        </div>
      </section>

      {/* SEO Articles Table + 7-Point QA Gate + Shopify Draft & Repurpose Actions */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#171923]">
            {isZh ? `SEO 文章队列与 7 项 QA 质检 (${jobs.length})` : `SEO Articles & 7-Point QA Gate (${jobs.length})`}
          </h3>
          <span className="text-xs text-[#5f6678]">
            {isZh ? "强制以 Shopify 草稿 (published: false) 推送，人工预览后再上线" : "All Shopify pushes default to Draft (published: false)"}
          </span>
        </div>

        <div tabIndex={0} role="region" aria-label="SEO Jobs Table" className="mb-table-wrapper">
          <table className="mb-table">
            <thead>
              <tr>
                <th>{isZh ? "文章选题 / 关键词" : "Topic / Keywords"}</th>
                <th>{isZh ? "状态" : "Status"}</th>
                <th>{isZh ? "7 项 QA 门禁" : "7-Point QA Gate"}</th>
                <th>{isZh ? "一键操作" : "Actions"}</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => {
                const busy = busyJobId === job.id;
                return (
                  <tr key={job.id}>
                    <th>
                      <div className="font-semibold text-[#171923]">{job.topic || job.metaTitle || job.id}</div>
                      <div className="text-[11px] font-mono text-[#7b849b] truncate max-w-md">
                        {job.keywords || "—"}
                      </div>
                    </th>
                    <td data-label="Status">
                      <span
                        className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full ${
                          job.status === "completed"
                            ? "bg-emerald-50 text-emerald-700"
                            : job.status === "failed"
                            ? "bg-rose-50 text-rose-600"
                            : "bg-indigo-50 text-indigo-700"
                        }`}
                      >
                        {job.status || "queued"}
                      </span>
                    </td>
                    <td data-label="QA Gate">
                      {job.qa ? (
                        <div className="space-y-1">
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-0.5 rounded-full ${
                              job.qa.passed >= 6
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {job.qa.passed}/{job.qa.total} PASS
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-[#9ca3af]">—</span>
                      )}
                    </td>
                    <td data-label="Actions">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        {job.status !== "completed" ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleJobAction(job.id, "generate_job")}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-indigo-50 text-[#5b5ce6] font-semibold hover:bg-indigo-100 cursor-pointer"
                          >
                            {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                            {isZh ? "生成" : "Generate"}
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleJobAction(job.id, "publish_shopify")}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#5b5ce6] text-white font-semibold hover:bg-indigo-600 cursor-pointer"
                            >
                              {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                              {isZh ? "推 Shopify 草稿" : "Push Draft"}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleJobAction(job.id, "repurpose", "linkedin")}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-indigo-100 text-[#2d3345] hover:bg-indigo-50 cursor-pointer"
                            >
                              <FileText className="w-3 h-3 text-[#5b5ce6]" /> LinkedIn
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleJobAction(job.id, "repurpose", "youtube")}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-indigo-100 text-[#2d3345] hover:bg-indigo-50 cursor-pointer"
                            >
                              <Video className="w-3 h-3 text-[#5b5ce6]" /> YouTube
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!jobs.length && (
                <tr>
                  <td colSpan={4} className="text-center py-8 text-xs text-[#5f6678]">
                    {online
                      ? isZh
                        ? "当前暂无 SEO 文章任务，点击上方「生成 TOFU/MOFU/BOFU 选题」即可一键开跑！"
                        : "No SEO jobs yet — generate funnel topics above to start."
                      : isZh
                      ? "请先启动本地 seo-writer 服务（端口 5000）后再刷新。"
                      : "Start local seo-writer service on port 5000 and refresh."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Repurpose Preview Modal */}
      <dialog
        ref={repurposeRef}
        aria-labelledby="repurpose-title"
        onClose={() => setRepurposeModal(null)}
        {...({ closedby: "any" } as Record<string, string>)}
        className="w-[min(740px,92vw)]"
      >
        {repurposeModal && (
          <div className="flex flex-col max-h-[84vh]">
            <div className="px-6 py-4 border-b border-indigo-100 flex items-center justify-between bg-white">
              <h1 id="repurpose-title" className="text-base font-semibold">
                {repurposeModal.title}
              </h1>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(repurposeModal.text);
                    onToast(isZh ? "已复制到剪贴板" : "Copied to clipboard");
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-indigo-50 text-[#5b5ce6] text-xs font-semibold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> {isZh ? "复制全文" : "Copy"}
                </button>
                <form method="dialog">
                  <button type="submit" aria-label="Close" className="p-1.5 rounded-full hover:bg-indigo-50 cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
            <pre className="p-6 bg-[#f6f7fd] overflow-auto text-xs whitespace-pre-wrap font-sans leading-relaxed text-[#171923]">
              {repurposeModal.text}
            </pre>
          </div>
        )}
      </dialog>
    </div>
  );
}
