import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { DATA_ROOT, getWorkspaceState, MOCKUPS_DIR } from "@/lib/store";

const CPC_PACK_PATH = path.join(DATA_ROOT, "cpc-packs.json");

export interface SavedCpcSlot {
  slot: number;
  blankUrl?: string;
  deltaRgb?: number;
  updatedAt?: string;
}

type CpcStoreMap = Record<string, Record<number, SavedCpcSlot>>;

function readStore(): CpcStoreMap {
  if (!fs.existsSync(CPC_PACK_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(CPC_PACK_PATH, "utf-8")) as CpcStoreMap;
  } catch {
    return {};
  }
}

function writeStore(data: CpcStoreMap) {
  if (!fs.existsSync(DATA_ROOT)) fs.mkdirSync(DATA_ROOT, { recursive: true });
  fs.writeFileSync(CPC_PACK_PATH, JSON.stringify(data, null, 2), "utf-8");
}

function scanHistoryBlankMasters() {
  if (!fs.existsSync(MOCKUPS_DIR)) return [];
  const files = fs
    .readdirSync(MOCKUPS_DIR)
    .filter((f) => f.startsWith("blank-master-") && /\.(jpg|jpeg|png|webp)$/i.test(f));

  const items = files.map((fn) => {
    const full = path.join(MOCKUPS_DIR, fn);
    const stat = fs.statSync(full);
    // blank-master-<color-slug>-<ts>.jpg
    const m = fn.match(/^blank-master-(.+)-[a-z0-9]+\.(jpg|jpeg|png|webp)$/i);
    const colorSlug = m?.[1] || "unknown";
    return {
      filename: fn,
      colorSlug,
      imageUrl: `/api/files/mockups/${fn}`,
      mtimeMs: stat.mtimeMs,
      createdAt: new Date(stat.mtimeMs).toISOString(),
    };
  });

  items.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return items;
}

export async function GET(request: Request) {
  const ws = await getWorkspaceState();
  const reqUrl = new URL(request.url);
  const brandId = reqUrl.searchParams.get("brandId") || ws.activeBrandId || "default";
  const color = (reqUrl.searchParams.get("color") || "Pepper").trim();
  const colorSlug = color.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const key = `${brandId}::${colorSlug}`;

  const store = readStore();
  let slots = store[key] || {};
  const history = scanHistoryBlankMasters();

  // Auto-recover any previously generated blank-master-<color>-*.jpg files if not yet indexed!
  if (Object.keys(slots).length === 0) {
    const matching = history
      .filter((h) => h.colorSlug === colorSlug)
      .slice(0, 8)
      .reverse(); // chronological order -> Slot #1..#8
    if (matching.length > 0) {
      const recovered: Record<number, SavedCpcSlot> = {};
      matching.forEach((h, idx) => {
        recovered[idx + 1] = {
          slot: idx + 1,
          blankUrl: h.imageUrl,
          deltaRgb: 0,
          updatedAt: h.createdAt,
        };
      });
      store[key] = recovered;
      writeStore(store);
      slots = recovered;
    }
  }

  return NextResponse.json({
    ok: true,
    key,
    slots,
    history: history.slice(0, 40),
  });
}

export async function POST(request: Request) {
  const ws = await getWorkspaceState();
  const body = await request.json();
  const brandId = String(body.brandId || ws.activeBrandId || "default");
  const color = String(body.color || "Pepper").trim();
  const slot = Number(body.slot || 0);
  const blankUrl = String(body.blankUrl || "").trim();
  const deltaRgb = typeof body.deltaRgb === "number" ? body.deltaRgb : 0;

  if (!slot || !blankUrl) {
    return NextResponse.json({ error: "Missing slot or blankUrl" }, { status: 400 });
  }

  const colorSlug = color.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const key = `${brandId}::${colorSlug}`;
  const store = readStore();
  if (!store[key]) store[key] = {};
  store[key][slot] = {
    slot,
    blankUrl,
    deltaRgb,
    updatedAt: new Date().toISOString(),
  };
  writeStore(store);

  return NextResponse.json({
    ok: true,
    slots: store[key],
    history: scanHistoryBlankMasters().slice(0, 40),
  });
}
