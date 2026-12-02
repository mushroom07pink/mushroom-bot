import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import JSZip from "jszip";
import { compositeDesignOnMockup, generateContactSheet } from "@/lib/mockup-engine";
import { getWorkspaceState, OUTPUT_DIR, resolveDataFilePath } from "@/lib/store";

export async function POST(request: Request) {
  const body = await request.json();
  const action = body.action as "preview" | "batch" | "zip";
  const state = await getWorkspaceState();

  if (action === "preview") {
    const design = state.designs.find((d) => d.id === body.designId) ?? state.designs[0];
    const mockup =
      state.mockupTemplates.find(
        (m) => m.id === body.mockupId || m.garmentColor.toLowerCase() === String(body.garmentColor || "").toLowerCase()
      ) ?? state.mockupTemplates[0];
    if (!design || !mockup) {
      return NextResponse.json({ error: "Missing design or mockup" }, { status: 400 });
    }

    const designUrl = mockup.isDarkGarment ? design.darkPngUrl : design.lightPngUrl;
    const mockupBuf = fs.readFileSync(resolveDataFilePath(mockup.imageUrl));
    const designBuf = fs.readFileSync(resolveDataFilePath(designUrl));

    const outBuf = await compositeDesignOnMockup(mockupBuf, designBuf, {
      scale: Number(body.scale ?? mockup.scale),
      yRatio: Number(body.yRatio ?? mockup.yRatio),
      xOffset: Number(body.xOffset ?? mockup.xOffset),
      rotateDeg: Number(body.rotateDeg ?? 0),
      isDarkGarment: mockup.isDarkGarment,
      blendMode: body.blendMode ?? mockup.blendMode,
      blendOpacity: Number(body.blendOpacity ?? mockup.blendOpacity),
    });

    return NextResponse.json({
      dataUrl: `data:image/jpeg;base64,${outBuf.toString("base64")}`,
      matchedTrack: mockup.isDarkGarment
        ? "DARK_GARMENT (Light Ink · Screen 92%)"
        : "LIGHT_GARMENT (Dark Ink · Multiply 90%)",
    });
  }

  const designIds: string[] =
    Array.isArray(body.designIds) && body.designIds.length
      ? body.designIds
      : state.designs.map((d) => d.id);
  const selectedDesigns = state.designs.filter((d) => designIds.includes(d.id));
  const enabledMockups = state.mockupTemplates.filter((m) => m.enabled);

  if (!selectedDesigns.length || !enabledMockups.length) {
    return NextResponse.json({ error: "Select at least 1 design and 1 enabled mockup" }, { status: 400 });
  }

  const results: { label: string; fileName: string; url: string; buffer: Buffer }[] = [];

  for (const m of enabledMockups) {
    const mockupBuf = fs.readFileSync(resolveDataFilePath(m.imageUrl));
    for (const d of selectedDesigns) {
      const designUrl = m.isDarkGarment ? d.darkPngUrl : d.lightPngUrl;
      const designBuf = fs.readFileSync(resolveDataFilePath(designUrl));
      const outBuf = await compositeDesignOnMockup(mockupBuf, designBuf, {
        scale: m.scale,
        yRatio: m.yRatio,
        xOffset: m.xOffset,
        isDarkGarment: m.isDarkGarment,
        blendMode: m.blendMode,
        blendOpacity: m.blendOpacity,
      });

      const safeFile = `${d.skuCode}_${m.garmentColor.replace(/\s+/g, "")}.jpg`;
      fs.writeFileSync(path.join(OUTPUT_DIR, safeFile), outBuf);
      results.push({
        label: `${d.skuCode} · ${m.garmentColor}`,
        fileName: safeFile,
        url: `/api/files/output/${safeFile}`,
        buffer: outBuf,
      });
    }
  }

  if (action === "zip") {
    const zip = new JSZip();
    for (const r of results) {
      zip.file(r.fileName, r.buffer);
    }
    const sheetBuf = await generateContactSheet(results.map((r) => ({ label: r.label, buffer: r.buffer })));
    zip.file("00_REVIEW_CONTACT_SHEET.jpg", sheetBuf);
    const zipBuf = await zip.generateAsync({ type: "nodebuffer" });
    return new NextResponse(new Uint8Array(zipBuf), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="mushroom-bot-mockups-${Date.now()}.zip"`,
      },
    });
  }

  const sheetBuf = await generateContactSheet(results.map((r) => ({ label: r.label, buffer: r.buffer })));
  const sheetName = `review_sheet_${Date.now()}.jpg`;
  fs.writeFileSync(path.join(OUTPUT_DIR, sheetName), sheetBuf);

  return NextResponse.json({
    count: results.length,
    contactSheetUrl: `/api/files/output/${sheetName}`,
    items: results.map((r) => ({ label: r.label, fileName: r.fileName, url: r.url })),
  });
}
