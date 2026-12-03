import { NextResponse } from "next/server";
import { getWorkspaceState, saveWorkspaceState } from "@/lib/store";
import type { MockupTemplate } from "@/lib/types";

export async function POST(request: Request) {
  const body = await request.json();
  const garmentColor = String(body.garmentColor || "").trim();
  const garmentHex = String(body.garmentHex || "#5F605B").trim();
  const isDarkGarment = Boolean(body.isDarkGarment ?? true);
  const imageUrl = String(body.imageUrl || "").trim();
  const sceneName = String(body.sceneName || "CPC Champion").trim();

  if (!garmentColor || !imageUrl) {
    return NextResponse.json({ error: "缺少颜色或冠军母版图片路径" }, { status: 400 });
  }

  const state = await getWorkspaceState();
  const existing = state.mockupTemplates.find(
    (m) => m.garmentColor.toLowerCase() === garmentColor.toLowerCase()
  );

  if (existing) {
    existing.imageUrl = imageUrl;
    existing.garmentHex = garmentHex;
    existing.isDarkGarment = isDarkGarment;
    existing.enabled = true;
    existing.name = `${garmentColor} 冠军母版 (${sceneName})`;
  } else {
    const slug = garmentColor.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const nextTpl: MockupTemplate = {
      id: `mk-champ-${slug}-${Date.now().toString(36)}`,
      name: `${garmentColor} 冠军母版 (${sceneName})`,
      garmentColor,
      garmentHex,
      isDarkGarment,
      imageUrl,
      blendMode: isDarkGarment ? "screen" : "multiply",
      blendOpacity: 0.92,
      scale: 0.42,
      xOffset: 0,
      yRatio: 0.21,
      enabled: true,
    };
    state.mockupTemplates.unshift(nextTpl);
  }

  saveWorkspaceState(state);
  return NextResponse.json({ ok: true, state });
}
