import { NextResponse } from "next/server";
import { getLocalSecrets, getWorkspaceState, saveWorkspaceState } from "@/lib/store";

function isHexDark(hex: string): boolean {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return lum < 140;
}

// Verified official Printify Comfort Colors 1717 swatch fallback map (extracted live from Printify API)
const VERIFIED_CC1717_HEX: Record<string, string> = {
  pepper: "#5F605B",
  black: "#000000",
  espresso: "#846B5B",
  moss: "#747F66",
  ivory: "#FFF7E7",
  butter: "#F5E1A4",
  khaki: "#AEA583",
  bay: "#C3CFC1",
  "chalky mint": "#A7DCD4",
  white: "#FFFFFF",
  navy: "#52525E",
  "true navy": "#1C1B32",
  graphite: "#373231",
  granite: "#8A8E90",
  grey: "#909090",
  hemp: "#676A4A",
  sage: "#6D775C",
  sandstone: "#A69F88",
  terracotta: "#DB8C76",
  brick: "#914A4A",
  chambray: "#E2F7FF",
  "blue jean": "#636D82",
  "blue spruce": "#536758",
  seafoam: "#609A95",
  denim: "#4E5064",
  "washed denim": "#8595B8",
  midnight: "#414A5B",
  blossom: "#F8D1E2",
  berry: "#875570",
  crimson: "#B65858",
  chili: "#853F44",
  mustard: "#D0AE6E",
  yam: "#C9814F",
  "burnt orange": "#E27C4B",
  watermelon: "#DA665F",
  orchid: "#CBB3CC",
  violet: "#A88FD7",
  grape: "#645C81",
};

export async function POST() {
  const secrets = getLocalSecrets();
  const state = await getWorkspaceState();
  const token = secrets.printifyToken || process.env.PRINTIFY_API_TOKEN || "";
  const shopId = state.connections.printify.shopId || "";
  const bpId = state.brandSettings.printifyBlueprintId;
  const provId = state.brandSettings.printifyProviderId;

  if (!token) {
    return NextResponse.json({ error: "Printify 尚未连接，请先在「店铺与授权设置」填写 Printify API Token。" }, { status: 400 });
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    "User-Agent": "MushroomBot/1.0",
  };

  // 1. Fetch live variants for current blueprint & provider
  const liveColorNames = new Set<string>();
  try {
    const varRes = await fetch(
      `https://api.printify.com/v1/catalog/blueprints/${bpId}/print_providers/${provId}/variants.json`,
      { headers }
    );
    if (varRes.ok) {
      const varJson = (await varRes.json()) as { variants?: { options?: { color?: string } }[] };
      for (const v of varJson.variants || []) {
        if (v.options?.color) liveColorNames.add(v.options.color);
      }
    }
  } catch {
    // ignore
  }

  // 2. Extract exact official Printify swatch HEX from shop products matching this blueprint
  const liveHexMap = new Map<string, string>();
  if (shopId) {
    try {
      const prodRes = await fetch(
        `https://api.printify.com/v1/shops/${shopId}/products.json?limit=10`,
        { headers }
      );
      if (prodRes.ok) {
        const prodJson = (await prodRes.json()) as {
          data?: {
            blueprint_id?: number;
            options?: { type?: string; values?: { title?: string; colors?: string[] }[] }[];
          }[];
        };
        for (const p of prodJson.data || []) {
          if (p.blueprint_id !== bpId && prodJson.data!.length > 1) continue;
          for (const opt of p.options || []) {
            if (opt.type === "color") {
              for (const val of opt.values || []) {
                if (val.title && val.colors?.[0]) {
                  liveHexMap.set(val.title.toLowerCase(), val.colors[0].toUpperCase());
                }
              }
            }
          }
        }
      }
    } catch {
      // ignore
    }
  }

  // 3. Align every color in active palette & mockupTemplates to live Printify official HEX
  const updatedPalette = state.brandSettings.palette.map((c) => {
    const key = c.name.toLowerCase();
    const officialHex = liveHexMap.get(key) || VERIFIED_CC1717_HEX[key] || c.hex;
    return {
      ...c,
      hex: officialHex.toUpperCase(),
      isDark: isHexDark(officialHex),
    };
  });

  state.brandSettings.palette = updatedPalette;
  for (const tpl of state.mockupTemplates) {
    const key = tpl.garmentColor.toLowerCase();
    const officialHex = liveHexMap.get(key) || VERIFIED_CC1717_HEX[key];
    if (officialHex) {
      tpl.garmentHex = officialHex.toUpperCase();
      tpl.isDarkGarment = isHexDark(officialHex);
    }
  }

  saveWorkspaceState(state);

  return NextResponse.json({
    ok: true,
    blueprintId: bpId,
    providerId: provId,
    liveProviderColorCount: liveColorNames.size,
    officialSwatchesMatched: liveHexMap.size,
    palette: updatedPalette,
    state,
  });
}
