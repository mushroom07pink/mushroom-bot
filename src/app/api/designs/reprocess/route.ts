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

export async function POST() {
  const state = await getWorkspaceState();
  const bs = state.brandSettings;
  let reprocessed = 0;

  for (const d of state.designs) {
    // Only reprocess user-uploaded designs (non-seed) or any design whose orig file exists
    const origPath = resolveDataFilePath(d.originalUrl);
    if (!fs.existsSync(origPath)) continue;
    if (d.id.startsWith("ds-00")) continue;

    const rawBuf = fs.readFileSync(origPath);
    const cleaned = await autoRemoveSolidBackground(rawBuf);
    const cleanName = `${d.id}_CLEAN_1080.png`;
    const cleanPath = path.join(UPLOADS_DIR, cleanName);
    fs.writeFileSync(cleanPath, cleaned.buffer);

    const contrast = evaluatePaletteContrast(bs.palette, cleaned.fgHex, cleaned.fgHex, false);
    const keptColors = contrast.keptColors.length
      ? contrast.keptColors
      : bs.palette.map((c) => c.name);

    const linkedProd = state.products.find((p) => p.designId === d.id);
    const renderedMockups = await renderDesignMockups(
      d.id,
      cleanPath,
      cleanPath,
      state.mockupTemplates,
      keptColors,
      linkedProd?.placement,
      bs.defaultMockupOpacity
    );

    d.lightPngUrl = `/api/files/uploads/${cleanName}?v=${Date.now()}`;
    d.darkPngUrl = `/api/files/uploads/${cleanName}?v=${Date.now()}`;
    d.keptColors = keptColors;
    d.droppedColors = contrast.droppedColors;
    d.renderedMockups = renderedMockups;
    if (linkedProd) {
      linkedProd.activeColors = keptColors;
      linkedProd.renderedMockups = renderedMockups;
      linkedProd.leadColor = Object.keys(renderedMockups)[0] || keptColors[0] || linkedProd.leadColor;
    }
    reprocessed++;
  }

  saveWorkspaceState(state);
  return NextResponse.json({ reprocessed, state });
}
