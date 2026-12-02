import fs from "fs";
import path from "path";
import sharp from "sharp";
import { NextResponse } from "next/server";
import {
  getWorkspaceState,
  MOCKUPS_DIR,
  renderDesignMockups,
  resolveDataFilePath,
  saveWorkspaceState,
} from "@/lib/store";
import type { MockupTemplate } from "@/lib/types";

/**
 * Upload / replace the blank studio mockup photo for a specific garment color slot
 * (WeScale-style per-color mockup mapping), then automatically re-apply all designs onto it.
 */
export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const garmentColor = String(formData.get("garmentColor") || "").trim();
  const garmentHex = String(formData.get("garmentHex") || "#F2EDE3");
  const isDarkGarment = formData.get("isDarkGarment") === "true";

  if (!file || !garmentColor) {
    return NextResponse.json({ error: "Missing mockup file or garmentColor" }, { status: 400 });
  }

  const state = await getWorkspaceState();
  const slug = garmentColor.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const id = `mk-${slug}`;
  const fileName = `${id}.jpg`;

  const rawBuf = Buffer.from(await file.arrayBuffer());
  const normalizedBuf = await sharp(rawBuf)
    .resize(1000, 1000, { fit: "cover" })
    .jpeg({ quality: 92 })
    .toBuffer();

  fs.writeFileSync(path.join(MOCKUPS_DIR, fileName), normalizedBuf);

  const tpl: MockupTemplate = {
    id,
    name: `${state.brandSettings.garmentName} · ${garmentColor}`,
    garmentColor,
    garmentHex,
    isDarkGarment,
    imageUrl: `/api/files/mockups/${fileName}?v=${Date.now()}`,
    blendMode: isDarkGarment ? "screen" : "multiply",
    blendOpacity: state.brandSettings.defaultMockupOpacity ?? 0.88,
    scale: 0.42,
    xOffset: 0,
    yRatio: 0.25,
    enabled: true,
  };

  const existsIdx = state.mockupTemplates.findIndex(
    (m) => m.garmentColor.toLowerCase() === garmentColor.toLowerCase()
  );
  if (existsIdx >= 0) {
    state.mockupTemplates[existsIdx] = tpl;
  } else {
    state.mockupTemplates.push(tpl);
  }

  // Re-apply all designs onto the updated mockup slots
  for (const d of state.designs) {
    const linkedProd = state.products.find((p) => p.designId === d.id);
    const rendered = await renderDesignMockups(
      d.id,
      resolveDataFilePath(d.lightPngUrl),
      resolveDataFilePath(d.darkPngUrl),
      state.mockupTemplates,
      d.keptColors,
      linkedProd?.placement,
      state.brandSettings.defaultMockupOpacity
    );
    d.renderedMockups = rendered;
    if (linkedProd) linkedProd.renderedMockups = rendered;
  }

  saveWorkspaceState(state);
  return NextResponse.json({ template: tpl, state });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const color = searchParams.get("color");
  if (!color) return NextResponse.json({ error: "Missing color" }, { status: 400 });

  const state = await getWorkspaceState();
  state.mockupTemplates = state.mockupTemplates.filter(
    (m) => m.garmentColor.toLowerCase() !== color.toLowerCase()
  );
  for (const d of state.designs) {
    delete d.renderedMockups[color];
  }
  for (const p of state.products) {
    delete p.renderedMockups[color];
  }
  saveWorkspaceState(state);
  return NextResponse.json({ state });
}
