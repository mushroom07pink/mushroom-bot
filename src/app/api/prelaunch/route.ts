import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { DATA_ROOT, getLocalSecrets, getWorkspaceState } from "@/lib/store";

const SEO_WRITER_BASE = process.env.SEO_WRITER_URL || "http://localhost:5000";
const MANUAL_CHECK_PATH = path.join(DATA_ROOT, "prelaunch-manual.json");

export interface PreLaunchCheckItem {
  id: string;
  category: "strategy" | "store" | "mockups" | "storefront" | "seo" | "ads";
  title: string;
  description: string;
  status: "pass" | "warn" | "fail";
  detail: string;
  auto: boolean;
  targetTab: string;
}

function readManualChecks(): Record<string, boolean> {
  if (!fs.existsSync(MANUAL_CHECK_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(MANUAL_CHECK_PATH, "utf-8")) as Record<string, boolean>;
  } catch {
    return {};
  }
}

export async function GET() {
  const ws = await getWorkspaceState();
  const secrets = getLocalSecrets();
  const manual = readManualChecks();
  const brandId = ws.activeBrandId || "default";

  // 1. Check strategy saved
  const safeId = brandId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const strategyPath = path.join(DATA_ROOT, "strategies", `${safeId}.json`);
  const hasStrategy = fs.existsSync(strategyPath);

  // 2. Check blank mockup coverage vs selected palette
  const paletteCount = ws.brandSettings.palette.length;
  const coveredColors = ws.brandSettings.palette.filter((c) =>
    ws.mockupTemplates.some(
      (m) => m.enabled && m.garmentColor.toLowerCase() === c.name.toLowerCase()
    )
  ).length;

  // 3. Check brand assets
  const assetsMeta = path.join(DATA_ROOT, "brand-assets.json");
  let heroCount = 0;
  if (fs.existsSync(assetsMeta)) {
    try {
      const list = JSON.parse(fs.readFileSync(assetsMeta, "utf-8")) as { brandId: string }[];
      heroCount = list.filter((a) => a.brandId === brandId || a.brandId === "all").length;
    } catch {
      // ignore
    }
  }

  // 4. Check SEO articles live
  let seoOnline = false;
  let seoDoneCount = 0;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`${SEO_WRITER_BASE}/api/jobs`, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      seoOnline = true;
      const raw = await res.json();
      const jobs = Array.isArray(raw) ? raw : raw.jobs || [];
      seoDoneCount = jobs.filter(
        (j: { status?: string; action?: string }) => j.status === "completed" || j.action === "Done"
      ).length;
    }
  } catch {
    // ignore
  }

  // 5. Check Meta config
  const hasMetaConfig = fs.existsSync(path.join(DATA_ROOT, "meta-config.json")) || Boolean(process.env.META_ADS_ACCESS_TOKEN);

  const hasShopifyOauth = Boolean(secrets.shopifyToken && ws.connections.shopify.shopDomain);
  const hasPrintify = Boolean(secrets.printifyToken && ws.connections.printify.shopId);

  const checks: PreLaunchCheckItem[] = [
    // Strategy
    {
      id: "strategy_done",
      category: "strategy",
      title: "细分市场调研 + 对标拆解 + 品牌定位策略",
      description: "先锁定细分赛道、竞品缺口与品牌 DNA，避免盲目铺货。",
      status: hasStrategy ? "pass" : "fail",
      detail: hasStrategy ? "已完成品牌策略档案" : "尚未生成当前品牌的调研与定位策略",
      auto: true,
      targetTab: "strategy",
    },
    // Store & Connections
    {
      id: "shopify_oauth",
      category: "store",
      title: "Shopify 一键 OAuth 授权连接",
      description: "打通商品上架、文件上传与博客草稿直发（含 2026 自动续期令牌）。",
      status: hasShopifyOauth ? "pass" : "fail",
      detail: hasShopifyOauth
        ? `已连通 ${ws.connections.shopify.storeName} (${ws.connections.shopify.shopDomain})`
        : "尚未完成 Shopify OAuth 授权",
      auto: true,
      targetTab: "settings",
    },
    {
      id: "printify_live",
      category: "store",
      title: "Printify 工厂 LIVE 连接 & 底衫配置",
      description: "确认工厂 ID、底衫型号与可售颜色库存对齐。",
      status: hasPrintify && ws.connections.printify.mode === "live" ? "pass" : "warn",
      detail: hasPrintify
        ? `${ws.connections.printify.shopName} (#${ws.connections.printify.shopId}) · ${ws.brandSettings.garmentName}`
        : "尚未连接真实 Printify API Token",
      auto: true,
      targetTab: "settings",
    },
    {
      id: "shopify_policies",
      category: "store",
      title: "Shopify 付款网关、运费模板与退换货政策页",
      description: "上线前人工核对：Shopify Payments、运费规则、Privacy/Refund/Shipping 政策页与联系邮箱。",
      status: manual["shopify_policies"] ? "pass" : "warn",
      detail: manual["shopify_policies"] ? "已人工确认完毕" : "待人工在 Shopify 后台勾选确认",
      auto: false,
      targetTab: "settings",
    },
    // Blank Mockups & Products
    {
      id: "blank_mockups",
      category: "mockups",
      title: "各售卖颜色「纯空白无印花」Mockup 母版覆盖",
      description: "确保每个开启售卖的颜色都有对应的高清纯空白母版，防止套图串色。",
      status:
        coveredColors >= paletteCount && paletteCount > 0
          ? "pass"
          : coveredColors > 0
          ? "warn"
          : "fail",
      detail: `已覆盖 ${coveredColors}/${paletteCount} 个售卖颜色`,
      auto: true,
      targetTab: "mockup-masters",
    },
    {
      id: "products_ready",
      category: "mockups",
      title: "首批核心 SKU 设计图与定价就绪（建议 ≥ 6 款）",
      description: "完成双轨调色、套图审图与零售价/划线价配置。",
      status: ws.designs.length >= 6 ? "pass" : ws.designs.length > 0 ? "warn" : "fail",
      detail: `当前设计图库 ${ws.designs.length} 款 · 起售价 $${((ws.brandSettings.sizePricesCents?.M || 3595) / 100).toFixed(2)}`,
      auto: true,
      targetTab: "designs",
    },
    // Storefront Visuals
    {
      id: "hero_banners",
      category: "storefront",
      title: "官网桌面端 (16:9) & 手机端 (4:5) 真印花 Hero 主视觉",
      description: "首屏必须清晰展示真实产品印花与品牌调性，而非空白衣或网图。",
      status: heroCount >= 2 || manual["hero_banners"] ? "pass" : "warn",
      detail: heroCount > 0 ? `已生成 ${heroCount} 张官网素材` : "建议在「官网视觉工坊」生成桌面+手机 Hero 图",
      auto: false,
      targetTab: "storefront",
    },
    {
      id: "klaviyo_welcome",
      category: "storefront",
      title: "Klaviyo 欢迎流邮件 & 弹窗折扣配置",
      description: "承接进站未购流量，建议上线前配置首单 10% 欢迎邮件流。",
      status: manual["klaviyo_welcome"] ? "pass" : "warn",
      detail: manual["klaviyo_welcome"] ? "已配置完成" : "可在「官网视觉与转化」生成 HTML 后粘贴进 Klaviyo",
      auto: false,
      targetTab: "storefront",
    },
    // SEO
    {
      id: "seo_articles",
      category: "seo",
      title: "首批 SEO 深度博客就绪（建议 ≥ 3 篇 7/7 QA）",
      description: "上线即自带高质量站内博客与产品内链，加快 Google 收录。",
      status: seoDoneCount >= 3 ? "pass" : seoOnline ? "warn" : "fail",
      detail: seoOnline ? `已有 ${seoDoneCount} 篇已完成 SEO 文章` : "SEO 引擎未启动",
      auto: true,
      targetTab: "seo",
    },
    // Ads
    {
      id: "meta_ads_ready",
      category: "ads",
      title: "Meta Pixel 追踪 & 广告批量投放连接",
      description: "确保 Shopify 已绑定 Meta Pixel/CAPI，并配置好广告账户测款。",
      status: hasMetaConfig || manual["meta_ads_ready"] ? "pass" : "warn",
      detail: hasMetaConfig ? "已配置 Meta Ads API" : "可在「Meta 广告放量」配置 Token 并生成首批 Hooks",
      auto: false,
      targetTab: "meta-ads",
    },
  ];

  const passCount = checks.filter((c) => c.status === "pass").length;
  const score = Math.round((passCount / checks.length) * 100);

  return NextResponse.json({
    score,
    passCount,
    total: checks.length,
    checks,
  });
}

export async function POST(request: Request) {
  const body = await request.json();
  const id = String(body.id || "").trim();
  const checked = Boolean(body.checked);
  if (!id) return NextResponse.json({ error: "Missing check id" }, { status: 400 });

  const current = readManualChecks();
  current[id] = checked;
  if (!fs.existsSync(DATA_ROOT)) fs.mkdirSync(DATA_ROOT, { recursive: true });
  fs.writeFileSync(MANUAL_CHECK_PATH, JSON.stringify(current, null, 2), "utf-8");
  return NextResponse.json({ ok: true, id, checked });
}
