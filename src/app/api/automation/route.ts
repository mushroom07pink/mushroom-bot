import fs from "fs";
import path from "path";
import sharp from "sharp";
import JSZip from "jszip";
import { NextResponse } from "next/server";
import { generateDualTrackInkPng } from "@/lib/mockup-engine";
import {
  getWorkspaceState,
  renderDesignMockups,
  resolveDataFilePath,
  saveWorkspaceState,
  UPLOADS_DIR,
} from "@/lib/store";
import type { DesignAsset, ProductRecord } from "@/lib/types";

export interface AutomationIdea {
  id: string;
  pillar: "IDENTITY" | "WIT" | "LIFESTYLE" | "GIFTABLE";
  title: string;
  headline: string;
  subtitle: string;
  art_prompt: string;
  mode: "typography_arc" | "typography_line" | "typography_clean";
  shopify_story: string;
  fb_hook: string;
  pinterest_title: string;
  tags: string[];
}

function buildGenericFallbackIdeas(
  niche: string,
  theme: string,
  brandName: string,
  count: number
): AutomationIdea[] {
  const cleanNiche = niche.trim() || "Minimalist Lifestyle";
  const cleanTheme = theme.trim() || "Weekend Drop";
  const prefix = cleanNiche
    .replace(/[^a-zA-Z0-9]+/g, "")
    .slice(0, 4)
    .toUpperCase() || "POD";

  const templates: AutomationIdea[] = [
    {
      id: `${prefix}-ID-01`,
      pillar: "IDENTITY",
      title: `${cleanNiche} Club Archival`,
      headline: `${cleanNiche.toUpperCase().slice(0, 16)} CLUB`,
      subtitle: `${cleanTheme.toUpperCase().slice(0, 26)} · EST. 2026`,
      art_prompt: `Minimalist vintage botanical engraving emblem for "${cleanNiche}", crisp single-color ink on pure white background, clean edges, no rectangular border, apparel print ready.`,
      mode: "typography_arc",
      shopify_story: `Designed for true ${cleanNiche} enthusiasts. Heavyweight garment-dyed cotton with timeless archival typography.`,
      fb_hook: `Finally, ${cleanNiche} apparel that actually looks good outside the hobby.`,
      pinterest_title: `${cleanNiche} Minimalist Heavyweight Tee | ${brandName}`,
      tags: [cleanNiche.toLowerCase(), "minimalist tee", "garment dyed", "club tee"],
    },
    {
      id: `${prefix}-WIT-02`,
      pillar: "WIT",
      title: `Quietly Obsessed ${cleanNiche}`,
      headline: "QUIETLY OBSESSED",
      subtitle: `${cleanNiche.toUpperCase().slice(0, 22)} · ZERO APOLOGIES`,
      art_prompt: `Clean editorial serif typography with tiny minimal icon representing ${cleanNiche}, high contrast, pure white background, ready for DTG t-shirt printing.`,
      mode: "typography_clean",
      shopify_story: `Understated insider humor made for people who take ${cleanNiche} seriously without shouting about it.`,
      fb_hook: `If you know, you know — the softest heavyweight tee for ${cleanNiche} lovers.`,
      pinterest_title: `Subtle ${cleanNiche} Humor Heavyweight Cotton Shirt | ${brandName}`,
      tags: [cleanNiche.toLowerCase(), "insider humor", "gift tee", "heavyweight cotton"],
    },
    {
      id: `${prefix}-LIFE-03`,
      pillar: "LIFESTYLE",
      title: `Slow Mornings ${cleanNiche}`,
      headline: "SLOW MORNINGS",
      subtitle: `${cleanNiche.toUpperCase().slice(0, 20)} · BETTER DAYS`,
      art_prompt: `Minimalist horizon line illustration paired with clean serif lettering for ${cleanNiche} weekend lifestyle, pure solid background, zero clutter.`,
      mode: "typography_line",
      shopify_story: `Built for unhurried weekends and everyday comfort. Pre-shrunk ring-spun cotton that gets softer every wash.`,
      fb_hook: `Your new go-to weekend uniform for slow mornings and ${cleanNiche}.`,
      pinterest_title: `Slow Morning ${cleanNiche} Aesthetic Boxy Tee | ${brandName}`,
      tags: [cleanNiche.toLowerCase(), "weekend style", "slow living", "boxy tee"],
    },
    {
      id: `${prefix}-GIFT-04`,
      pillar: "GIFTABLE",
      title: `Certified ${cleanNiche} Edition`,
      headline: "FIELD NOTES",
      subtitle: `${cleanNiche.toUpperCase().slice(0, 20)} · VOL. IV`,
      art_prompt: `Museum field-guide style minimalist illustration for ${cleanNiche}, fine line art, clean solid background, high-resolution apparel graphic.`,
      mode: "typography_clean",
      shopify_story: `A thoughtful, gift-ready heavyweight tee crafted for anyone passionate about ${cleanNiche}.`,
      fb_hook: `Looking for a gift they will actually wear every week? Start here.`,
      pinterest_title: `Best Gift for ${cleanNiche} Lovers | Premium Heavyweight Tee`,
      tags: [cleanNiche.toLowerCase(), "gift idea", "archival print", "unisex tee"],
    },
    {
      id: `${prefix}-ID-05`,
      pillar: "IDENTITY",
      title: `Local ${cleanNiche} Society`,
      headline: "LOCAL SOCIETY",
      subtitle: `${cleanNiche.toUpperCase().slice(0, 20)} · MEMBER EDITION`,
      art_prompt: `Refined circular crest emblem for a ${cleanNiche} society, clean vector ink lines, solid white background, t-shirt chest graphic.`,
      mode: "typography_arc",
      shopify_story: `Wear your community with quiet confidence. Garment-dyed cotton cut in a modern relaxed silhouette.`,
      fb_hook: `Elevated ${cleanNiche} merch that feels like a boutique streetwear label.`,
      pinterest_title: `${cleanNiche} Society Boutique Graphic Tee | ${brandName}`,
      tags: [cleanNiche.toLowerCase(), "boutique apparel", "streetwear tee", "cotton"],
    },
    {
      id: `${prefix}-WIT-06`,
      pillar: "WIT",
      title: `Out Of Office ${cleanNiche}`,
      headline: "OUT OF OFFICE",
      subtitle: `PROBABLY DOING ${cleanNiche.toUpperCase().slice(0, 18)}`,
      art_prompt: `Bold clean editorial typography graphic for "${cleanNiche}" out-of-office mood, single crisp accent line, solid white background.`,
      mode: "typography_line",
      shopify_story: `For the days when your calendar says busy, but your mind is already on ${cleanNiche}.`,
      fb_hook: `The only Out-of-Office tee you need this season.`,
      pinterest_title: `Out Of Office ${cleanNiche} Minimalist T-Shirt | ${brandName}`,
      tags: [cleanNiche.toLowerCase(), "out of office", "minimalist shirt", "weekend"],
    },
  ];

  return templates.slice(0, count);
}

function escXml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function renderEditorialDesignBuffer(idea: AutomationIdea): Promise<Buffer> {
  const headline = escXml(idea.headline);
  const sub = escXml(idea.subtitle);
  const headSize = idea.headline.length > 18 ? 50 : 64;

  let bodySvg = "";
  if (idea.mode === "typography_arc") {
    bodySvg = `
      <text x="540" y="255" font-family="Georgia, serif" font-size="${headSize}" text-anchor="middle" fill="#111111" letter-spacing="4">${headline}</text>
      <path d="M 270 540 A 270 270 0 0 1 810 540" fill="none" stroke="#111111" stroke-width="6" />
      <path d="M 335 540 A 205 205 0 0 1 745 540" fill="none" stroke="#111111" stroke-width="5" />
      <path d="M 400 540 A 140 140 0 0 1 680 540" fill="none" stroke="#111111" stroke-width="4" />
      <circle cx="540" cy="540" r="10" fill="#111111" />
      <text x="540" y="655" font-family="Helvetica, Arial, sans-serif" font-size="22" text-anchor="middle" fill="#111111" letter-spacing="5">${sub}</text>
    `;
  } else if (idea.mode === "typography_line") {
    bodySvg = `
      <text x="540" y="455" font-family="Georgia, serif" font-size="${headSize + 8}" text-anchor="middle" fill="#111111" letter-spacing="3">${headline}</text>
      <line x1="220" y1="525" x2="860" y2="525" stroke="#111111" stroke-width="5" stroke-linecap="round" />
      <text x="540" y="595" font-family="Helvetica, Arial, sans-serif" font-size="22" text-anchor="middle" fill="#111111" letter-spacing="5">${sub}</text>
    `;
  } else {
    bodySvg = `
      <line x1="450" y1="360" x2="630" y2="360" stroke="#111111" stroke-width="4" />
      <text x="540" y="495" font-family="Georgia, serif" font-size="${headSize}" text-anchor="middle" fill="#111111" letter-spacing="4">${headline}</text>
      <text x="540" y="575" font-family="Helvetica, Arial, sans-serif" font-size="22" text-anchor="middle" fill="#111111" letter-spacing="5">${sub}</text>
      <line x1="450" y1="645" x2="630" y2="645" stroke="#111111" stroke-width="4" />
    `;
  }

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
    <rect width="1080" height="1080" fill="#FFFFFF" />
    ${bodySvg}
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function createPinterest2x3Pin(
  mockupBuf: Buffer,
  brandName: string,
  title: string,
  garmentName: string
): Promise<Buffer> {
  const sq = await sharp(mockupBuf).resize(1000, 1000, { fit: "cover" }).jpeg({ quality: 94 }).toBuffer();
  const overlaySvg = Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1500">
      <rect width="1000" height="1500" fill="#FAF8F4" />
      <text x="500" y="72" font-family="Helvetica, Arial, sans-serif" font-size="20" text-anchor="middle" fill="#6B655F" letter-spacing="6">${escXml(brandName.toUpperCase())}</text>
      <text x="500" y="1225" font-family="Georgia, serif" font-size="40" text-anchor="middle" fill="#231F1C" letter-spacing="2">${escXml(title.toUpperCase().slice(0, 34))}</text>
      <text x="500" y="1290" font-family="Helvetica, Arial, sans-serif" font-size="19" text-anchor="middle" fill="#5B5CE6" letter-spacing="4">${escXml(garmentName.toUpperCase())}</text>
      <line x1="420" y1="1350" x2="580" y2="1350" stroke="#5B5CE6" stroke-width="3" />
    </svg>
  `);

  return sharp(overlaySvg)
    .composite([{ input: sq, left: 0, top: 120 }])
    .jpeg({ quality: 94, chromaSubsampling: "4:4:4" })
    .toBuffer();
}

export async function POST(request: Request) {
  const body = await request.json();
  const action = body.action as "research" | "render_batch" | "export_marketing";
  const state = await getWorkspaceState();
  const bs = state.brandSettings;

  // 1. Universal Niche AI Research (works for ANY POD niche)
  if (action === "research") {
    const niche = String(body.niche || "Golf & Outdoor Humor");
    const theme = String(body.theme || "Weekend Collection");
    const vibe = String(body.vibe || "Minimalist, vintage editorial, wearable everyday streetwear");
    const redlines = String(body.redlines || "No cluttered clip-art, no hard rectangular borders, no generic slogans");
    const count = Math.min(12, Math.max(3, Number(body.count || 6)));
    const geminiKey = String(body.geminiKey || process.env.GEMINI_API_KEY || "");

    if (geminiKey) {
      try {
        const prompt = `You are Creative Director for the POD apparel brand "${bs.brandName}".
Target Niche: "${niche}"
Weekly Collection Theme: "${theme}"
Brand Vibe & Audience: "${vibe}"
Strict Aesthetic Redlines (NEVER DO): "${redlines}"

Generate exactly ${count} high-converting apparel design ideas balanced across 4 pillars:
- IDENTITY (30%): insider community / club / pride
- WIT (30%): clever subtle niche humor
- LIFESTYLE (25%): emotional mood / daily ritual
- GIFTABLE (15%): high-converting gift angle

Return ONLY a valid JSON array with objects having keys:
id, pillar ("IDENTITY"|"WIT"|"LIFESTYLE"|"GIFTABLE"), title, headline (2-5 words printed on shirt), subtitle (short secondary line), art_prompt (detailed AI image prompt on pure solid background with no box border), mode ("typography_arc"|"typography_line"|"typography_clean"), shopify_story, fb_hook, pinterest_title, tags (string[]).`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: "application/json" },
            }),
          }
        );
        if (res.ok) {
          const json = await res.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          const parsed = JSON.parse(text) as AutomationIdea[];
          if (Array.isArray(parsed) && parsed.length) {
            return NextResponse.json({ ideas: parsed, source: "gemini-ai" });
          }
        }
      } catch {
        // Fall back cleanly to structured generic generator
      }
    }

    return NextResponse.json({
      ideas: buildGenericFallbackIdeas(niche, theme, bs.brandName, count),
      source: "universal-template",
    });
  }

  // 2. Batch Render 1080x1080 Dual-Track PNGs & Auto-Apply onto Mapped Studio Mockups
  if (action === "render_batch") {
    const ideas = (body.ideas as AutomationIdea[]) || [];
    if (!ideas.length) {
      return NextResponse.json({ error: "No ideas to render" }, { status: 400 });
    }
    const inkLight = String(body.inkLight || state.brandInkLight || "#2C241E");
    const inkDark = String(body.inkDark || state.brandInkDark || "#EDE5D5");

    const createdDesigns: DesignAsset[] = [];
    const createdProducts: ProductRecord[] = [];
    const keptColors = bs.palette.map((c) => c.name);

    for (const idea of ideas) {
      const id = `auto-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
      const origBuf = await renderEditorialDesignBuffer(idea);
      const lightBuf = await generateDualTrackInkPng(origBuf, inkLight, { removeWhiteBg: true });
      const darkBuf = await generateDualTrackInkPng(origBuf, inkDark, { removeWhiteBg: true });

      const origName = `${id}_orig.png`;
      const lightName = `${id}_LIGHT_1080.png`;
      const darkName = `${id}_DARK_1080.png`;
      fs.writeFileSync(path.join(UPLOADS_DIR, origName), origBuf);
      fs.writeFileSync(path.join(UPLOADS_DIR, lightName), lightBuf);
      fs.writeFileSync(path.join(UPLOADS_DIR, darkName), darkBuf);

      const renderedMockups = await renderDesignMockups(
        id,
        path.join(UPLOADS_DIR, lightName),
        path.join(UPLOADS_DIR, darkName),
        state.mockupTemplates,
        keptColors
      );

      const fullTitle = [bs.titlePrefix, idea.title, bs.titleSuffix].filter(Boolean).join(" ");

      createdDesigns.push({
        id,
        skuCode: idea.id,
        originalFileName: `${idea.id.toLowerCase()}.png`,
        title: idea.title,
        pillar: idea.pillar,
        garmentTrack: "dual",
        originalUrl: `/api/files/uploads/${origName}`,
        lightPngUrl: `/api/files/uploads/${lightName}`,
        darkPngUrl: `/api/files/uploads/${darkName}`,
        width: 1080,
        height: 1080,
        aiHeadline: idea.headline,
        aiDescription: idea.shopify_story,
        aiTags: idea.tags,
        keptColors,
        droppedColors: [],
        renderedMockups,
        timeline: [
          { step: "Brand Automation Pipeline", detail: `Generated ${idea.pillar} 1080×1080 transparent PNG`, status: "ok" },
          { step: "Dual-track DTG ink calibrated", detail: `Light ${inkLight} / Dark ${inkDark}`, status: "ok" },
          { step: "Applied to mapped studio mockups", detail: `${Object.keys(renderedMockups).length} colors rendered`, status: "ok" },
        ],
        status: bs.publishMode === "full-auto" ? "live" : "draft",
        createdAt: new Date().toISOString(),
      });

      createdProducts.push({
        id: `prod-${id}`,
        designId: id,
        skuCode: idea.id,
        baseName: idea.title,
        fullTitle,
        shopifyHandle: fullTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        status: bs.publishMode === "full-auto" ? "live" : "draft",
        leadColor: Object.keys(renderedMockups)[0] || "Ivory",
        activeColors: keptColors,
        renderedMockups,
        fromPriceCents: bs.sizePricesCents.S ?? 3595,
        placement: { scale: 0.42, xOffset: 0, yRatio: 0.25, rotateDeg: 0 },
        printifyProductId: `pfy_${id.slice(-7)}`,
        shopifyProductId: `gid://shopify/Product/${Math.floor(8100000000000 + Math.random() * 99999999)}`,
        updatedAt: new Date().toISOString(),
      });
    }

    state.designs = [...createdDesigns, ...state.designs];
    state.products = [...createdProducts, ...state.products];
    saveWorkspaceState(state);

    return NextResponse.json({ created: createdDesigns.length, state });
  }

  // 3. Universal Marketing Pack ZIP Export
  if (action === "export_marketing") {
    const zip = new JSZip();
    const storeDomain = state.connections.shopify.shopDomain.replace(/^https?:\/\//, "");
    const csvEsc = (s: string) => `"${String(s || "").replace(/"/g, '""')}"`;

    const metaRows = [
      ["SKU", "Pillar", "Product Title", "Hook 1 (Identity)", "Hook 2 (Story)", "Hook 3 (Offer)", "Headline", "Landing URL (UTM)", "CTA"].join(","),
    ];
    const pinRows = [
      ["Title", "Media URL", "Pinterest board", "Description", "Link", "Publish date", "Keywords"].join(","),
    ];

    const pinsFolder = zip.folder("pinterest_pins_2x3");
    const targetDesigns = state.designs.slice(0, 12);
    const now = Date.now();

    for (let i = 0; i < targetDesigns.length; i++) {
      const d = targetDesigns[i];
      const slug = d.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const prodUrl = `https://${storeDomain}/products/${slug}`;
      const scheduleDate = new Date(now + (i + 1) * 6 * 3600 * 1000).toISOString().slice(0, 16) + ":00";

      metaRows.push(
        [
          d.skuCode,
          d.pillar,
          d.title,
          `Made for people who love ${d.title} — elevated everyday heavyweight cotton.`,
          `${d.aiDescription} Printed on ${bs.garmentName}.`,
          "Premium Garment-Dyed Cotton · Bundle 2+ for Free Shipping.",
          `${bs.brandName} · ${d.title}`,
          `${prodUrl}?utm_source=facebook&utm_medium=paid&utm_campaign=cpc_test`,
          "Shop Now",
        ]
          .map(csvEsc)
          .join(",")
      );

      pinRows.push(
        [
          `${d.title} | ${bs.garmentName} Tee`,
          `pinterest_pins_2x3/PIN_2x3_${d.skuCode}.jpg`,
          `${bs.brandName} Collection`,
          d.aiDescription,
          `${prodUrl}?utm_source=pinterest&utm_medium=organic`,
          scheduleDate,
          d.aiTags.join(", "),
        ]
          .map(csvEsc)
          .join(",")
      );

      const firstMockupUrl = Object.values(d.renderedMockups || {})[0];
      if (firstMockupUrl && pinsFolder) {
        const fp = resolveDataFilePath(firstMockupUrl);
        if (fs.existsSync(fp)) {
          const pinBuf = await createPinterest2x3Pin(
            fs.readFileSync(fp),
            bs.brandName,
            d.title,
            bs.garmentName
          );
          pinsFolder.file(`PIN_2x3_${d.skuCode}.jpg`, pinBuf);
        }
      }
    }

    zip.file("meta_ads_copy.csv", "\ufeff" + metaRows.join("\n"));
    zip.file("pinterest_bulk_upload.csv", "\ufeff" + pinRows.join("\n"));

    const zipBuf = await zip.generateAsync({ type: "nodebuffer" });
    return new NextResponse(new Uint8Array(zipBuf), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="mushroom-bot-marketing-pack-${Date.now()}.zip"`,
      },
    });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
