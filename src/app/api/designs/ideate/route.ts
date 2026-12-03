import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { DATA_ROOT, getWorkspaceState } from "@/lib/store";

export interface CuratedDesignConcept {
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

function loadEnvKey(varName: string): string {
  if (process.env[varName]) return process.env[varName]!.trim();
  try {
    const envPath = "/Users/roo/.gemini/antigravity/scratch/seo-writer/.env";
    if (fs.existsSync(envPath)) {
      for (const l of fs.readFileSync(envPath, "utf-8").split("\n")) {
        if (l.trim().startsWith(`${varName}=`)) {
          return l.trim().split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "");
        }
      }
    }
  } catch {
    // ignore
  }
  return "";
}

export async function POST(request: Request) {
  const ws = await getWorkspaceState();
  const body = await request.json().catch(() => ({}));
  const brandId = String(body.brandId || ws.activeBrandId || "default");
  const count = Math.min(8, Math.max(4, Number(body.count || 6)));

  // 1. Load Step 1 Brand Strategy (or Left Glowing Brand DNA fallback)
  const safeId = brandId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const strategyPath = path.join(DATA_ROOT, "strategies", `${safeId}.json`);
  let strategyText = "";
  let nicheLabel = ws.brandSettings.brandName;

  if (fs.existsSync(strategyPath)) {
    try {
      const st = JSON.parse(fs.readFileSync(strategyPath, "utf-8"));
      nicheLabel = st.niche || ws.brandSettings.brandName;
      strategyText = JSON.stringify({
        brandName: st.brandName,
        niche: st.niche,
        positioning: st.brandPositioning,
        painPoints: st.marketResearch?.painPoints,
        pillars: st.growthStrategy?.contentPillars,
      });
    } catch {
      // ignore
    }
  }

  if (!strategyText) {
    // Fallback to bundled Left Glowing brand-dna.md if present
    const lgDna = path.join(DATA_ROOT, "brands", "left-glowing", "brand", "brand-dna.md");
    if (fs.existsSync(lgDna)) {
      strategyText = fs.readFileSync(lgDna, "utf-8").slice(0, 2600);
      nicheLabel = "Quiet-Luxury Meditation, Breathwork & Classical Yoga Apparel";
    } else {
      strategyText = `Brand: ${ws.brandSettings.brandName} | Garment: ${ws.brandSettings.garmentName}`;
    }
  }

  const paletteNames = ws.brandSettings.palette.map((c) => `${c.name}(${c.isDark ? "dark" : "light"})`).join(", ");
  const openaiKey = loadEnvKey("OPENAI_API_KEY");
  const openaiBase = (loadEnvKey("OPENAI_BASE_URL") || "https://api.openai.com/v1").replace(/\/$/, "");

  if (openaiKey) {
    try {
      const res = await fetch(`${openaiBase}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.75,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "You are a world-class DTC Apparel Art Director using the Design Gem Equation (Print Press Style + Art Style + Mood) and DesignGPT v2 Structured Prompting (TEXT -> SCENE <=4-5 elements -> STYLE -> MOOD). CRITICAL RULES: NEVER put the brand name on the shirt graphic; NEVER use cheesy clichés or gradients; EVERY concept must have a DISTINCT art medium and composition so no two shirts look like the same template. Return ONLY valid JSON.",
            },
            {
              role: "user",
              content: `Based on this Brand Strategy & Positioning:\n${strategyText}\n\nAvailable garment colors: ${paletteNames}\n\nCurate ${count} distinct, high-converting single-SKU t-shirt design concepts. Return JSON:\n{\n  "concepts": [\n    {\n      "id": "c1",\n      "pillar": "Content Pillar Name",\n      "title": "Short English Product Title (3-5 words)",\n      "headlineText": "Exact short English text printed on shirt (or 'NO TEXT' for pure art)",\n      "conceptZh": "中文设计创意说明 + 为什么目标客群会买单（1-2句）",\n      "artMedium": "Distinct medium e.g. Botanical Etching / Archival Line Engraving / Minimalist Letterpress / Vintage Woodblock",\n      "recommendedTrack": "dark or light",\n      "heroColor": "One color name from available colors",\n      "structuredPrompt": "DesignGPT v2 prompt in English: TEXT: '...' SCENE: (<=4-5 concrete visual elements, centered composition) STYLE: (exact print press + art style, flat solid ink, zero gradients, no mockup, no t-shirt) MOOD: (...)"\n    }\n  ]\n}`,
            },
          ],
        }),
      });

      if (res.ok) {
        const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const parsed = JSON.parse(json.choices?.[0]?.message?.content || "{}");
        if (Array.isArray(parsed.concepts) && parsed.concepts.length) {
          return NextResponse.json({
            ok: true,
            source: "ai",
            nicheLabel,
            concepts: parsed.concepts,
          });
        }
      }
    } catch (err) {
      console.error("[Designs Ideate] fallback:", err);
    }
  }

  // Deterministic quiet-luxury curated fallback
  const fallback: CuratedDesignConcept[] = [
    {
      id: "c1",
      pillar: "SUTRA",
      title: "Aparigraha Letting Go",
      headlineText: "APARIGRAHA",
      conceptZh: "《瑜伽经》非执着哲学：摊开的双手轻轻放飞三片蚀刻银杏叶，静奢克制、极具辨识度。",
      artMedium: "19th-Century Botanical Etching",
      recommendedTrack: "dark",
      heroColor: "Pepper",
      structuredPrompt:
        "TEXT: 'APARIGRAHA' in refined editorial serif capitals beneath the illustration. SCENE: Two serene open upward palms gently releasing three delicate etched ginkgo leaves floating upward, centered balanced composition with generous negative space. STYLE: 19th-century archival copperplate botanical engraving, crisp fine linework, flat single-color screenprint ink, zero gradients. MOOD: Quiet luxury stillness and unhurried grace.",
    },
    {
      id: "c2",
      pillar: "PRANA",
      title: "Exhale Longer Cadence",
      headlineText: "INHALE 4 · EXHALE 6",
      conceptZh: "科学长呼气放松神经系统：极简呼吸波纹与细衬线节奏标注，冥想与普拉提人群极易产生共鸣。",
      artMedium: "Minimalist Editorial Letterpress",
      recommendedTrack: "light",
      heroColor: "Ivory",
      structuredPrompt:
        "TEXT: 'INHALE 4 · EXHALE 6' in clean spaced editorial serif above a minimalist caption 'THE ART OF SLOWING DOWN'. SCENE: One continuous graceful sinusoidal breath line transitioning from a tight wave to a long calm horizon wave, minimalist geometric balance. STYLE: Archival Swiss letterpress print, crisp flat monochrome ink, zero gradients. MOOD: Grounded somatic calm.",
    },
    {
      id: "c3",
      pillar: "STILLNESS",
      title: "You Are The Sky",
      headlineText: "YOU ARE THE SKY.",
      conceptZh: "冥想经典隐喻「你是天空，念头只是云」：纯概念排版 + 极简云线，四季实穿百搭。",
      artMedium: "Conceptual Typography & Fine Line",
      recommendedTrack: "dark",
      heroColor: "Moss",
      structuredPrompt:
        "TEXT: 'YOU ARE THE SKY.' in refined high-contrast editorial serif, with tiny spaced subtext 'EVERYTHING ELSE IS JUST THE WEATHER.' below. SCENE: A single delicate horizontal horizon line with two subtle minimalist drifting cloud contours above it. STYLE: Modern museum gallery print typography, flat solid ink, zero gradients. MOOD: Expansive quiet clarity.",
    },
    {
      id: "c4",
      pillar: "LIGHTNESS",
      title: "Mentally Already In Savasana",
      headlineText: "MENTALLY ALREADY IN SAVASANA",
      conceptZh: "修行者克制干幽默：不用任何土味卡通，靠高级活版弧形排版制造懂行人的会心一笑，送礼转化极高。",
      artMedium: "Archival Bookplate Typography",
      recommendedTrack: "light",
      heroColor: "Bay",
      structuredPrompt:
        "TEXT: 'MENTALLY ALREADY IN SAVASANA' arranged in a refined slightly arched editorial serif composition with a tiny delicate botanical sprig ornament centered below. SCENE: Pure typographic bookplate layout with crisp kerning and museum-grade proportions. STYLE: Vintage archival letterpress print, flat single-color ink, zero gradients. MOOD: Dry, understated practitioner wit.",
    },
  ];

  return NextResponse.json({
    ok: true,
    source: "template",
    nicheLabel,
    concepts: fallback,
  });
}
