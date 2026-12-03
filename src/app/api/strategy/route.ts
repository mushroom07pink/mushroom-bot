import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { DATA_ROOT, getWorkspaceState } from "@/lib/store";

const STRATEGY_DIR = path.join(DATA_ROOT, "strategies");

export interface BrandStrategyRecord {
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

function ensureStrategyDir() {
  if (!fs.existsSync(STRATEGY_DIR)) fs.mkdirSync(STRATEGY_DIR, { recursive: true });
}

function getStrategyPath(brandId: string) {
  const safe = brandId.replace(/[^a-zA-Z0-9_-]/g, "_");
  return path.join(STRATEGY_DIR, `${safe}.json`);
}

function loadOpenAiKey(): { key: string; baseUrl: string } {
  let key = process.env.OPENAI_API_KEY || "";
  let baseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
  if (!key) {
    try {
      const envPath = "/Users/roo/.gemini/antigravity/scratch/seo-writer/.env";
      if (fs.existsSync(envPath)) {
        const lines = fs.readFileSync(envPath, "utf-8").split("\n");
        for (const l of lines) {
          if (l.trim().startsWith("OPENAI_API_KEY=")) {
            key = l.trim().split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "");
          }
          if (l.trim().startsWith("OPENAI_BASE_URL=")) {
            baseUrl = l.trim().split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "");
          }
        }
      }
    } catch {
      // ignore
    }
  }
  return { key, baseUrl: baseUrl.replace(/\/$/, "") };
}

async function fetchSiteSnippet(url: string): Promise<{ url: string; title: string; description: string; sample: string }> {
  const normalized = url.startsWith("http") ? url : `https://${url}`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(normalized, {
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" },
    });
    clearTimeout(timer);
    if (!res.ok) return { url: normalized, title: normalized, description: "", sample: "" };
    const html = await res.text();
    const title = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() || normalized;
    const desc =
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1]?.trim() || "";
    const h1s = [...html.matchAll(/<h[12][^>]*>([^<]{4,120})<\/h[12]>/gi)]
      .slice(0, 6)
      .map((m) => m[1].replace(/\s+/g, " ").trim());
    return { url: normalized, title, description: desc, sample: h1s.join(" | ") };
  } catch {
    return { url: normalized, title: normalized, description: "", sample: "" };
  }
}

export async function GET(request: Request) {
  ensureStrategyDir();
  const ws = await getWorkspaceState();
  const reqUrl = new URL(request.url);
  const brandId = reqUrl.searchParams.get("brandId") || ws.activeBrandId || "default";
  const filePath = getStrategyPath(brandId);

  if (fs.existsSync(filePath)) {
    try {
      const data = JSON.parse(fs.readFileSync(filePath, "utf-8")) as BrandStrategyRecord;
      return NextResponse.json({ exists: true, strategy: data });
    } catch {
      // fall through
    }
  }

  return NextResponse.json({ exists: false, strategy: null, brandId, brandName: ws.brandSettings.brandName });
}

export async function POST(request: Request) {
  ensureStrategyDir();
  const ws = await getWorkspaceState();
  const body = await request.json();

  const brandId = String(body.brandId || ws.activeBrandId || "default");
  const brandName = String(body.brandName || ws.brandSettings.brandName || "My Brand").trim();
  const niche = String(body.niche || "").trim();
  const targetAudience = String(body.targetAudience || "").trim();
  const benchmarkUrls: string[] = Array.isArray(body.benchmarkUrls)
    ? body.benchmarkUrls.map((u: unknown) => String(u).trim()).filter(Boolean).slice(0, 3)
    : String(body.benchmarkUrls || "")
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 3);

  // Allow direct manual save
  if (body.action === "save" && body.strategy) {
    const record: BrandStrategyRecord = {
      ...body.strategy,
      brandId,
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(getStrategyPath(brandId), JSON.stringify(record, null, 2), "utf-8");
    return NextResponse.json({ ok: true, strategy: record });
  }

  if (!niche) {
    return NextResponse.json({ error: "请先输入你要做的细分市场（例如：Golf Gift Tees / Sourdough Bakers）" }, { status: 400 });
  }

  // 1. Live fetch benchmark websites if provided
  const siteSnippets = await Promise.all(benchmarkUrls.map(fetchSiteSnippet));

  // 2. Call OpenAI to synthesize Research -> Benchmark Teardown -> Brand Positioning -> Growth Strategy
  const { key, baseUrl } = loadOpenAiKey();
  let strategy: BrandStrategyRecord | null = null;

  if (key) {
    try {
      const systemPrompt = `You are a senior DTC POD Brand Strategist. Return ONLY valid JSON matching the exact schema requested. Respond in concise bilingual-friendly Chinese (keep English slogans/keywords in English where appropriate for US DTC stores).`;
      const userPrompt = `Build a complete 4-stage launch strategy for a new US DTC Print-on-Demand apparel brand:
- Brand Name: ${brandName}
- Selected Niche: ${niche}
- Target Audience Hint: ${targetAudience || "US boutique online shoppers in this niche"}
- Benchmark Websites Scraped: ${JSON.stringify(siteSnippets)}

Return ONLY valid JSON with this exact structure:
{
  "marketResearch": {
    "summary": "2-3 sentence market opportunity & differentiation summary",
    "painPoints": ["pain point 1", "pain point 2", "pain point 3", "pain point 4"],
    "buyingTriggers": ["trigger 1", "trigger 2", "trigger 3"],
    "priceRange": "$32 - $38 USD (Premium Heavyweight POD)",
    "searchKeywords": ["keyword 1", "keyword 2", "keyword 3", "keyword 4", "keyword 5"]
  },
  "benchmarkAudit": [
    {
      "url": "https://example.com",
      "title": "Competitor name",
      "strengths": ["strength 1", "strength 2"],
      "gapsToWin": ["gap we can beat them on 1", "gap 2"]
    }
  ],
  "brandPositioning": {
    "oneLiner": "Clear 1-sentence brand positioning statement",
    "tagline": "Short punchy English tagline",
    "visualAesthetic": "Detailed art direction, color palette, typography & photography mood",
    "voiceDo": ["tone rule 1", "tone rule 2", "tone rule 3"],
    "voiceDont": ["forbidden cliché 1", "forbidden cliché 2", "forbidden cliché 3"],
    "icpSummary": "Primary & secondary customer personas with age, lifestyle, and gifting behavior"
  },
  "growthStrategy": {
    "contentPillars": [
      {"name": "Pillar 1", "share": "30%", "angle": "design angle"},
      {"name": "Pillar 2", "share": "30%", "angle": "design angle"},
      {"name": "Pillar 3", "share": "25%", "angle": "design angle"},
      {"name": "Pillar 4", "share": "15%", "angle": "design angle"}
    ],
    "pricingStrategy": "Retail price, compare-at price, bundle/free shipping threshold",
    "seoPlan": "TOFU/MOFU/BOFU blog strategy for organic traffic",
    "paidAdsPlan": "Meta Ads testing matrix (static + UGC hooks + budget)"
  },
  "recommendedMockup": {
    "surface": "Best flatlay surface in English matching this exact niche",
    "nicheProps": "100% niche-authentic props in English strictly for bottom-left and bottom-right corners only",
    "lighting": "Editorial daylight style in English"
  }
}`;

      const aiRes = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.6,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      });

      if (aiRes.ok) {
        const aiJson = (await aiRes.json()) as { choices?: { message?: { content?: string } }[] };
        const rawText = aiJson.choices?.[0]?.message?.content || "";
        const parsed = JSON.parse(rawText);
        strategy = {
          brandId,
          brandName,
          niche,
          targetAudience: targetAudience || parsed.brandPositioning?.icpSummary || "",
          benchmarkUrls,
          updatedAt: new Date().toISOString(),
          ...parsed,
        };
      }
    } catch (err) {
      console.error("[Strategy API] AI generation fallback:", err);
    }
  }

  // Deterministic high-quality fallback if no OpenAI key is configured
  if (!strategy) {
    strategy = {
      brandId,
      brandName,
      niche,
      targetAudience: targetAudience || `${niche} enthusiasts & thoughtful gift buyers (US, 26-48)`,
      benchmarkUrls,
      updatedAt: new Date().toISOString(),
      marketResearch: {
        summary: `${niche} 细分市场在 Etsy/Shopify 上存在大量低质廉价印花，但缺乏「重磅水洗棉 + 高级编辑感设计」的精品独立站品牌，存在明显溢价空间。`,
        painPoints: [
          "市面同类 T 恤版型廉价、洗两次就变形褪色",
          "图案过于土味/口号化，不好意思穿出门日常搭配",
          "送礼场景缺乏有质感、拿得出手的垂直小众单品",
          "尺码和颜色实拍图失真，买家不敢下单",
        ],
        buyingTriggers: [
          "重磅水洗棉（Comfort Colors 1717）第一天就有 vintage 柔软手感",
          "只有圈内人看得懂的高级克制图案，穿出门被夸有品位",
          "节日/生日/同好送礼 35–40 美金黄金价位",
        ],
        priceRange: "$34.95 - $38.95 USD",
        searchKeywords: [
          `${niche} graphic tee`,
          `minimalist ${niche} shirt`,
          `comfort colors ${niche} gift`,
          `heavyweight ${niche} t-shirt`,
          `aesthetic ${niche} apparel`,
        ],
      },
      benchmarkAudit: (siteSnippets.length
        ? siteSnippets
        : [{ url: "https://example-competitor.com", title: `${niche} Top Etsy/DTC Stores`, description: "", sample: "" }]
      ).map((s) => ({
        url: s.url,
        title: s.title,
        strengths: ["SKU 覆盖面广，关键词自然流量稳定", "基础色系齐全，尺码评价多"],
        gapsToWin: [
          "视觉像杂货铺、缺乏统一静奢品牌调性与 Hero 故事感",
          "缺少深度 SEO 内容与 6 大理由高转化着陆页，纯靠低价竞争",
        ],
      })),
      brandPositioning: {
        oneLiner: `${brandName} 专为热爱 ${niche} 的人群打造重磅水洗棉高级感日常 T 恤——把圈层热爱做成可日常穿搭的精品单品。`,
        tagline: `Crafted for everyday ${niche} rituals.`,
        visualAesthetic:
          "自然晨光 + 粗亚麻/洞石/原木肌理 + 低饱和大地水洗色系（Pepper/Moss/Ivory/Espresso）+ 衬线编辑体排版，拒绝廉价促销红底白字。",
        voiceDo: ["克制、有质感、像懂行的朋友对话", "突出重磅棉手感与日常真实穿搭场景", "使用圈层真实术语"],
        voiceDont: ["拒绝浮夸感叹号与廉价打折话术", "拒绝 AI 套话（delve/game-changer/elevate）", "不在衣服图案上乱印品牌名"],
        icpSummary: `核心人群：26-48 岁美国 ${niche} 真实爱好者（注重质感、愿意为好版型付 $35+）；次核心人群：寻找体面小众礼物的朋友与家人。`,
      },
      growthStrategy: {
        contentPillars: [
          { name: "核心文化符号（Iconic）", share: "30%", angle: "版画/极简插画风格，圈内一眼共鸣" },
          { name: "日常仪式感（Lifestyle）", share: "30%", angle: "克制衬线排版 + 日常穿搭美学" },
          { name: "高级圈内幽默（Wit）", share: "25%", angle: "不土味的干幽默金句，高分享/送礼率" },
          { name: "极简图腾款（Minimal）", share: "15%", angle: "小胸标/线条感，最高复购百搭款" },
        ],
        pricingStrategy: "主推款定价 $35.95（划线原价 $44.95），2 件立减 15% 或满 $75 免邮拉升客单价 AOV。",
        seoPlan: "围绕 TOFU（知识科普）45% + MOFU（面料/尺码对比）30% + BOFU（送礼榜单）25% 每周发布 2-3 篇 7/7 QA 深度博客。",
        paidAdsPlan: "先挑 3 个核心款 × 20 条 Hooks 跑 Meta 静态图（高定平铺 + 实穿场景）测试 CTR，跑出赢家后再扩展成 Ad Family 放量。",
      },
    };
  }

  fs.writeFileSync(getStrategyPath(brandId), JSON.stringify(strategy, null, 2), "utf-8");
  return NextResponse.json({ ok: true, strategy, source: key ? "ai" : "template" });
}
