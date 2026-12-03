import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { autoRemoveSolidBackground, evaluatePaletteContrast } from "@/lib/mockup-engine";
import {
  getWorkspaceState,
  renderDesignMockups,
  resolveDataFilePath,
  saveWorkspaceState,
  UPLOADS_DIR,
} from "@/lib/store";
import type { DesignAsset, ProductRecord } from "@/lib/types";

export async function POST(request: Request) {
  const body = await request.json();
  const imageUrl = String(body.imageUrl || "").trim();
  const title = String(body.title || "Approved Graphic Tee").trim();
  const pillar = String(body.pillar || "SIGNATURE").trim();
  const score = Number(body.score || 0);

  if (score < 85 && !body.forceOverride) {
    return NextResponse.json(
      { error: `当前评分 ${score}/100 未达到 85 分审核门禁，禁止入库！请优化提示词后重新生成。` },
      { status: 400 }
    );
  }

  const srcPath = resolveDataFilePath(imageUrl);
  if (!srcPath || !fs.existsSync(srcPath)) {
    return NextResponse.json({ error: "找不到候选设计图原件" }, { status: 404 });
  }

  const state = await getWorkspaceState();
  const bs = state.brandSettings;
  const id = `ds-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const skuCode = `MB-${pillar.slice(0, 4).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

  const origName = `${id}_orig.png`;
  const cleanName = `${id}_CLEAN_1080.png`;
  const rawBuf = fs.readFileSync(srcPath);
  fs.writeFileSync(path.join(UPLOADS_DIR, origName), rawBuf);

  const cleaned = await autoRemoveSolidBackground(rawBuf);
  fs.writeFileSync(path.join(UPLOADS_DIR, cleanName), cleaned.buffer);

  const contrast = evaluatePaletteContrast(bs.palette, cleaned.fgHex, cleaned.fgHex, false);
  const keptColors = contrast.keptColors.length ? contrast.keptColors : bs.palette.map((c) => c.name);
  const fullTitle = [bs.titlePrefix, title, bs.titleSuffix].filter(Boolean).join(" ");

  const renderedMockups = await renderDesignMockups(
    id,
    path.join(UPLOADS_DIR, cleanName),
    path.join(UPLOADS_DIR, cleanName),
    state.mockupTemplates,
    keptColors
  );

  const design: DesignAsset = {
    id,
    skuCode,
    originalFileName: `${title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.png`,
    title,
    pillar: pillar.toUpperCase(),
    garmentTrack: "single",
    originalUrl: `/api/files/uploads/${origName}`,
    lightPngUrl: `/api/files/uploads/${cleanName}`,
    darkPngUrl: `/api/files/uploads/${cleanName}`,
    width: 1080,
    height: 1080,
    aiHeadline: title.toUpperCase(),
    aiDescription: `${fullTitle} — ${bs.garmentName} heavyweight cotton (Rubric ${score}/100).`,
    aiTags: [pillar.toLowerCase(), bs.garmentName.toLowerCase(), "garment dyed"],
    keptColors,
    droppedColors: contrast.droppedColors,
    renderedMockups,
    timeline: [
      { step: "单图精做评分门禁", detail: `通过 100 分质检（${score}/100 ≥ 85）`, status: "ok" },
      { step: "智能去底 & 对比度评估", detail: `适配 ${keptColors.length} 个底色`, status: "ok" },
      { step: "空白母版套图", detail: `已合成 ${Object.keys(renderedMockups).length} 色实拍图`, status: "ok" },
    ],
    status: "ready",
    createdAt: new Date().toISOString(),
  };

  const product: ProductRecord = {
    id: `prod-${id}`,
    designId: id,
    skuCode,
    baseName: title,
    fullTitle,
    shopifyHandle: fullTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    status: "draft",
    leadColor: keptColors[0] || bs.palette[0]?.name || "Pepper",
    activeColors: keptColors,
    renderedMockups,
    fromPriceCents: bs.sizePricesCents?.M || 3595,
    placement: { scale: 0.42, xOffset: 0, yRatio: 0.21, rotateDeg: 0 },
    printifyProductId: "",
    shopifyProductId: "",
    updatedAt: new Date().toISOString(),
  };

  state.designs.unshift(design);
  state.products.unshift(product);
  saveWorkspaceState(state);

  return NextResponse.json({ ok: true, design, state });
}
