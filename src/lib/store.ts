import fs from "fs";
import path from "path";
import sharp from "sharp";
import {
  compositeDesignOnMockup,
  evaluatePaletteContrast,
  generateDualTrackInkPng,
} from "./mockup-engine";
import { getBlueprintSpec, getProviderSpec } from "./printify-catalog";
import type {
  BrandSettings,
  DesignAsset,
  MockupTemplate,
  ProductPlacement,
  ProductRecord,
  WorkspaceState,
} from "./types";

export const DATA_ROOT = path.join(process.cwd(), "data");
export const UPLOADS_DIR = path.join(DATA_ROOT, "uploads");
export const MOCKUPS_DIR = path.join(DATA_ROOT, "mockups");
export const OUTPUT_DIR = path.join(DATA_ROOT, "output");
const STATE_PATH = path.join(DATA_ROOT, "workspace.json");
const SECRETS_PATH = path.join(DATA_ROOT, ".secrets.json");

export interface LocalSecrets {
  printifyToken?: string;
  shopifyToken?: string;
  shopifyRefreshToken?: string;
  shopifyTokenExpiresAt?: number;
  shopifyDomain?: string;
  shopifyClientId?: string;
  shopifyClientSecret?: string;
  removeBgKey?: string;
}

export function getLocalSecrets(): LocalSecrets {
  ensureDirs();
  if (!fs.existsSync(SECRETS_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(SECRETS_PATH, "utf-8")) as LocalSecrets;
  } catch {
    return {};
  }
}

export function saveLocalSecrets(patch: Partial<LocalSecrets>): LocalSecrets {
  ensureDirs();
  const current = getLocalSecrets();
  const next = { ...current };
  if (patch.printifyToken !== undefined && patch.printifyToken.trim()) {
    next.printifyToken = patch.printifyToken.trim();
  }
  if (patch.shopifyToken !== undefined && patch.shopifyToken.trim()) {
    next.shopifyToken = patch.shopifyToken.trim();
  }
  if (patch.shopifyRefreshToken !== undefined && patch.shopifyRefreshToken.trim()) {
    next.shopifyRefreshToken = patch.shopifyRefreshToken.trim();
  }
  if (typeof patch.shopifyTokenExpiresAt === "number") {
    next.shopifyTokenExpiresAt = patch.shopifyTokenExpiresAt;
  }
  if (patch.shopifyDomain !== undefined && patch.shopifyDomain.trim()) {
    next.shopifyDomain = patch.shopifyDomain.trim();
  }
  if (patch.shopifyClientId !== undefined && patch.shopifyClientId.trim()) {
    next.shopifyClientId = patch.shopifyClientId.trim();
  }
  if (patch.shopifyClientSecret !== undefined && patch.shopifyClientSecret.trim()) {
    next.shopifyClientSecret = patch.shopifyClientSecret.trim();
  }
  if (patch.removeBgKey !== undefined && patch.removeBgKey.trim()) {
    next.removeBgKey = patch.removeBgKey.trim();
  }
  fs.writeFileSync(SECRETS_PATH, JSON.stringify(next, null, 2), "utf-8");
  return next;
}

const STUDIO_PHOTO_SRC_DIR = "/Users/roo/.gemini/antigravity/scratch/leftglowing-pod-agent/mockups";
const USER_BLACK_MOCKUP_SRC =
  "/Users/roo/.gemini/antigravity/brain/943e65f8-af70-43de-94a3-813b55e58089/.user_uploaded/media_1796048334817_c4948dc8.jpg";

function ensureDirs() {
  for (const dir of [DATA_ROOT, UPLOADS_DIR, MOCKUPS_DIR, OUTPUT_DIR]) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }
}

async function createSampleDesignSvgBuffer(
  headline: string,
  sub: string,
  icon: "arc" | "line" | "spore" | "frame"
): Promise<Buffer> {
  let art = "";
  if (icon === "arc") {
    art = `
      <path d="M 300 480 A 240 240 0 0 1 780 480" fill="none" stroke="#111111" stroke-width="8" />
      <path d="M 360 480 A 180 180 0 0 1 720 480" fill="none" stroke="#111111" stroke-width="6" />
      <path d="M 420 480 A 120 120 0 0 1 660 480" fill="none" stroke="#111111" stroke-width="5" />
      <circle cx="540" cy="480" r="14" fill="#111111" />
    `;
  } else if (icon === "line") {
    art = `
      <line x1="220" y1="450" x2="860" y2="450" stroke="#111111" stroke-width="8" stroke-linecap="round" />
      <circle cx="540" cy="360" r="46" fill="none" stroke="#111111" stroke-width="7" />
      <circle cx="540" cy="360" r="10" fill="#111111" />
    `;
  } else if (icon === "spore") {
    art = `
      <path d="M 380 420 C 380 280, 700 280, 700 420 Z" fill="none" stroke="#111111" stroke-width="8" />
      <path d="M 485 420 L 485 520 Q 540 540 595 520 L 595 420" fill="none" stroke="#111111" stroke-width="8" />
      <circle cx="460" cy="360" r="12" fill="#111111" />
      <circle cx="565" cy="335" r="16" fill="#111111" />
      <circle cx="625" cy="380" r="10" fill="#111111" />
    `;
  } else {
    art = `
      <rect x="330" y="250" width="420" height="270" rx="14" fill="none" stroke="#111111" stroke-width="7" />
      <line x1="330" y1="385" x2="750" y2="385" stroke="#111111" stroke-width="5" />
      <circle cx="540" cy="318" r="24" fill="none" stroke="#111111" stroke-width="6" />
    `;
  }

  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
    <rect width="1080" height="1080" fill="#FFFFFF" />
    ${art}
    <text x="540" y="650" font-family="Georgia, serif" font-size="68" font-weight="700" text-anchor="middle" fill="#111111" letter-spacing="4">${esc(headline)}</text>
    <text x="540" y="725" font-family="Helvetica, Arial, sans-serif" font-size="26" text-anchor="middle" fill="#111111" letter-spacing="6">${esc(sub)}</text>
  </svg>`;

  return sharp(Buffer.from(svg)).png().toBuffer();
}

/**
 * Applies a design onto all user-mapped mockup photos (only colors that actually have a photo).
 */
export async function renderDesignMockups(
  designId: string,
  lightPngPath: string,
  darkPngPath: string,
  mockupTemplates: MockupTemplate[],
  keptColors: string[],
  placement: ProductPlacement = { scale: 0.42, xOffset: 0, yRatio: 0.25, rotateDeg: 0 },
  opacityOverride?: number
): Promise<Record<string, string>> {
  ensureDirs();
  const rendered: Record<string, string> = {};
  const lightBuf = fs.readFileSync(lightPngPath);
  const darkBuf = fs.readFileSync(darkPngPath);

  for (const m of mockupTemplates) {
    if (!m.enabled || !m.imageUrl || !keptColors.includes(m.garmentColor)) continue;
    const mockupPath = resolveDataFilePath(m.imageUrl);
    if (!fs.existsSync(mockupPath)) continue;

    const mockupBuf = fs.readFileSync(mockupPath);
    const designBuf = m.isDarkGarment ? darkBuf : lightBuf;
    const outBuf = await compositeDesignOnMockup(mockupBuf, designBuf, {
      scale: placement.scale,
      yRatio: placement.yRatio,
      xOffset: placement.xOffset,
      rotateDeg: placement.rotateDeg,
      isDarkGarment: m.isDarkGarment,
      blendMode: m.blendMode,
      blendOpacity: opacityOverride ?? m.blendOpacity,
    });

    const slugColor = m.garmentColor.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const outName = `comp_${designId}_${slugColor}.jpg`;
    fs.writeFileSync(path.join(OUTPUT_DIR, outName), outBuf);
    rendered[m.garmentColor] = `/api/files/output/${outName}?v=${Date.now()}`;
  }

  return rendered;
}

export async function seedInitialWorkspace(): Promise<WorkspaceState> {
  ensureDirs();

  const inkLight = "#2C241E";
  const inkDark = "#EDE5D5";

  const bp = getBlueprintSpec("cc-1717");
  const provider = getProviderSpec(bp, 39); // SwiftPOD
  const defaultColorNames = ["Ivory", "Bay", "Black", "Pepper", "Espresso", "Moss"];
  const palette = bp.colors.filter((c) => defaultColorNames.includes(c.name));

  const brandSettings: BrandSettings = {
    brandName: "Mushroom Studio",
    garmentBlankId: bp.id,
    garmentName: bp.name,
    printifyBlueprintId: bp.blueprintId,
    printifyProviderId: provider.id,
    providerName: `${provider.name} (${provider.location})`,
    enabledSizes: ["S", "M", "L", "XL", "2XL", "3XL"],
    maxPrintWidth: bp.maxPrintWidthCm,
    maxPrintUnit: "cm",
    palette,
    defaultMockupOpacity: 0.88,
    sizePricesCents: {
      S: 3595,
      M: 3595,
      L: 3595,
      XL: 3595,
      "2XL": 3695,
      "3XL": 3795,
      "4XL": 3895,
    },
    compareAtEnabled: true,
    compareAtMarkupCents: 1000,
    titlePrefix: "",
    titleSuffix: "T-shirt",
    aiProductTitles: true,
    descriptionHtml:
      "<p>Garment-dyed 100% ring-spun <strong>Comfort Colors® 1717</strong> heavyweight cotton. Relaxed boxy fit, pre-shrunk.</p>",
    publishMode: "review-first",
    productPageTemplate: "Default product page",
    shippingProfile: "Standard: Printify Choice - US Facility",
    salesChannels: {
      onlineStore: true,
      shop: true,
      facebookInstagram: true,
    },
    autoSwatchMetaobjects: true,
  };

  // Seed ONLY the 3 real user-provided blank studio mockup photos (Ivory, Bay, Black)
  // Other palette colors (Pepper, Espresso, Moss) stay unmapped until the user drops their own photo!
  const realSources: Record<string, string> = {
    Ivory: path.join(STUDIO_PHOTO_SRC_DIR, "m1_flatlay_linen_ivory_1x1_tight.jpg"),
    Bay: path.join(STUDIO_PHOTO_SRC_DIR, "m2_flatlay_wood_bay_1x1_tight.jpg"),
    Black: USER_BLACK_MOCKUP_SRC,
  };

  const mockupTemplates: MockupTemplate[] = [];
  for (const col of palette) {
    const src = realSources[col.name];
    if (src && fs.existsSync(src)) {
      const id = `mk-${col.name.toLowerCase().replace(/\s+/g, "-")}`;
      const fileName = `${id}.jpg`;
      const destPath = path.join(MOCKUPS_DIR, fileName);
      const buf = await sharp(src).resize(1000, 1000, { fit: "cover" }).jpeg({ quality: 92 }).toBuffer();
      fs.writeFileSync(destPath, buf);

      mockupTemplates.push({
        id,
        name: `${bp.name} · ${col.name}`,
        garmentColor: col.name,
        garmentHex: col.hex,
        isDarkGarment: col.isDark,
        imageUrl: `/api/files/mockups/${fileName}`,
        blendMode: col.isDark ? "screen" : "multiply",
        blendOpacity: 0.88,
        scale: 0.42,
        xOffset: 0,
        yRatio: 0.25,
        enabled: true,
      });
    }
  }

  const seedSpecs: {
    id: string;
    sku: string;
    origFile: string;
    title: string;
    pillar: string;
    headline: string;
    sub: string;
    icon: "arc" | "line" | "spore" | "frame";
    tags: string[];
    prodStatus: ProductRecord["status"];
    leadColor: string;
    conflictNote?: string;
    pendingDiff?: string;
  }[] = [
    {
      id: "ds-001",
      sku: "MB-001",
      origFile: "exhale_longer_4444.png",
      title: "Exhale Longer",
      pillar: "PRANA",
      headline: "EXHALE LONGER",
      sub: "4 · 4 · 4 · 4  QUIET PRACTICE",
      icon: "arc",
      tags: ["breathwork", "minimalist tee", "comfort colors 1717"],
      prodStatus: "live",
      leadColor: "Ivory",
    },
    {
      id: "ds-002",
      sku: "MB-002",
      origFile: "mycelium_field_notes.png",
      title: "Mycelium Field Notes",
      pillar: "BOTANICAL",
      headline: "MYCELIUM LAB",
      sub: "ROOTED IN STILLNESS · VOL. IV",
      icon: "spore",
      tags: ["mushroom aesthetic", "botanical shirt", "garment dyed"],
      prodStatus: "live",
      leadColor: "Bay",
    },
    {
      id: "ds-003",
      sku: "MB-003",
      origFile: "still_water_horizon.png",
      title: "Horizon Stillness",
      pillar: "STILLNESS",
      headline: "STILL WATER",
      sub: "AFTER THE PRACTICE · THE GLOW STAYS",
      icon: "line",
      tags: ["meditation apparel", "quiet luxury", "heavyweight cotton"],
      prodStatus: "draft",
      leadColor: "Black",
    },
    {
      id: "ds-004",
      sku: "MB-004",
      origFile: "sutra_ii_46_archival.png",
      title: "Sutra II.46 Archival",
      pillar: "SUTRA",
      headline: "STHIRA SUKHAM",
      sub: "YOGA SUTRA II.46 · STEADY & EASE",
      icon: "frame",
      tags: ["classical yoga", "sutra shirt", "archival print"],
      prodStatus: "needs_attention",
      leadColor: "Black",
      pendingDiff: "Lead color changed from Bay to Black in Shopify.",
      conflictNote:
        "检测到 Shopify 后台主图或颜色在外部被手动修改，已自动暂停同步覆盖。点击「保持店铺现状」后即可恢复推送。",
    },
  ];

  const designs: DesignAsset[] = [];
  const products: ProductRecord[] = [];

  for (const s of seedSpecs) {
    const origName = `${s.id}_orig.png`;
    const lightName = `${s.id}_LIGHT_GARMENT_1080.png`;
    const darkName = `${s.id}_DARK_GARMENT_1080.png`;

    const origPath = path.join(UPLOADS_DIR, origName);
    const lightPath = path.join(UPLOADS_DIR, lightName);
    const darkPath = path.join(UPLOADS_DIR, darkName);

    const origBuf = await createSampleDesignSvgBuffer(s.headline, s.sub, s.icon);
    fs.writeFileSync(origPath, origBuf);
    const lightBuf = await generateDualTrackInkPng(origBuf, inkLight, { removeWhiteBg: true });
    const darkBuf = await generateDualTrackInkPng(origBuf, inkDark, { removeWhiteBg: true });
    fs.writeFileSync(lightPath, lightBuf);
    fs.writeFileSync(darkPath, darkBuf);

    const contrast = evaluatePaletteContrast(palette, inkLight, inkDark, true);
    const fullTitle = [brandSettings.titlePrefix, s.title, brandSettings.titleSuffix]
      .filter(Boolean)
      .join(" ");

    const renderedMockups = await renderDesignMockups(
      s.id,
      lightPath,
      darkPath,
      mockupTemplates,
      contrast.keptColors
    );

    designs.push({
      id: s.id,
      skuCode: s.sku,
      originalFileName: s.origFile,
      title: s.title,
      pillar: s.pillar,
      garmentTrack: "dual",
      originalUrl: `/api/files/uploads/${origName}`,
      lightPngUrl: `/api/files/uploads/${lightName}`,
      darkPngUrl: `/api/files/uploads/${darkName}`,
      width: 1080,
      height: 1080,
      aiHeadline: s.headline,
      aiDescription: `${fullTitle} — Garment-dyed 100% ring-spun Comfort Colors® 1717 heavyweight cotton.`,
      aiTags: s.tags,
      keptColors: contrast.keptColors,
      droppedColors: contrast.droppedColors,
      renderedMockups,
      timeline: [
        { step: "File opened and measured", detail: "1,080 × 1,080px · Transparent PNG", status: "ok" },
        {
          step: `Applied to your ${mockupTemplates.length} mapped mockup photos`,
          detail: `Ivory, Bay, Black (${palette.length - mockupTemplates.length} colors awaiting blank mockup photo)`,
          status: "ok",
        },
        {
          step: `Printify ${provider.name} colors verified`,
          detail: `Kept ${contrast.keptColors.length} of ${palette.length} colors`,
          status: "ok",
        },
      ],
      status: s.prodStatus === "live" ? "live" : "ready",
      createdAt: new Date().toISOString(),
    });

    products.push({
      id: `prod-${s.id}`,
      designId: s.id,
      skuCode: s.sku,
      baseName: s.title,
      fullTitle,
      shopifyHandle: fullTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      status: s.prodStatus,
      leadColor: s.leadColor,
      activeColors: contrast.keptColors,
      renderedMockups,
      fromPriceCents: brandSettings.sizePricesCents.S,
      placement: { scale: 0.42, xOffset: 0, yRatio: 0.25, rotateDeg: 0 },
      printifyProductId: `pfy_${s.id.replace("ds-", "706")}`,
      shopifyProductId: `gid://shopify/Product/8100234${s.id.slice(-3)}`,
      conflictNote: s.conflictNote,
      pendingDiff: s.pendingDiff,
      updatedAt: new Date().toISOString(),
    });
  }

  const initial: WorkspaceState = {
    workspaceName: "Mushroom Bot",
    activeBrandId: "brand-main",
    brands: [
      { id: "brand-main", name: "Mushroom Studio", storeDomain: "mushroom-studio.myshopify.com" },
      { id: "brand-secondary", name: "Quiet Cotton Co.", storeDomain: "quiet-cotton.myshopify.com" },
    ],
    ownerEmail: "founder@mushroombot.app",
    plan: "pro",
    monthlyQuota: 500,
    monthlyUsed: 42,
    brandInkLight: inkLight,
    brandInkDark: inkDark,
    brandSettings,
    connections: {
      printify: {
        connected: true,
        mode: "sandbox",
        shopId: "25093171",
        shopName: "Mushroom Flagship POD",
        apiTokenMasked: "pfy_sandbox_••••••••9a4e",
      },
      shopify: {
        connected: true,
        mode: "sandbox",
        shopDomain: "mushroom-studio.myshopify.com",
        storeName: "Mushroom Studio Store",
        accessTokenMasked: "shpat_sandbox_••••••••3c1f",
      },
    },
    designs,
    products,
    mockupTemplates,
    jobs: [
      {
        id: "job-seed-001",
        category: "publish",
        templateName: `Comfort Colors 1717 · ${provider.name}`,
        mode: "sandbox",
        status: "completed",
        totalItems: 2,
        completedItems: 2,
        failedItems: 0,
        createdAt: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
        finishedAt: new Date(Date.now() - 3600 * 1000 * 2 + 3100).toISOString(),
        items: products.slice(0, 2).map((p) => ({
          designId: p.designId,
          designTitle: p.fullTitle,
          status: "done",
          printifyProductId: p.printifyProductId,
          shopifyProductId: p.shopifyProductId,
          mockupsGenerated: Object.keys(p.renderedMockups).length,
          message: `Applied to ${Object.keys(p.renderedMockups).length} mapped mockup photos · Lead: ${p.leadColor}`,
        })),
        logs: [
          { ts: "21:40:01", level: "info", text: `Aligned Printify Provider: ${provider.name} (ID #${provider.id})` },
          { ts: "21:40:04", level: "success", text: "Applied designs to your Ivory, Bay, and Black studio mockup photos." },
        ],
      },
    ],
  };

  fs.writeFileSync(STATE_PATH, JSON.stringify(initial, null, 2), "utf-8");
  return initial;
}

export async function getWorkspaceState(): Promise<WorkspaceState> {
  ensureDirs();
  if (!fs.existsSync(STATE_PATH)) {
    return seedInitialWorkspace();
  }
  return JSON.parse(fs.readFileSync(STATE_PATH, "utf-8")) as WorkspaceState;
}

export function saveWorkspaceState(state: WorkspaceState): void {
  ensureDirs();
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2), "utf-8");
}

export function resolveDataFilePath(relativeUrl: string): string {
  const cleaned = relativeUrl.split("?")[0].replace(/^\/api\/files\//, "");
  return path.join(DATA_ROOT, cleaned);
}
