"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import type { Lang } from "@/lib/i18n";

interface CheckItem {
  id: string;
  category: string;
  title: string;
  description: string;
  status: "pass" | "warn" | "fail";
  detail: string;
  auto: boolean;
  targetTab: string;
}

interface Props {
  lang: Lang;
  onJumpTab: (tab: string) => void;
  onToast: (msg: string) => void;
}

export function PreLaunchChecklistPanel({ lang, onJumpTab, onToast }: Props) {
  const isZh = lang === "zh";
  const [loading, setLoading] = useState(true);
  const [score, setScore] = useState(0);
  const [passCount, setPassCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [checks, setChecks] = useState<CheckItem[]>([]);

  const loadChecks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/prelaunch");
      const data = await res.json();
      setScore(data.score || 0);
      setPassCount(data.passCount || 0);
      setTotal(data.total || 0);
      setChecks(data.checks || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChecks();
  }, [loadChecks]);

  const toggleManual = async (item: CheckItem) => {
    const nextChecked = item.status !== "pass";
    await fetch("/api/prelaunch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, checked: nextChecked }),
    });
    onToast(nextChecked ? (isZh ? `已确认：${item.title}` : "Marked ready") : isZh ? "已取消确认" : "Unchecked");
    await loadChecks();
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <section className="glass-card rounded-[24px] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-indigo-50 text-[#5b5ce6]">
              <ClipboardCheck className="w-3.5 h-3.5" />
              {isZh ? "STEP 7 · 店铺正式上线前全项体检" : "STEP 7 · Pre-Launch Readiness Audit"}
            </span>
            <h2 className="text-lg font-bold text-[#171923] mt-2">
              {isZh
                ? `当前上线准备度：${score}%（已通过 ${passCount}/${total} 项检查）`
                : `Launch Readiness: ${score}% (${passCount}/${total} Passed)`}
            </h2>
            <p className="text-xs text-[#5f6678] mt-1">
              {isZh
                ? "系统会自动扫描你的策略档案、Shopify/Printify 连接、空白母版覆盖率、SEO 博客与广告配置；剩余项支持人工确认勾选。"
                : "Automatically audits your strategy, Shopify/Printify live status, blank mockups, storefront visuals, SEO, and Meta Ads."}
            </p>
          </div>
          <button
            type="button"
            onClick={loadChecks}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-indigo-100 text-xs font-semibold text-[#5b5ce6] hover:bg-indigo-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            {isZh ? "重新体检" : "Re-scan"}
          </button>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-3 rounded-full bg-indigo-50 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${score}%`,
              background:
                score >= 90
                  ? "linear-gradient(90deg, #10b981, #059669)"
                  : "linear-gradient(90deg, #5b5ce6, #8b5cf6)",
            }}
          />
        </div>
      </section>

      {loading ? (
        <div className="glass-card rounded-[24px] p-10 text-center text-xs text-[#5f6678]">
          <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#5b5ce6] mb-2" />
          {isZh ? "正在逐项扫描店铺上线配置..." : "Scanning store readiness..."}
        </div>
      ) : (
        <div className="space-y-3">
          {checks.map((item) => (
            <div
              key={item.id}
              className="glass-card rounded-[20px] p-4 flex flex-wrap items-center justify-between gap-3 border border-indigo-100/80"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className="mt-0.5 shrink-0">
                  {item.status === "pass" ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : item.status === "warn" ? (
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-500" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-[#171923]">{item.title}</span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                        item.auto ? "bg-indigo-50 text-[#5b5ce6]" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {item.auto ? (isZh ? "自动检测" : "AUTO") : isZh ? "人工核对" : "MANUAL"}
                    </span>
                  </div>
                  <p className="text-xs text-[#5f6678] mt-0.5">{item.description}</p>
                  <div
                    className={`text-[11px] font-mono mt-1 ${
                      item.status === "pass"
                        ? "text-emerald-700"
                        : item.status === "warn"
                        ? "text-amber-700"
                        : "text-rose-600"
                    }`}
                  >
                    {item.detail}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!item.auto && (
                  <button
                    type="button"
                    onClick={() => toggleManual(item)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                      item.status === "pass"
                        ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : "bg-white border border-indigo-200 text-[#2d3345] hover:bg-indigo-50"
                    }`}
                  >
                    {item.status === "pass" ? (isZh ? "✓ 已确认" : "✓ Confirmed") : isZh ? "标记已完成" : "Mark Done"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onJumpTab(item.targetTab)}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-indigo-50 text-[#5b5ce6] text-xs font-semibold hover:bg-indigo-100 cursor-pointer"
                >
                  {item.status === "pass" ? (isZh ? "查看" : "View") : isZh ? "去完善" : "Fix Now"}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
