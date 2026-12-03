import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { generateAiImage } from "@/lib/ai-image";
import { DATA_ROOT, getWorkspaceState, OUTPUT_DIR, resolveDataFilePath } from "@/lib/store";

const ASSETS_DIR = path.join(OUTPUT_DIR, "brand-assets");
const ASSETS_META = path.join(DATA_ROOT, "brand-assets.json");

export interface BrandVisualAsset {
  id: string;
  brandId: string;
  assetType: "desktop_hero_lifestyle" | "desktop_hero_flatlay" | "mobile_hero" | "collection_cover" | "brand_story";
  label: string;
  aspectRatio: string;
  imageUrl: string;
  prompt: string;
  createdAt: string;
}

function loadFalKey(): string {
  if (process.env.FAL_API_KEY) return process.env.FAL_API_KEY.trim();
  if (process.env.FAL_KEY) return process.env.FAL_KEY.trim();
  try {
    const envPath = "/Users/roo/.gemini/antigravity/scratch/seo-writer/.env";
    if (fs.existsSync(envPath)) {
      for (const line of fs.readFileSync(envPath, "utf-8").split("\n")) {
        if (line.trim().startsWith("FAL_API_KEY=")) {
          return line.trim().split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "");
        }
      }
    }
  } catch {
    // ignore
  }
  return "";
}

function readAssets(): BrandVisualAsset[] {
  if (!fs.existsSync(ASSETS_META)) return [];
  try {
    return JSON.parse(fs.readFileSync(ASSETS_META, "utf-8")) as BrandVisualAsset[];
  } catch {
    return [];
  }
}

function writeAssets(items: BrandVisualAsset[]) {
  if (!fs.existsSync(DATA_ROOT)) fs.mkdirSync(DATA_ROOT, { recursive: true });
  fs.writeFileSync(ASSETS_META, JSON.stringify(items, null, 2), "utf-8");
}

export async function GET(request: Request) {
  const ws = await getWorkspaceState();
  const reqUrl = new URL(request.url);
  const brandId = reqUrl.searchParams.get("brandId") || ws.activeBrandId || "default";
  const all = readAssets();
  return NextResponse.json({
    assets: all.filter((a) => a.brandId === brandId || a.brandId === "all"),
  });
}

export async function POST(request: Request) {
  const ws = await getWorkspaceState();
  const body = await request.json();

  const brandId = String(body.brandId || ws.activeBrandId || "default");
  const brandName = String(body.brandName || ws.brandSettings.brandName || "Brand").trim();
  const assetType = (body.assetType || "desktop_hero_lifestyle") as BrandVisualAsset["assetType"];
  const brandAesthetic = String(
    body.brandAesthetic ||
      "Quiet-luxury editorial lifestyle photography, warm natural golden morning light, linen & travertine textures, authentic 35mm film grain"
  ).trim();
  const nicheContext = String(body.nicheContext || "mindful everyday apparel").trim();
  const referenceImageUrl = String(body.referenceImageUrl || "").trim();

  const presetMap: Record<
    BrandVisualAsset["assetType"],
    { label: string; aspect: string; promptBase: string }
  > = {
    desktop_hero_lifestyle: {
      label: "桌面端实穿 Hero 大图 (16:9)",
      aspect: "16:9",
      promptBase:
        "Wide 16:9 editorial website hero banner photograph (single seamless photo, NO collage). Subject positioned on the right half in a sunlit real-world lifestyle setting (boutique cafe / studio doorway) wearing the featured garment naturally with the chest graphic crisp and unobstructed. The entire left 45% is warm sunlit textured wall with soft organic shadows—clean negative space reserved for website hero headline and CTA button.",
    },
    desktop_hero_flatlay: {
      label: "桌面端真印花平铺 Hero (16:9)",
      aspect: "16:9",
      promptBase:
        "Wide 16:9 editorial top-down flatlay website hero banner (single seamless photo). Unfolded heavyweight garment placed cleanly on the right 55% of a warm natural stone/linen surface with loose rolled sleeves and natural lower hem drape (no knotted hem), subtle niche lifestyle props strictly in the far bottom-right corner. Left 45% is clean sunlit textured surface with soft botanical shadows for website headline text.",
    },
    mobile_hero: {
      label: "手机端竖版 Hero 头图 (4:5)",
      aspect: "4:5",
      promptBase:
        "Single continuous seamless 4:5 vertical mobile hero campaign photograph (NO split screen, NO horizontal seam). High-ceiling sunlit warm plaster wall occupying the clean upper third for mobile headline overlay; subject standing naturally in the lower two-thirds wearing the featured graphic tee clearly visible and unobstructed.",
    },
    collection_cover: {
      label: "系列合集封面图 (4:3)",
      aspect: "4:3",
      promptBase:
        "Editorial 4:3 Shopify collection cover banner photograph showing a neatly curated fold/stack or editorial still-life of heavyweight garment-dyed tees in muted earthy tones alongside tactile natural materials, soft window daylight, clean boutique brand feel.",
    },
    brand_story: {
      label: "品牌故事 About Us 配图 (4:3)",
      aspect: "4:3",
      promptBase:
        "Intimate 4:3 quiet-luxury editorial brand story photograph capturing tactile cotton fabric texture, sunlit studio craft table, morning ritual atmosphere, authentic 35mm film warmth, zero text or watermarks.",
    },
  };

  const spec = presetMap[assetType] || presetMap.desktop_hero_lifestyle;
  const fullPrompt = `${spec.promptBase} Brand: ${brandName}. Niche & story: ${nicheContext}. Visual direction: ${brandAesthetic}. Shot on Canon EOS R5 full-frame camera with Canon RF 50mm f/1.2L lens, ISO 100, crisp tack-sharp editorial focus, rich tactile fabric detail, zero softness, zero extra text, logos, or watermarks.`;

  try {
    let refDataUri: string | undefined;
    let effectivePrompt = fullPrompt;

    // If user selected a real composited product image as reference, pass it so the real graphic appears on the Hero!
    if (referenceImageUrl) {
      let dataUri = referenceImageUrl;
      if (referenceImageUrl.startsWith("/api/files/")) {
        const localPath = resolveDataFilePath(referenceImageUrl);
        if (localPath && fs.existsSync(localPath)) {
          const ext = path.extname(localPath).toLowerCase() === ".png" ? "image/png" : "image/jpeg";
          dataUri = `data:${ext};base64,${fs.readFileSync(localPath).toString("base64")}`;
        }
      }
      refDataUri = dataUri;
      effectivePrompt = `${fullPrompt} IMPORTANT: Keep the EXACT garment color and EXACT chest graphic artwork from the reference image 100% sharp, legible, and unaltered on the shirt.`;
    }

    const gen = await generateAiImage({
      prompt: effectivePrompt,
      aspectRatio: spec.aspect as "1:1" | "16:9" | "4:5" | "4:3",
      resolution: "4K",
      outputFormat: "png",
      referenceDataUri: refDataUri,
    });

    const buf = gen.buffer;
    if (!fs.existsSync(ASSETS_DIR)) fs.mkdirSync(ASSETS_DIR, { recursive: true });

    const filename = `${assetType}-${Date.now().toString(36)}.png`;
    fs.writeFileSync(path.join(ASSETS_DIR, filename), buf);

    const record: BrandVisualAsset = {
      id: `asset-${Date.now().toString(36)}`,
      brandId,
      assetType,
      label: spec.label,
      aspectRatio: spec.aspect,
      imageUrl: `/api/files/output/brand-assets/${filename}`,
      prompt: fullPrompt,
      createdAt: new Date().toISOString(),
    };

    const existing = readAssets();
    existing.unshift(record);
    writeAssets(existing.slice(0, 60));

    return NextResponse.json({ ok: true, asset: record });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "官网素材生成失败" },
      { status: 500 }
    );
  }
}
