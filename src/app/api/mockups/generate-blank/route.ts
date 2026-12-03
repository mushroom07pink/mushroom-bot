import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { generateAiImage } from "@/lib/ai-image";
import {
  calibrateBlankMockupToPrintifyHex,
  compositeFixedTeeOntoScene,
} from "@/lib/mockup-engine";
import { getWorkspaceState, MOCKUPS_DIR, saveWorkspaceState } from "@/lib/store";
import type { MockupTemplate } from "@/lib/types";

export async function POST(request: Request) {
  const body = await request.json();
  const garmentColor = String(body.garmentColor || "Pepper").trim();
  const garmentHex = String(body.garmentHex || "#5F605B").trim();
  const isDarkGarment = Boolean(body.isDarkGarment ?? true);
  const surface = String(body.surface || "authentic warm light natural oak wood plank floor with subtle natural grain").trim();
  const nicheProps = String(
    body.nicheProps ||
      "Strictly 2 small proportional props placed ONLY in the extreme bottom corners (never stealing attention from the center): a small fresh green eucalyptus sprig tucked in the bottom-left corner, and a coiled dark wooden 108-bead mala necklace edge in the bottom-right corner."
  ).trim();
  const saveToLibrary = body.saveToLibrary !== false;

  const fixedTeePath = path.join(MOCKUPS_DIR, "fixed-tee-master.png");
  const useFixedTeeMaster = fs.existsSync(fixedTeePath);

  // LOW-CPC PROVEN ARCHITECTURE (94% Hero Fixed Tee + Authentic Background + MAX 2-3 Restrained Edge Props + Minimal Shadows):
  const prompt = useFixedTeeMaster
    ? [
        "Square format 1:1 aspect ratio. Ultra-realistic commercial product flat-lay backdrop photography, exact 90-degree bird's-eye top-down perspective.",
        `An authentic, real-world EMPTY ${surface} photographed straight from above as a clean e-commerce product surface.`,
        "CRITICAL EMPTY CENTER RULE: The entire center area of the frame (central 76% width × 86% height, equivalent to a 14-inch clear center zone) MUST be 100% EMPTY, CLEAR, AND UNOBSTRUCTED—STRICTLY NO t-shirt, NO clothing, NO garment, NO objects anywhere near the center!",
        `RESTRAINED EDGE PROPS ONLY (MAXIMUM 2–3 small, true-to-scale theme-relevant props placed strictly in the extreme outer corners/edges so they NEVER compete with the center shirt design): ${nicheProps}`,
        "100% EVEN NEUTRAL STUDIO LIGHTING & MINIMAL SHADOWS (STRICT): Illuminated by even, natural-looking diffused 5500K overhead studio light with minimal, ultra-subtle realistic contact shadows. STRICTLY NO harsh sunlight beams, NO window-pane shadows, NO dramatic cast shadows, NO artificial studio gloss, NO color cast. Shot on Canon EOS R5 + Canon RF 50mm f/1.2L at f/8, ISO 100, crisp authentic real-world material grain.",
      ].join(" ")
    : [
        "Square format 1:1 aspect ratio. Ultra-crisp commercial product photography, top-down flat lay.",
        `A completely blank, unprinted ${garmentColor} (exact hex ${garmentHex}) unisex Size Medium crew-neck t-shirt laid neatly on ${surface}.`,
        nicheProps,
        "100% even neutral overhead 5500K studio softbox lighting, zero natural sunlight shadows, Canon EOS R5 4K clarity.",
      ].join(" ");

  try {
    const gen = await generateAiImage({
      prompt,
      aspectRatio: "1:1",
      resolution: "4K",
      outputFormat: "png",
    });

    // Composite the locked fixed T-shirt master tinted to exact Printify HEX (ΔRGB = 0) onto the 4K AI scene!
    const calibration = useFixedTeeMaster
      ? await compositeFixedTeeOntoScene(gen.buffer, fixedTeePath, garmentHex)
      : await calibrateBlankMockupToPrintifyHex(gen.buffer, garmentHex);

    if (!fs.existsSync(MOCKUPS_DIR)) fs.mkdirSync(MOCKUPS_DIR, { recursive: true });
    const slug = garmentColor.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const filename = `blank-master-${slug}-${Date.now().toString(36)}.jpg`;
    fs.writeFileSync(path.join(MOCKUPS_DIR, filename), calibration.buffer);

    const localUrl = `/api/files/mockups/${filename}`;
    const state = await getWorkspaceState();
    let createdTemplate: MockupTemplate | null = null;

    if (saveToLibrary) {
      const existing = state.mockupTemplates.find(
        (m) => m.garmentColor.toLowerCase() === garmentColor.toLowerCase()
      );
      if (existing) {
        existing.imageUrl = localUrl;
        existing.garmentHex = garmentHex;
        existing.isDarkGarment = isDarkGarment;
        existing.enabled = true;
        existing.name = `${garmentColor} 空白母版 (${surface.slice(0, 16)})`;
        createdTemplate = existing;
      } else {
        const nextTpl: MockupTemplate = {
          id: `mk-blank-${slug}-${Date.now().toString(36)}`,
          name: `${garmentColor} 空白母版`,
          garmentColor,
          garmentHex,
          isDarkGarment,
          imageUrl: localUrl,
          blendMode: isDarkGarment ? "screen" : "multiply",
          blendOpacity: 0.92,
          scale: 0.48,
          xOffset: 0,
          yRatio: 0.22,
          enabled: true,
        };
        createdTemplate = nextTpl;
        state.mockupTemplates.unshift(nextTpl);
      }
      saveWorkspaceState(state);
    }

    return NextResponse.json({
      ok: true,
      provider: gen.provider,
      imageUrl: localUrl,
      remoteUrl: gen.remoteUrl,
      calibration: {
        beforeHex: calibration.beforeHex,
        measuredHex: calibration.measuredHex,
        targetHex: calibration.targetHex,
        deltaRgb: calibration.deltaRgb,
      },
      template: createdTemplate,
      state,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "生成空白母版失败" },
      { status: 500 }
    );
  }
}
