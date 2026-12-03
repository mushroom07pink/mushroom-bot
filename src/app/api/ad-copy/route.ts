import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { DATA_ROOT, getWorkspaceState } from "@/lib/store";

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

/**
 * Pure, niche-agnostic Direct Response Meta Ad Copy & Hook Methodology
 * (distilled from SCALE 10-Framework Hook Writer + Static Ad Copy Triad).
 * Adapts dynamically to ANY brand, ANY niche, and ANY target persona.
 */
const UNIVERSAL_DR_METHODOLOGY = `
=== UNIVERSAL 10-FRAMEWORK DIRECT RESPONSE AD COPY METHODOLOGY (NICHE-AGNOSTIC) ===

CORE PRINCIPLE:
- Brand DNA / Strategy = WHAT you write about (differentiators, product proof, category positioning).
- Brand Voice = HOW you write (sentence length, punctuation, formality, Do/Don't word lists).
- ICP / Audience = WHO you write to (observed daily pain, real voice-of-customer phrasing, buying triggers, objections).

THE 10 PROVEN DIRECT RESPONSE HOOK FRAMEWORKS:
1. Problem-Solution (Cold): [Observed specific daily pain] -> [implied solution without revealing all]
2. Curiosity Gap (Cold/Clicks): [Specific open information loop] -> [implied valuable reveal]
3. Bold Claim (Cold/Proof): [Specific provable spec, material, or concrete outcome] -> [credibility anchor]
4. Social Proof (Warm/Retargeting): [Specific customer quote or real reaction] -> [implied "you could too"]
5. Before/After (Warm): [Relatable current state] -> [achievable desired daily state]
6. Us vs Them (Mid-Funnel/Differentiation): [What generic mass-market alternatives get wrong — never name competitors] -> [what this brand does instead]
7. Question (Mid-Funnel): [Mind-reading question the buyer is already asking themselves] -> [implied answer]
8. Contrarian (Cold/Authority): [Challenge a widely held category cliché] -> [smart, defensible alternative]
9. Urgency (Bottom-Funnel/Retargeting): [Genuine seasonal, gifting, or ritual reason to act now — NEVER fake countdown hype]
10. Storytelling (Cold/Emotional): [Specific visual moment or lived scene] -> [natural bridge to the product]

META AD COPY TRIAD & SYMBOL DISCIPLINE:
- Primary Text (正文):
  1) Open with a 1–2 sentence scroll-stopping hook (works in the first 3 seconds of attention).
  2) Follow with 2–3 crisp, scannable proof lines using concrete physical/material details (fabric weight, craft, fit, use-case) rather than vague adjectives.
  3) Tasteful Symbols: weave in 2–4 clean, charming, niche-appropriate editorial symbols (e.g. minimal typographic markers like ✦ ◌ 〰 · paired with 1–2 subtle category-matched icons) to improve visual rhythm and thumb-stop appeal — NEVER spammy dropshipping clusters (never 🔥😱💯🚨).
  4) Close with 1 grounded brand-true sign-off line.
- Headline (标题): <= 40 characters (ideally under 8 words), punchy identity/benefit anchor + 1 tasteful symbol.
- Description (描述): <= 35 characters, concrete material/price/shipping/trust proof + 1 subtle separator.

STRICT ANTI-CLICHÉ GUARDRAILS:
- NEVER write generic openers like "Shop now", "Limited time offer", "High quality", or "Check this out".
- NEVER make unverified medical or clinical cure claims.
- NEVER stack exclamation marks (!!!) or fake urgency countdowns.
`;

function readBrandFile(brandSlug: string, rel: string): string {
  const p = path.join(BRANDS_ROOT, brandSlug, "brand", rel);
  return fs.existsSync(p) ? fs.readFileSync(p, "utf-8") : "";
}

function readStep1StrategyContext(brandId: string): string {
  const safeId = brandId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const strategyPath = path.join(DATA_ROOT, "strategies", `${safeId}.json`);
  if (!fs.existsSync(strategyPath)) return "";
  try {
    const st = JSON.parse(fs.readFileSync(strategyPath, "utf-8"));
    return JSON.stringify(
      {
        brandName: st.brandName,
        niche: st.niche,
        positioning: st.positioning,
        brandVoice: st.brandVoice,
        icp: st.icp,
        differentiators: st.differentiators,
        forbiddenTones: st.forbiddenTones,
      },
      null,
      2
    ).slice(0, 3200);
  } catch {
    return "";
  }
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
  const candidates = [
    path.join(process.cwd(), ".env.local"),
    path.join(process.cwd(), ".env"),
    "/Users/roo/.gemini/antigravity/scratch/seo-writer/.env",
  ];
  for (const envPath of candidates) {
    if (apiKey) break;
    if (fs.existsSync(envPath)) {
      const raw = fs.readFileSync(envPath, "utf-8");
      const mKey = raw.match(/^OPENAI_API_KEY=(.+)$/m);
      const mUrl = raw.match(/^OPENAI_BASE_URL=(.+)$/m);
      if (mKey) apiKey = mKey[1].trim().replace(/^["']|["']$/g, "");
      if (mUrl) baseUrl = mUrl[1].trim().replace(/^["']|["']$/g, "");
    }
  }
  return { apiKey, baseUrl: baseUrl.replace(/\/$/, "") };
}

function buildUniversalFallbackVariants(
  brandLabel: string,
  product: string,
  persona: string,
  garmentName: string
): AdVariant[] {
  const prod = product.trim() || `${brandLabel} Flagship Graphic Tee`;
  const pLabel = persona.trim() || "Core Brand Buyer";
  const blank = garmentName || "heavyweight 6.1 oz garment-dyed cotton";

  return [
    {
      id: "v1",
      angle: "Us vs Them · Cold Prospecting",
      persona: pLabel,
      primaryText: `Most mass-market graphic tees in this niche feel loud, thin, and disposable. 〰\n\nWe created ${prod} with understated archival art on ${blank} — built to feel broken-in from the first wear.\n\n✦ Heavyweight structured drape (never sheer or clingy)\n◌ Soft vintage garment-dyed finish\n〰 Designed for people who actually live the craft`,
      headline: `${prod.slice(0, 34)} ✦`,
      description: `Heavyweight Cotton ◌ Built to Last`,
    },
    {
      id: "v2",
      angle: "Problem-Solution · Cold Prospecting",
      persona: pLabel,
      primaryText: `Tired of scrolling endless generic clipart tees you would never actually wear out of the house. ◌\n\nMeet ${prod}:\n✦ Thoughtful, niche-true artwork with zero clichés\n◌ Printed on ${blank}\n〰 Relaxed unisex fit that only gets softer with every wash`,
      headline: `Heavyweight Cotton. Zero Clichés. ✦`,
      description: `Relaxed Unisex Fit 〰 Ships Fast`,
    },
    {
      id: "v3",
      angle: "Contrarian · Mid-Funnel Authority",
      persona: pLabel,
      primaryText: `The best niche apparel does not need to shout from across the room. 〰\n\nIt works like a quiet nod between people who genuinely care about the details. ${prod} pairs refined artwork with ${blank} you will reach for every weekend.`,
      headline: `Made for People Who Know ◌`,
      description: `Understated Craft ✦ Everyday Comfort`,
    },
    {
      id: "v4",
      angle: "Storytelling · Emotional Resonance",
      persona: pLabel,
      primaryText: `You know that one tee at the top of your drawer — the one you reach for on slow mornings, coffee runs, and unhurried weekends. ◌\n\nWe designed ${prod} on ${blank} to become that exact piece from day one. ✦`,
      headline: `Your New Favorite Everyday Tee ✦`,
      description: `Broken-In From Day One ◌ Unisex Fit`,
    },
    {
      id: "v5",
      angle: "Thoughtful Gift · High AOV / Retargeting",
      persona: pLabel,
      primaryText: `Looking for a gift that feels genuinely personal — not another forgettable mug or generic novelty item. ✦\n\n${prod} combines meaningful niche storytelling with ${blank} and an effortless relaxed unisex fit.\n\n◌ Fair warning: most people end up keeping one for themselves too. 〰`,
      headline: `A Gift They Will Actually Wear ✦`,
      description: `Easy Relaxed Sizing ◌ Boutique Quality`,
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
    const ws = await getWorkspaceState();
    const body = await request.json();
    const brandSlug = String(body.brandSlug || ws.activeBrandId || "default").trim();
    const mode = String(body.mode || "ad_variants") as "ad_variants" | "hooks_20" | "ugc_script";
    const product = String(body.product || `${ws.brandSettings.brandName} Flagship Tee`).trim();
    const persona = String(body.persona || "Core Target Customer").trim();
    const extraNote = String(body.extraNote || "").trim();

    const dna = readBrandFile(brandSlug, "brand-dna.md").slice(0, 2600);
    const voice = readBrandFile(brandSlug, "brand-voice.md").slice(0, 2600);
    const icp = readBrandFile(brandSlug, "icp-cards.md").slice(0, 2600);
    const step1Strategy = readStep1StrategyContext(ws.activeBrandId || brandSlug);

    const brandLabel = ws.brandSettings.brandName || brandSlug.replace(/-/g, " ");
    const garmentName = ws.brandSettings.garmentName || "Comfort Colors 1717 (6.1 oz garment-dyed cotton)";
    const { apiKey, baseUrl } = loadOpenAiKey();

    if (apiKey) {
      const systemPrompt = `You are a senior DTC performance copywriter applying a pure, universal Direct Response methodology to ANY brand and ANY niche.
Always adapt 100% to the active brand's own niche, voice, and ICP below — never introduce assumptions from any other category.

${UNIVERSAL_DR_METHODOLOGY}

=== ACTIVE BRAND CONTEXT ===
Brand Name: ${brandLabel}
Garment Blank: ${garmentName}

${step1Strategy ? `=== STEP 1 STRATEGY (LIVE) ===\n${step1Strategy}\n` : ""}
${dna ? `=== BRAND DNA ===\n${dna}\n` : ""}
${voice ? `=== BRAND VOICE ===\n${voice}\n` : ""}
${icp ? `=== ICP CARDS ===\n${icp}\n` : ""}`;

      const userPrompt =
        mode === "ad_variants"
          ? `Using the 10-Framework Direct Response Methodology, generate 5 distinct high-converting Meta Ad Copy Triads (covering Us vs Them, Problem-Solution, Contrarian, Storytelling, and Social Proof / Gifting) for "${product}" targeting "${persona}". ${extraNote}
Include tasteful, niche-appropriate editorial symbols (e.g. ✦ ◌ 〰 plus 1–2 subtle category-matched icons) for visual rhythm, while respecting the brand's tone and avoiding spammy hype.
Return STRICT JSON ONLY: {"variants":[{"id":"v1","angle":"Framework · Funnel Stage","persona":"...","primaryText":"(Hook + scannable proof lines with tasteful symbols + closing line)","headline":"(<=40 chars + 1 subtle symbol)","description":"(<=35 chars concrete proof)"}]}`
          : mode === "hooks_20"
          ? `Using the 10-Framework Direct Response Methodology, generate:
1. 20 Meta ad hooks (2 per framework across all 10 DR frameworks: Problem-Solution, Curiosity Gap, Bold Claim, Social Proof, Before/After, Us vs Them, Question, Contrarian, Urgency, Storytelling) for "${product}" targeting "${persona}".
2. A "Top 5 Recommendations" section (1-sentence rationale per pick).
3. Full ready-to-launch Meta Ad Copy Triads (Primary Text + Headline + Description with tasteful niche-appropriate symbols) for those Top 5 hooks.
${extraNote}
Return clean Markdown.`
          : `Write a 20-second native-feeling UGC / Reels ad script for "${product}" targeting "${persona}" using the 6-part Direct Response formula (Hook 0-3s, Problem 3-7s, Solution 7-10s, Value Prop 10-14s, Social Proof 14-17s, CTA 17-20s) with Shot Direction, Spoken Line, and On-Screen Text. ${extraNote}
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
        // Fall through cleanly to universal methodology fallback
      }
    }

    // Pure universal methodology fallback (zero niche hardcoding)
    const fallbackVariants = buildUniversalFallbackVariants(brandLabel, product, persona, garmentName);
    if (mode === "ad_variants") {
      return NextResponse.json({
        ok: true,
        mode,
        source: "universal-dr-methodology",
        variants: fallbackVariants,
      });
    }
    if (mode === "hooks_20") {
      return NextResponse.json({
        ok: true,
        mode,
        source: "universal-dr-methodology",
        markdown: fallbackVariants
          .map(
            (v, i) =>
              `### ${i + 1}. ${v.angle}\n**Primary Text:**\n${v.primaryText}\n\n**Headline:** ${v.headline}\n\n**Description:** ${v.description}`
          )
          .join("\n\n---\n\n"),
      });
    }
    return NextResponse.json({
      ok: true,
      mode,
      source: "universal-dr-methodology",
      markdown: `### 20s Direct-Response UGC Script — ${product} (${persona})\n\n- **[HOOK · 0:00-0:03]** Tactile close-up of ${garmentName} fabric texture. On-screen: *"Most tees in this space shout. This one speaks quietly."*\n- **[PROBLEM · 0:03-0:07]** Creator contrasts a thin generic tee vs heavyweight cotton. VO: *"Thin mass-market prints lose shape in two washes and never match your actual taste."*\n- **[SOLUTION · 0:07-0:11]** Reveal crisp chest artwork of ${product}. VO: *"That is why ${brandLabel} prints understated art on ${garmentName}."*\n- **[VALUE PROP · 0:11-0:15]** Natural lifestyle fit check. VO: *"Broken-in softness from day one with a relaxed unisex drape."*\n- **[CTA · 0:15-0:20]** On-screen: *"${product} ✦ Tap to see all colors."*`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Ad Copy generation error" },
      { status: 500 }
    );
  }
}
