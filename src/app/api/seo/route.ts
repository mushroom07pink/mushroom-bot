import { NextResponse } from "next/server";
import { getValidShopifyToken, ShopifyClient } from "@/lib/shopify";
import { getWorkspaceState } from "@/lib/store";

const SEO_WRITER_BASE = process.env.SEO_WRITER_URL || "http://localhost:5000";

function markdownToSimpleHtml(md: string): string {
  return md
    .replace(/\r\n/g, "\n")
    .replace(/^####\s+(.+)$/gm, "<h4>$1</h4>")
    .replace(/^###\s+(.+)$/gm, "<h3>$1</h3>")
    .replace(/^##\s+(.+)$/gm, "<h2>$1</h2>")
    .replace(/^#\s+(.+)$/gm, "<h1>$1</h1>")
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<figure><img src="$2" alt="$1" style="max-width:100%;height:auto;border-radius:12px;" /></figure>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\n{2,}/g, "</p><p>")
    .replace(/^/, "<p>")
    .replace(/$/, "</p>");
}

const BANNED_AI_WORDS = [
  "delve", "tapestry", "game-changer", "realm", "testament", "unleash", "elevate your",
  "namaste", "good vibes only", "zen af", "wellness journey", "boss babe", "hack your life"
];

interface SeoJobRaw {
  id: string;
  brandId?: string;
  topic?: string;
  keywords?: string;
  status?: string;
  action?: string;
  metaTitle?: string | null;
  metatitle?: string | null;
  metaDescription?: string | null;
  metadescription?: string | null;
  slug?: string | null;
  thumbnailUrl?: string | null;
  content?: string | null;
  inBlogImages?: string | null;
  linkedinPost?: string | null;
  youtubeScript?: string | null;
  shopifyUrl?: string | null;
  createdAt?: string;
}

interface ParsedBlogImage {
  url: string;
  alt_text?: string;
  caption?: string;
  placement?: string;
}

function parseBlogImages(raw?: string | null): ParsedBlogImage[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is ParsedBlogImage => Boolean(item && typeof item.url === "string"));
    }
  } catch {
    // ignore
  }
  return [];
}

function runSevenPointQaGate(job: SeoJobRaw) {
  const title = (job.metaTitle || job.metatitle || "").trim();
  const desc = (job.metaDescription || job.metadescription || "").trim();
  const content = job.content || "";
  const lower = `${title} ${desc} ${content}`.toLowerCase();

  const foundBanned = BANNED_AI_WORDS.filter((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(lower));
  const titleLenOk = title.length >= 50 && title.length <= 60;
  const descLenOk = desc.length >= 148 && desc.length <= 160;
  const noMetaBang = !title.includes("!") && !desc.includes("!");
  const linkMatches = content.match(/(?<!!)\[[^\]]+\]\((https?:\/\/[^)]+|\/[^)]+)\)/g) || [];
  const uniqueUrls = new Set(
    linkMatches
      .map((m) => m.match(/\(([^)]+)\)/)?.[1] || "")
      .filter((u) => u && !u.includes("fal.media") && !u.startsWith("#"))
  );
  const linksOk = uniqueUrls.size >= 3 && uniqueUrls.size <= 7;
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const depthOk = wordCount >= 1100;

  let altOk = true;
  let altDetail = "OK";
  try {
    const imgs = JSON.parse(job.inBlogImages || "[]") as { alt_text?: string }[];
    if (imgs.length > 0) {
      const lens = imgs.map((im) => (im.alt_text || "").length);
      altOk = lens.every((l) => l >= 125 && l <= 150);
      altDetail = lens.map((l) => `${l}c`).join("/");
    }
  } catch {
    // ignore parse error
  }

  const checks = [
    { key: "zero_banned", label: "0 黑名单 AI 词", pass: foundBanned.length === 0, detail: foundBanned.join(", ") || "OK" },
    { key: "meta_title", label: "Meta Title (50-60)", pass: titleLenOk, detail: `${title.length} chars` },
    { key: "meta_desc", label: "Meta Desc (148-160)", pass: descLenOk, detail: `${desc.length} chars` },
    { key: "no_bang", label: "Meta 0 感叹号", pass: noMetaBang, detail: noMetaBang ? "Clean" : "Found !" },
    { key: "internal_links", label: "唯一内链 (3-7)", pass: linksOk, detail: `${uniqueUrls.size} links` },
    { key: "word_depth", label: "深度字数 (≥1100)", pass: depthOk, detail: `${wordCount} words` },
    { key: "alt_text", label: "配图 Alt (125-150c)", pass: altOk, detail: altDetail },
  ];

  const passed = checks.filter((c) => c.pass).length;
  return { passed, total: 7, checks };
}

async function fetchSeoWriter(path: string, init?: RequestInit) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`${SEO_WRITER_BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
    const text = await res.text();
    let data: unknown = null;
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  try {
    const [brandsRes, jobsRes] = await Promise.all([
      fetchSeoWriter("/api/brands"),
      fetchSeoWriter("/api/jobs"),
    ]);

    if (!brandsRes.ok) {
      return NextResponse.json({ online: false, engineUrl: SEO_WRITER_BASE, brands: [], jobs: [] });
    }

    const brands = Array.isArray(brandsRes.data) ? brandsRes.data : [];
    const rawJobs = Array.isArray(jobsRes.data)
      ? (jobsRes.data as SeoJobRaw[])
      : Array.isArray((jobsRes.data as { jobs?: SeoJobRaw[] })?.jobs)
      ? ((jobsRes.data as { jobs: SeoJobRaw[] }).jobs)
      : [];

    const jobs = rawJobs.slice(0, 30).map((j) => {
      const normalizedStatus =
        j.status ||
        (j.action === "Done"
          ? "completed"
          : j.action === "Error"
          ? "failed"
          : j.action && j.action !== "Pending"
          ? "generating"
          : "queued");
      const parsedImages = parseBlogImages(j.inBlogImages);
      return {
        ...j,
        status: normalizedStatus,
        metaTitle: j.metaTitle || j.metatitle || null,
        metaDescription: j.metaDescription || j.metadescription || null,
        parsedImages,
        qa: normalizedStatus === "completed" ? runSevenPointQaGate(j) : null,
      };
    });

    return NextResponse.json({
      online: true,
      engineUrl: SEO_WRITER_BASE,
      brands,
      jobs,
    });
  } catch {
    return NextResponse.json({
      online: false,
      engineUrl: SEO_WRITER_BASE,
      brands: [],
      jobs: [],
    });
  }
}

export async function POST(request: Request) {
  const body = await request.json();
  const action = String(body.action || "");

  // Universal TOFU / MOFU / BOFU Funnel Topic Planner (works for ANY niche, no external API needed)
  if (action === "plan_funnel") {
    const niche = String(body.niche || "Heavyweight Graphic Tees").trim();
    const topics = [
      { stage: "TOFU", topic: `What Makes ${niche} Different From Standard Print Tees`, keywords: `${niche}, garment dyed cotton` },
      { stage: "TOFU", topic: `How to Wash and Care for ${niche} Without Fading`, keywords: `wash ${niche}, care guide` },
      { stage: "TOFU", topic: `Complete Sizing and Fit Guide for ${niche}`, keywords: `${niche} sizing guide, boxy fit` },
      { stage: "MOFU", topic: `Comfort Colors 1717 vs Bella Canvas 3001 for ${niche}`, keywords: `comfort colors 1717 vs bella canvas 3001` },
      { stage: "MOFU", topic: `How to Style ${niche} for Everyday Minimalist Outfits`, keywords: `how to style ${niche}, minimalist outfits` },
      { stage: "BOFU", topic: `Best ${niche} Gifts Under $40 That People Actually Wear`, keywords: `best ${niche} gifts, heavyweight tee gift` },
    ];
    return NextResponse.json({ topics });
  }

  try {
    if (action === "create_brand") {
      const res = await fetchSeoWriter("/api/brands", {
        method: "POST",
        body: JSON.stringify({
          name: body.name,
          companyName: body.name,
          companyDescription: body.description || "",
          sitemapUrl: body.sitemapUrl || "",
          language: body.language || "English",
          articleLength: "detailed",
        }),
      });
      return NextResponse.json(res.data, { status: res.ok ? 200 : res.status });
    }

    if (action === "create_batch") {
      const topics = Array.isArray(body.topics) ? body.topics : [];
      const res = await fetchSeoWriter("/api/jobs/batch", {
        method: "POST",
        body: JSON.stringify({
          brandId: body.brandId,
          topics,
        }),
      });
      const createdData = res.data as { batchId?: string; id?: string };
      if (res.ok && body.autoGenerate && createdData?.batchId) {
        await fetchSeoWriter(`/api/jobs/batch/${createdData.batchId}/generate`, {
          method: "POST",
        });
      }
      return NextResponse.json(res.data, { status: res.ok ? 200 : res.status });
    }

    if (action === "generate_job") {
      const res = await fetchSeoWriter(`/api/jobs/${body.jobId}/generate`, { method: "POST" });
      return NextResponse.json(res.data, { status: res.ok ? 200 : res.status });
    }

    if (action === "publish_shopify") {
      // Prefer Mushroom Bot's OAuth-connected Shopify store directly (published: false Draft safety valve)
      const ws = await getWorkspaceState();
      const shopDomain = ws.connections.shopify.shopDomain || "";
      const shopifyToken = await getValidShopifyToken(shopDomain);

      if (shopifyToken && shopDomain) {
        const jobsRes = await fetchSeoWriter("/api/jobs");
        const rawJobs = Array.isArray(jobsRes.data)
          ? (jobsRes.data as SeoJobRaw[])
          : Array.isArray((jobsRes.data as { jobs?: SeoJobRaw[] })?.jobs)
          ? ((jobsRes.data as { jobs: SeoJobRaw[] }).jobs)
          : [];
        const job = rawJobs.find((j) => j.id === body.jobId);
        if (!job || !job.content) {
          return NextResponse.json({ error: "找不到该 SEO 文章内容" }, { status: 404 });
        }

        const client = new ShopifyClient(shopDomain, shopifyToken);
        const created = await client.createBlogArticleDraft({
          title: job.topic || job.metaTitle || job.metatitle || "Untitled Article",
          bodyHtml: markdownToSimpleHtml(job.content),
          summary: job.metaDescription || job.metadescription || undefined,
          handle: job.slug || undefined,
          authorName: ws.connections.shopify.storeName || "Left Glowing Editorial",
          imageUrl: job.thumbnailUrl || undefined,
          imageAlt: job.metaTitle || job.metatitle || job.topic || undefined,
        });
        return NextResponse.json({
          ok: true,
          via: "mushroom-bot-oauth",
          article: created,
          message: `已通过 OAuth 推入 Shopify 博客「${created.blogTitle}」草稿箱`,
        });
      }

      // Fallback to seo-writer's own Shopify endpoint
      const res = await fetchSeoWriter(`/api/jobs/${body.jobId}/publish/shopify`, {
        method: "POST",
        body: JSON.stringify({ published: false }),
      });
      return NextResponse.json(res.data, { status: res.ok ? 200 : res.status });
    }

    if (action === "repurpose") {
      const channel = body.channel === "youtube" ? "youtube" : "linkedin";
      const res = await fetchSeoWriter(`/api/jobs/${body.jobId}/repurpose/${channel}`, {
        method: "POST",
      });
      return NextResponse.json(res.data, { status: res.ok ? 200 : res.status });
    }

    return NextResponse.json({ error: "Unsupported SEO action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "seo-writer engine unreachable" },
      { status: 502 }
    );
  }
}
