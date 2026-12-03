"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  Copy,
  Eye,
  ExternalLink,
  FileText,
  Image as ImageIcon,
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
import { ImageGenProgressBar, useImageGenProgress } from "@/components/ImageGenProgress";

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

interface ParsedBlogImage {
  url: string;
  alt_text?: string;
  caption?: string;
  placement?: string;
}

interface SeoJob {
  id: string;
  brandId?: string;
  topic?: string;
  keywords?: string;
  status?: string;
  action?: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  slug?: string | null;
  thumbnailUrl?: string | null;
  content?: string | null;
  parsedImages?: ParsedBlogImage[];
  shopifyUrl?: string | null;
  createdAt?: string;
  qa?: { passed: number; total: number; checks: QaCheck[] } | null;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|`[^`]+`|\*[^*]+\*)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(text.slice(lastIdx, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(<strong key={key++} className="font-semibold text-[#171923]">{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("[")) {
      const m = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (m) {
        const href = m[2];
        const isInternalAnchor = href.startsWith("#");
        nodes.push(
          <a
            key={key++}
            href={href}
            target={isInternalAnchor ? undefined : "_blank"}
            rel={isInternalAnchor ? undefined : "noreferrer"}
            className="text-[#5b5ce6] underline decoration-indigo-200 underline-offset-2 hover:text-indigo-700"
          >
            {m[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code key={key++} className="px-1.5 py-0.5 rounded bg-indigo-50 text-[#5b5ce6] text-[12px] font-mono">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(<em key={key++} className="italic">{token.slice(1, -1)}</em>);
    }
    lastIdx = match.index + token.length;
  }
  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }
  return nodes;
}

function ArticleMarkdownRenderer({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    // Standalone image: ![alt](url)
    const imgMatch = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const alt = imgMatch[1];
      const url = imgMatch[2];
      // Check if next non-empty line is an italic caption (*...*)
      let caption = "";
      if (i + 1 < lines.length && /^\*[^*].*\*$/.test(lines[i + 1].trim())) {
        caption = lines[i + 1].trim().slice(1, -1);
        i++;
      }
      blocks.push(
        <figure key={key++} className="my-5 rounded-2xl overflow-hidden border border-indigo-100 bg-white shadow-sm">
          <a href={url} target="_blank" rel="noreferrer" className="block bg-[#f6f7fd]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={alt} className="w-full max-h-[460px] object-contain mx-auto" />
          </a>
          {(caption || alt) && (
            <figcaption className="px-4 py-2.5 text-xs text-[#5f6678] border-t border-indigo-50 bg-white">
              <span className="font-medium text-[#2d3345]">{caption || alt}</span>
              {caption && alt && caption !== alt && (
                <span className="block text-[11px] text-[#7b849b] mt-0.5">Alt: {alt}</span>
              )}
            </figcaption>
          )}
        </figure>
      );
      i++;
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      if (level === 1) {
        blocks.push(<h1 key={key++} className="text-2xl font-bold text-[#171923] mt-6 mb-3">{renderInlineMarkdown(text)}</h1>);
      } else if (level === 2) {
        blocks.push(<h2 key={key++} className="text-xl font-bold text-[#171923] mt-6 mb-2.5 pt-2 border-t border-indigo-50">{renderInlineMarkdown(text)}</h2>);
      } else if (level === 3) {
        blocks.push(<h3 key={key++} className="text-base font-bold text-[#171923] mt-4 mb-2">{renderInlineMarkdown(text)}</h3>);
      } else {
        blocks.push(<h4 key={key++} className="text-sm font-bold text-[#2d3345] mt-3 mb-1.5">{renderInlineMarkdown(text)}</h4>);
      }
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(line)) {
      blocks.push(<hr key={key++} className="my-5 border-indigo-100" />);
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push(
        <blockquote key={key++} className="my-4 pl-4 py-2 border-l-4 border-[#5b5ce6] bg-indigo-50/50 rounded-r-xl text-sm text-[#2d3345] italic">
          {renderInlineMarkdown(quoteLines.join(" "))}
        </blockquote>
      );
      continue;
    }

    // Markdown Table
    if (line.startsWith("|") && i + 1 < lines.length && /^\|[\s:-]+\|/.test(lines[i + 1].trim())) {
      const headers = line.split("|").map((c) => c.trim()).filter(Boolean);
      i += 2; // skip header & separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(lines[i].trim().split("|").map((c) => c.trim()).filter(Boolean));
        i++;
      }
      blocks.push(
        <div key={key++} className="my-4 overflow-x-auto rounded-xl border border-indigo-100 bg-white">
          <table className="w-full text-xs text-left">
            <thead className="bg-indigo-50/70 text-[#171923] font-semibold">
              <tr>
                {headers.map((h, idx) => (
                  <th key={idx} className="px-3.5 py-2.5 border-b border-indigo-100">{renderInlineMarkdown(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-50">
              {rows.map((r, rIdx) => (
                <tr key={rIdx}>
                  {r.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3.5 py-2 text-[#2d3345]">{renderInlineMarkdown(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={key++} className="my-3 pl-5 list-disc space-y-1.5 text-sm text-[#2d3345] leading-relaxed">
          {items.map((it, idx) => (
            <li key={idx}>{renderInlineMarkdown(it)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol key={key++} className="my-3 pl-5 list-decimal space-y-1.5 text-sm text-[#2d3345] leading-relaxed">
          {items.map((it, idx) => (
            <li key={idx}>{renderInlineMarkdown(it)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Normal paragraph
    const paraLines: string[] = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|!\[|>|\||[-*+]\s|\d+\.\s|-{3,}|\*{3,})/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={key++} className="my-3 text-sm text-[#2d3345] leading-7">
        {renderInlineMarkdown(paraLines.join(" "))}
      </p>
    );
  }

  return <div className="space-y-1">{blocks}</div>;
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
  const seoPushProg = useImageGenProgress(busyJobId || submittingBatch, 18, isZh, "sync");

  // New Brand inline form
  const [showNewBrand, setShowNewBrand] = useState(false);
  const [newBrandName, setNewBrandName] = useState("");
  const [newBrandSitemap, setNewBrandSitemap] = useState("");

  // Repurpose output modal
  const [repurposeModal, setRepurposeModal] = useState<{ title: string; text: string } | null>(null);
  const repurposeRef = useRef<HTMLDialogElement>(null);

  // Full Article & Matched Photos Preview modal
  const [previewJob, setPreviewJob] = useState<SeoJob | null>(null);
  const [previewTab, setPreviewTab] = useState<"article" | "images" | "qa" | "markdown">("article");
  const previewRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = repurposeRef.current;
    if (!d) return;
    if (repurposeModal && !d.open) d.showModal();
    if (!repurposeModal && d.open) d.close();
  }, [repurposeModal]);

  useEffect(() => {
    const d = previewRef.current;
    if (!d) return;
    if (previewJob && !d.open) d.showModal();
    if (!previewJob && d.open) d.close();
  }, [previewJob]);

  const openArticlePreview = (job: SeoJob, tab: "article" | "images" | "qa" | "markdown" = "article") => {
    setPreviewTab(tab);
    setPreviewJob(job);
  };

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

      {/* Zero-Input Auto-Pilot SEO Card (Reads Step 1 Brand DNA & ICP Automatically) */}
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

          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isZh ? "已自动继承 Step 1 品牌 DNA · ICP · 关键词（无需手填）" : "Auto-synced with Step 1 Brand DNA & ICP"}
          </span>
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

        <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50/80 to-white border border-indigo-100 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs space-y-0.5">
            <div className="font-bold text-[#171923]">
              {isZh ? "全自动 SEO 增长模式（零手填）" : "Zero-Input SEO Autopilot"}
            </div>
            <p className="text-[#5f6678]">
              {isZh
                ? "系统已拥有完整的品牌定位、受众痛点、产品矩阵与 Sitemap 内链，直接点按钮即可自动按 TOFU/MOFU/BOFU 规划并生成新一轮 7/7 QA 深度图文。"
                : "Brand DNA, ICP, and Sitemap are already loaded. Click once to auto-plan and generate your next SEO batch."}
            </p>
          </div>
          <button
            type="button"
            disabled={submittingBatch || !online || !selectedBrandId}
            onClick={async () => {
              setSubmittingBatch(true);
              try {
                const stRes = await fetch("/api/strategy");
                const stData = await stRes.json();
                const autoNiche =
                  stData?.strategy?.niche ||
                  brands.find((b) => b.id === selectedBrandId)?.name ||
                  nicheInput;
                const planRes = await fetch("/api/seo", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "plan_funnel", niche: autoNiche }),
                });
                const planData = await planRes.json();
                const topics = (planData.topics || []).slice(0, 3).map((t: { topic: string; keywords: string }) => ({
                  topic: t.topic,
                  keywords: t.keywords,
                }));
                if (!topics.length) {
                  onToast(isZh ? "未能生成选题" : "Could not plan topics");
                  return;
                }
                const batchRes = await fetch("/api/seo", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "create_batch",
                    brandId: selectedBrandId,
                    topics,
                    autoGenerate: true,
                  }),
                });
                if (batchRes.ok) {
                  onToast(
                    isZh
                      ? `已根据品牌 DNA 自动规划并启动生成 ${topics.length} 篇深度 SEO 图文！`
                      : `Auto-planned & started ${topics.length} SEO articles!`
                  );
                  await loadSeoState();
                } else {
                  onToast(isZh ? "提交失败，请检查 seo-writer 状态" : "Submission failed");
                }
              } finally {
                setSubmittingBatch(false);
              }
            }}
            className="btn-gradient inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-50 shrink-0"
          >
            {submittingBatch ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {isZh ? "一键根据品牌 DNA 自动生成 3 篇新文章" : "Auto-Generate 3 Articles From Brand DNA"}
          </button>
        </div>

        {/* Optional Manual Override Collapsed by Default */}
        <details className="text-xs text-[#5f6678]">
          <summary className="cursor-pointer font-medium hover:text-[#5b5ce6] select-none">
            {isZh ? "高级选项：手动指定关键词或批量导入选题（通常无需填写）" : "Advanced: Manual Topic Override (Optional)"}
          </summary>
          <div className="mt-3 space-y-3 pt-3 border-t border-indigo-100">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={nicheInput}
                onChange={(e) => setNicheInput(e.target.value)}
                placeholder={isZh ? "自定义细分词..." : "Custom niche..."}
                className="px-3.5 py-1.5 rounded-full bg-white border border-indigo-100 w-56"
              />
              <button
                type="button"
                onClick={handlePlanFunnel}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-indigo-200 text-[#5b5ce6] font-semibold hover:bg-indigo-50 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isZh ? "填入 6 篇漏斗选题草稿" : "Fill 6 Funnel Topics"}
              </button>
            </div>
            <textarea
              rows={3}
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
              placeholder="Topic Title | primary keyword, secondary keyword"
              className="w-full p-3 rounded-2xl border border-indigo-100 bg-white font-mono text-xs"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={submittingBatch || !online}
                onClick={() => handleCreateBatch(true)}
                className="px-4 py-2 rounded-full bg-[#5b5ce6] text-white font-semibold hover:bg-indigo-600 cursor-pointer disabled:opacity-50"
              >
                {isZh ? "按上方自定义选题生成" : "Generate Custom Topics"}
              </button>
              <button
                type="button"
                disabled={submittingBatch || !online}
                onClick={() => handleCreateBatch(false)}
                className="px-4 py-2 rounded-full bg-white border border-indigo-100 font-semibold text-[#171923] cursor-pointer disabled:opacity-50"
              >
                {isZh ? "仅加入队列" : "Queue Only"}
              </button>
            </div>
          </div>
        </details>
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

        {(busyJobId || submittingBatch) && (
          <div className="glass-card rounded-[18px] px-4 py-3 border border-indigo-200">
            <ImageGenProgressBar
              pct={seoPushProg.pct}
              stage={seoPushProg.stage}
              elapsedSec={seoPushProg.elapsedSec}
            />
          </div>
        )}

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
                const isDone = job.status === "completed" || job.action === "Done";
                const totalPhotos = (job.thumbnailUrl ? 1 : 0) + (job.parsedImages?.length || 0);
                return (
                  <tr key={job.id}>
                    <th>
                      <div className="flex items-start gap-3">
                        {job.thumbnailUrl ? (
                          <button
                            type="button"
                            onClick={() => openArticlePreview(job, "images")}
                            className="shrink-0 w-16 h-11 rounded-lg overflow-hidden border border-indigo-100 bg-indigo-50/40 hover:ring-2 hover:ring-[#5b5ce6] transition cursor-pointer"
                            title={isZh ? "点击查看全部配图" : "View all photos"}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={job.thumbnailUrl}
                              alt={job.topic || "Cover"}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ) : (
                          <div className="shrink-0 w-16 h-11 rounded-lg border border-dashed border-indigo-100 bg-indigo-50/30 flex items-center justify-center text-[#9ca3af]">
                            <ImageIcon className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => isDone && openArticlePreview(job, "article")}
                            className={`text-left font-semibold text-[#171923] leading-snug ${
                              isDone ? "hover:text-[#5b5ce6] cursor-pointer" : ""
                            }`}
                          >
                            {job.topic || job.metaTitle || job.id}
                          </button>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span className="text-[11px] font-mono text-[#7b849b] truncate max-w-xs">
                              {job.keywords || "—"}
                            </span>
                            {totalPhotos > 0 && (
                              <button
                                type="button"
                                onClick={() => openArticlePreview(job, "images")}
                                className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-[#5b5ce6] hover:bg-indigo-100 cursor-pointer"
                              >
                                <ImageIcon className="w-3 h-3" />
                                {isZh ? `${totalPhotos} 张配图` : `${totalPhotos} photos`}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </th>
                    <td data-label="Status">
                      <span
                        className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full ${
                          isDone
                            ? "bg-emerald-50 text-emerald-700"
                            : job.status === "failed"
                            ? "bg-rose-50 text-rose-600"
                            : "bg-indigo-50 text-indigo-700"
                        }`}
                      >
                        {isDone ? (isZh ? "已完成" : "Done") : job.status || "queued"}
                      </span>
                    </td>
                    <td data-label="QA Gate">
                      {job.qa ? (
                        <button
                          type="button"
                          onClick={() => openArticlePreview(job, "qa")}
                          className={`inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-0.5 rounded-full cursor-pointer hover:opacity-85 ${
                            job.qa.passed >= 6
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                          title={isZh ? "点击查看 7 项质检明细" : "View QA details"}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {job.qa.passed}/{job.qa.total} PASS
                        </button>
                      ) : (
                        <span className="text-xs text-[#9ca3af]">—</span>
                      )}
                    </td>
                    <td data-label="Actions">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        {!isDone ? (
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
                              onClick={() => openArticlePreview(job, "article")}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-indigo-50 text-[#5b5ce6] font-semibold hover:bg-indigo-100 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              {isZh ? "预览图文" : "Preview"}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleJobAction(job.id, "publish_shopify")}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#5b5ce6] text-white font-semibold hover:bg-indigo-600 cursor-pointer disabled:opacity-50"
                            >
                              {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                              {busy
                                ? `${isZh ? "推送中" : "Pushing"} ${seoPushProg.pct}%`
                                : isZh
                                ? "推 Shopify 草稿"
                                : "Push Draft"}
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

      {/* Full Article & Matched Photos Preview Modal */}
      <dialog
        ref={previewRef}
        aria-labelledby="article-preview-title"
        onClose={() => setPreviewJob(null)}
        {...({ closedby: "any" } as Record<string, string>)}
        className="w-[min(1060px,95vw)] rounded-[24px] p-0 overflow-hidden shadow-2xl border border-indigo-100"
      >
        {previewJob && (
          <div className="flex flex-col max-h-[90vh] bg-white">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-3 bg-white">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {previewJob.qa && (
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-0.5 rounded-full ${
                        previewJob.qa.passed >= 6
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {previewJob.qa.passed}/{previewJob.qa.total} PASS
                    </span>
                  )}
                  <span className="text-[11px] font-mono text-[#7b849b]">
                    /{previewJob.slug || previewJob.id.slice(0, 8)}
                  </span>
                </div>
                <h1 id="article-preview-title" className="text-base font-bold text-[#171923] mt-1 truncate">
                  {previewJob.topic || previewJob.metaTitle || previewJob.id}
                </h1>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(previewJob.content || "");
                    onToast(isZh ? "已复制文章 Markdown 全文" : "Copied article Markdown");
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-indigo-50 text-[#5b5ce6] text-xs font-semibold hover:bg-indigo-100 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {isZh ? "复制全文" : "Copy"}
                </button>
                <button
                  type="button"
                  disabled={busyJobId === previewJob.id}
                  onClick={() => handleJobAction(previewJob.id, "publish_shopify")}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#5b5ce6] text-white text-xs font-semibold hover:bg-indigo-600 cursor-pointer disabled:opacity-50"
                >
                  {busyJobId === previewJob.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  {busyJobId === previewJob.id
                    ? `${isZh ? "推送中" : "Pushing"} ${seoPushProg.pct}%`
                    : isZh
                    ? "推 Shopify 草稿"
                    : "Push Draft"}
                </button>
                <form method="dialog">
                  <button
                    type="submit"
                    aria-label="Close"
                    className="p-1.5 rounded-full hover:bg-indigo-50 text-[#5f6678] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>

            {/* Modal Sub-Tabs */}
            <div className="px-6 pt-2.5 border-b border-indigo-100 bg-[#f9faff] flex flex-wrap items-center gap-2 text-xs">
              {[
                {
                  id: "article" as const,
                  icon: <Eye className="w-3.5 h-3.5" />,
                  label: isZh ? "图文排版预览" : "Article + Photos",
                },
                {
                  id: "images" as const,
                  icon: <ImageIcon className="w-3.5 h-3.5" />,
                  label: isZh
                    ? `匹配照片画廊 (${(previewJob.thumbnailUrl ? 1 : 0) + (previewJob.parsedImages?.length || 0)})`
                    : `Matched Photos (${(previewJob.thumbnailUrl ? 1 : 0) + (previewJob.parsedImages?.length || 0)})`,
                },
                {
                  id: "qa" as const,
                  icon: <ShieldCheck className="w-3.5 h-3.5" />,
                  label: isZh ? "7 项 QA 质检明细" : "7-Point QA Details",
                },
                {
                  id: "markdown" as const,
                  icon: <Code2 className="w-3.5 h-3.5" />,
                  label: isZh ? "Markdown 源码" : "Raw Markdown",
                },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPreviewTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 border-b-2 font-semibold transition cursor-pointer ${
                    previewTab === t.id
                      ? "border-[#5b5ce6] text-[#5b5ce6]"
                      : "border-transparent text-[#5f6678] hover:text-[#171923]"
                  }`}
                >
                  {t.icon}
                  {t.label}
                </button>
              ))}
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto bg-[#f6f7fd] flex-1">
              {previewTab === "article" && (
                <div className="max-w-3xl mx-auto space-y-5">
                  {/* Google SERP Preview Card */}
                  <div className="rounded-2xl bg-white border border-indigo-100 p-4 space-y-1">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#7b849b]">
                      {isZh ? "Google 搜索结果预览 (Meta Title & Description)" : "Google SERP Preview"}
                    </div>
                    <div className="text-base font-semibold text-[#1a0dab]">
                      {previewJob.metaTitle || previewJob.topic}
                    </div>
                    <div className="text-xs font-mono text-emerald-700">
                      https://www.leftglowing.com/blogs/journal/{previewJob.slug || previewJob.id.slice(0, 8)}
                    </div>
                    <p className="text-xs text-[#4d5156] leading-relaxed">
                      {previewJob.metaDescription || "—"}
                    </p>
                  </div>

                  {/* Cover / Featured Image */}
                  {previewJob.thumbnailUrl && (
                    <figure className="rounded-2xl overflow-hidden border border-indigo-100 bg-white shadow-sm">
                      <a href={previewJob.thumbnailUrl} target="_blank" rel="noreferrer" className="block bg-[#f6f7fd]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={previewJob.thumbnailUrl}
                          alt={previewJob.topic || "Featured cover"}
                          className="w-full max-h-[440px] object-cover"
                        />
                      </a>
                      <figcaption className="px-4 py-2 text-[11px] font-medium text-[#5f6678] flex items-center justify-between border-t border-indigo-50">
                        <span>{isZh ? "文章封面头图 (Featured Thumbnail)" : "Featured Thumbnail"}</span>
                        <a
                          href={previewJob.thumbnailUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#5b5ce6] hover:underline inline-flex items-center gap-1"
                        >
                          {isZh ? "查看高清原图" : "Open full size"} <ExternalLink className="w-3 h-3" />
                        </a>
                      </figcaption>
                    </figure>
                  )}

                  {/* Full Rendered Article Body with Inline Matched Photos */}
                  <article className="rounded-2xl bg-white border border-indigo-100 p-6 sm:p-8 shadow-sm">
                    {previewJob.content ? (
                      <ArticleMarkdownRenderer content={previewJob.content} />
                    ) : (
                      <div className="text-xs text-[#7b849b] py-8 text-center">
                        {isZh ? "正文尚未生成" : "Article content not generated yet"}
                      </div>
                    )}
                  </article>
                </div>
              )}

              {previewTab === "images" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {previewJob.thumbnailUrl && (
                      <div className="rounded-2xl overflow-hidden border border-indigo-200 bg-white shadow-sm flex flex-col">
                        <div className="relative bg-[#f6f7fd]">
                          <span className="absolute top-3 left-3 text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#5b5ce6] text-white shadow">
                            {isZh ? "封面头图 (Cover)" : "Featured Cover"}
                          </span>
                          <a href={previewJob.thumbnailUrl} target="_blank" rel="noreferrer">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={previewJob.thumbnailUrl}
                              alt={previewJob.topic || "Cover"}
                              className="w-full h-64 object-cover"
                            />
                          </a>
                        </div>
                        <div className="p-4 text-xs space-y-1.5 flex-1">
                          <div className="font-semibold text-[#171923]">
                            {previewJob.metaTitle || previewJob.topic}
                          </div>
                          <a
                            href={previewJob.thumbnailUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#5b5ce6] hover:underline"
                          >
                            {isZh ? "在新标签页打开原图" : "Open original"} <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    )}

                    {(previewJob.parsedImages || []).map((img, idx) => {
                      const altLen = (img.alt_text || "").length;
                      const altOk = altLen >= 125 && altLen <= 150;
                      return (
                        <div
                          key={`${img.url}-${idx}`}
                          className="rounded-2xl overflow-hidden border border-indigo-100 bg-white shadow-sm flex flex-col"
                        >
                          <div className="relative bg-[#f6f7fd]">
                            <span className="absolute top-3 left-3 text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/95 text-[#171923] border border-indigo-100 shadow-sm">
                              {isZh ? `内文配图 #${idx + 1}` : `In-Blog #${idx + 1}`}
                              {img.placement ? ` · ${img.placement}` : ""}
                            </span>
                            <a href={img.url} target="_blank" rel="noreferrer">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={img.url}
                                alt={img.alt_text || `Image ${idx + 1}`}
                                className="w-full h-64 object-cover"
                              />
                            </a>
                          </div>
                          <div className="p-4 text-xs space-y-2 flex-1">
                            {img.caption && (
                              <div className="font-medium text-[#171923]">{img.caption}</div>
                            )}
                            <div className="p-2.5 rounded-xl bg-[#f6f7fd] border border-indigo-50 space-y-1">
                              <div className="flex items-center justify-between text-[10px] font-mono">
                                <span className="text-[#5f6678]">ALT TEXT</span>
                                <span className={altOk ? "text-emerald-700 font-semibold" : "text-amber-700 font-semibold"}>
                                  {altLen} chars {altOk ? "✓" : "(target 125-150)"}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#2d3345] leading-relaxed">
                                {img.alt_text || "—"}
                              </p>
                            </div>
                            <a
                              href={img.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[#5b5ce6] hover:underline"
                            >
                              {isZh ? "在新标签页打开原图" : "Open original"} <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {previewTab === "qa" && (
                <div className="max-w-2xl mx-auto space-y-2.5">
                  {(previewJob.qa?.checks || []).map((c) => (
                    <div
                      key={c.key}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white border border-indigo-100 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        {c.pass ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        )}
                        <span className="font-semibold text-[#171923]">{c.label}</span>
                      </div>
                      <span
                        className={`font-mono px-2.5 py-0.5 rounded-full text-[11px] ${
                          c.pass ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {c.detail}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {previewTab === "markdown" && (
                <pre className="p-5 rounded-2xl bg-white border border-indigo-100 text-xs whitespace-pre-wrap font-mono leading-relaxed text-[#171923]">
                  {previewJob.content || ""}
                </pre>
              )}
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
