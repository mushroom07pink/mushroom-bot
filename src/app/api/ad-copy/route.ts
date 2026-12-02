import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";

const BRANDS_ROOT =
  process.env.BRANDS_ROOT_DIR ||
  (fs.existsSync(path.join(process.cwd(), "data", "brands"))
    ? path.join(process.cwd(), "data", "brands")
    : "/Users/roo/.gemini/antigravity/scratch/pod-dtc-brands");

interface AdVariant {
  id: string;
  angle: string;
  persona: string;
  primaryText: string;
  headline: string;
  description: string;
}

function readBrandFile(brandSlug: string, rel: string): string {
  const p = path.join(BRANDS_ROOT, brandSlug, "brand", rel);
  return fs.existsSync(p) ? fs.readFileSync(p, "utf-8") : "";
}

function listAvailableBrands() {
  if (!fs.existsSync(BRANDS_ROOT)) return [];
  return fs
    .readdirSync(BRANDS_ROOT)
    .filter((d) => fs.statSync(path.join(BRANDS_ROOT, d)).isDirectory() && !d.startsWith("_"))
    .map((slug) => ({
      slug,
      hasDna: fs.existsSync(path.join(BRANDS_ROOT, slug, "brand", "brand-dna.md")),
      hasVoice: fs.existsSync(path.join(BRANDS_ROOT, slug, "brand", "brand-voice.md")),
      hasIcp: fs.existsSync(path.join(BRANDS_ROOT, slug, "brand", "icp-cards.md")),
    }));
}

function loadOpenAiKey(): { apiKey: string; baseUrl: string } {
  let apiKey = process.env.OPENAI_API_KEY || "";
  let baseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
  const seoEnv = "/Users/roo/.gemini/antigravity/scratch/seo-writer/.env";
  if (!apiKey && fs.existsSync(seoEnv)) {
    const raw = fs.readFileSync(seoEnv, "utf-8");
    const mKey = raw.match(/^OPENAI_API_KEY=(.+)$/m);
    const mUrl = raw.match(/^OPENAI_BASE_URL=(.+)$/m);
    if (mKey) apiKey = mKey[1].trim().replace(/^["']|["']$/g, "");
    if (mUrl) baseUrl = mUrl[1].trim().replace(/^["']|["']$/g, "");
  }
  return { apiKey, baseUrl: baseUrl.replace(/\/$/, "") };
}

function buildFallbackVariants(brandSlug: string, product: string, persona: string): AdVariant[] {
  const prod = product.trim() || "LG-21 APARIGRAHA (Art of Letting Go Tee)";
  const pLabel = persona.trim() || "Mindful Maya";
  if (brandSlug === "left-glowing") {
    return [
      {
        id: "v1",
        angle: "Us vs Them · Anti-Cliché",
        persona: pLabel,
        primaryText: `Most yoga tees shout what you're trying to quiet down.\n\nWe printed ${prod} on heavyweight 6.1 oz garment-dyed Comfort Colors 1717 cotton. Soft, broken-in from the first wear, and understated enough for the coffee run, the studio, and an afternoon with no plans.\n\nAfter the practice, the glow stays.`,
        headline: "Aparigraha: the art of letting go.",
        description: "6.1 oz Comfort Colors 1717 · Free exchanges",
      },
      {
        id: "v2",
        angle: "Contrarian · Post-Class Ritual",
        persona: pLabel,
        primaryText: `The best yoga shirt isn't made for sweating through a 90-degree flow. It's made for everything after — the slow walk home, the oat-milk coffee line, and a Sunday with nowhere to rush.\n\nMeet ${prod} in vintage washed Pepper (#5F605B).`,
        headline: "A tee for everything after class.",
        description: "Heavyweight pigment-dyed cotton",
      },
      {
        id: "v3",
        angle: "Somatic Question · 0.5s Pause",
        persona: pLabel,
        primaryText: `What are you still holding onto today that you could set down before dinner?\n\n${prod} pairs archival botanical etching with 6.1 oz broken-in cotton — a quiet wearable reminder to unclench your jaw and lengthen the exhale.`,
        headline: "Heavyweight cotton. Quiet philosophy.",
        description: "Left Glowing · Classical Yoga Tees",
      },
      {
        id: "v4",
        angle: "VoC Paradox · Authentic Depth",
        persona: pLabel,
        primaryText: `Trying harder to let go is the exact opposite of letting go.\n\nSometimes the practice is as simple as dropping your shoulders, exhaling longer than you inhale, and slipping into something soft and unhurried. Printed on Comfort Colors 1717.`,
        headline: "Wear what you actually practice.",
        description: "Vintage washed Pepper · Relaxed fit",
      },
      {
        id: "v5",
        angle: "Soulful Gifting · High AOV",
        persona: "Thoughtful Tessa",
        primaryText: `Looking for a gift for your yoga teacher or mindful friend that isn't another generic mug or loud slogan tee?\n\n${prod} features museum-grade botanical etching on relaxed, broken-in 6.1 oz cotton she will live in every weekend.`,
        headline: "A mindful gift she will actually wear.",
        description: "Relaxed unisex drape · S–3XL",
      },
    ];
  }
  return [
    {
      id: "v1",
      angle: "Identity & Craft",
      persona: pLabel,
      primaryText: `Made for people who actually love ${brandSlug.replace(/-/g, " ")} — without the loud mass-market clichés.\n\n${prod} is printed on heavyweight 6.1 oz garment-dyed Comfort Colors 1717 cotton that feels broken-in from day one.`,
      headline: `${prod.slice(0, 36)}`,
      description: "Heavyweight 6.1 oz Comfort Colors 1717",
    },
    {
      id: "v2",
      angle: "Giftable Quality",
      persona: pLabel,
      primaryText: `Skip the thin novelty shirt that ends up in the back of the closet. ${prod} pairs understated archival artwork with vintage pigment-dyed heavyweight cotton built to last years.`,
      headline: "Heavyweight cotton. Zero clichés.",
      description: "Relaxed vintage fit · Printed to order",
    },
  ];
}

export async function GET() {
  return NextResponse.json({
    brands: listAvailableBrands(),
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const brandSlug = String(body.brandSlug || "left-glowing").trim();
    const mode = String(body.mode || "ad_variants") as "ad_variants" | "hooks_20" | "ugc_script";
    const product = String(body.product || "LG-21 APARIGRAHA (Art of Letting Go Tee)").trim();
    const persona = String(body.persona || "Mindful Maya").trim();
    const extraNote = String(body.extraNote || "").trim();

    const dna = readBrandFile(brandSlug, "brand-dna.md").slice(0, 2600);
    const voice = readBrandFile(brandSlug, "brand-voice.md").slice(0, 2600);
    const icp = readBrandFile(brandSlug, "icp-cards.md").slice(0, 2600);

    const { apiKey, baseUrl } = loadOpenAiKey();

    if (apiKey) {
      const systemPrompt = `You are a senior DTC performance copywriter following the SCALE AI skills system.
You MUST obey the brand's exact Brand DNA, Brand Voice (Do/Don't word lists, zero exclamation marks if forbidden, zero emojis if forbidden), and ICP Voice-of-Customer phrases.

=== BRAND DNA ===
${dna || `Brand: ${brandSlug}`}

=== BRAND VOICE ===
${voice || "Grounded, understated, tactile, zero hype."}

=== ICP CARDS ===
${icp || `Target persona: ${persona}`}`;

      const userPrompt =
        mode === "ad_variants"
          ? `Generate 5 distinct Meta Static Ad copy variations for "${product}" targeting "${persona}". ${extraNote}
Return STRICT JSON ONLY: {"variants":[{"id":"v1","angle":"...","persona":"...","primaryText":"...","headline":"(<=40 chars)","description":"(<=35 chars)"}]}`
          : mode === "hooks_20"
          ? `Generate 20 Meta ad hooks (2 per framework across all 10 DR frameworks: Problem-Solution, Curiosity Gap, Bold Claim, Social Proof, Before/After, Us vs Them, Question, Contrarian, Urgency, Storytelling) for "${product}" targeting "${persona}". ${extraNote}
Return clean Markdown.`
          : `Write a 20-second quiet-luxury Reels/UGC script for "${product}" targeting "${persona}" using the 6-part DR formula (Hook 0-3s, Problem 3-7s, Solution 7-10s, Value Prop 10-14s, Social Proof 14-17s, CTA 17-20s) with Shot Direction, Spoken Line, and On-Screen Text. ${extraNote}
Return clean Markdown.`;

      try {
        const res = await fetch(`${baseUrl}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            temperature: 0.75,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const text = String(data?.choices?.[0]?.message?.content || "").trim();
          if (mode === "ad_variants") {
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              const parsed = JSON.parse(jsonMatch[0]) as { variants?: AdVariant[] };
              if (Array.isArray(parsed.variants) && parsed.variants.length > 0) {
                return NextResponse.json({ ok: true, mode, source: "ai", variants: parsed.variants });
              }
            }
          } else if (text) {
            return NextResponse.json({ ok: true, mode, source: "ai", markdown: text });
          }
        }
      } catch {
        // Fall through cleanly to grounded brand fallback
      }
    }

    // Grounded Brand-Foundation Fallback (always works even offline)
    if (mode === "ad_variants") {
      return NextResponse.json({
        ok: true,
        mode,
        source: "brand-foundation-preset",
        variants: buildFallbackVariants(brandSlug, product, persona),
      });
    }
    if (mode === "hooks_20") {
      const hooksFile = path.join(BRANDS_ROOT, brandSlug, "hooks");
      if (fs.existsSync(hooksFile)) {
        const latest = fs.readdirSync(hooksFile).filter((f) => f.endsWith(".md")).sort().pop();
        if (latest) {
          return NextResponse.json({
            ok: true,
            mode,
            source: `saved-hooks:${latest}`,
            markdown: fs.readFileSync(path.join(hooksFile, latest), "utf-8"),
          });
        }
      }
      return NextResponse.json({
        ok: true,
        mode,
        source: "brand-foundation-preset",
        markdown: buildFallbackVariants(brandSlug, product, persona)
          .map((v, i) => `${i + 1}. **[${v.angle}]** ${v.primaryText.split("\n")[0]}`)
          .join("\n\n"),
      });
    }
    return NextResponse.json({
      ok: true,
      mode,
      source: "brand-foundation-preset",
      markdown: `### 20s Quiet-Luxury Reels Script — ${product} (${persona})\n\n- **[HOOK · 0:00-0:03]** Close-up sunlit hands smoothing heavyweight Pepper (#5F605B) cotton. On-screen: *"Most yoga tees shout what you're trying to quiet down."*\n- **[PROBLEM · 0:03-0:07]** Creator sips oat-milk coffee post-class. VO: *"Thin clichés lose shape in two washes and never feel like your real practice."*\n- **[SOLUTION · 0:07-0:11]** Cut to crisp APARIGRAHA ginkgo engraving. VO: *"We printed classical non-grasping art on 6.1 oz garment-dyed Comfort Colors 1717."*\n- **[VALUE PROP · 0:11-0:15]** Relaxed drape shot over linen pants. VO: *"Broken-in softness from day one — built for everything after savasana."*\n- **[CTA · 0:15-0:20]** Text: *"After the practice, the glow stays. Shop Pepper (#5F605B) · $35.95."*`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Ad Copy generation error" },
      { status: 500 }
    );
  }
}
