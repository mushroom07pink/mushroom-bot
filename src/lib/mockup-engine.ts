import sharp from "sharp";
import type { PaletteColor } from "./types";

export interface CompositeOptions {
  scale: number;
  yRatio: number;
  xOffset?: number;
  rotateDeg?: number;
  isDarkGarment: boolean;
  blendMode?: "multiply" | "screen" | "normal";
  blendOpacity?: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexToRgb(hexA));
  const l2 = relativeLuminance(hexToRgb(hexB));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

/**
 * Smart Ink-to-Garment Contrast Filter (inspired by WeScale's contrast check,
 * enhanced with Mushroom Bot's Dual-Track ink switching).
 */
export function evaluatePaletteContrast(
  palette: PaletteColor[],
  inkLightHex: string,
  inkDarkHex: string,
  dualTrack: boolean
): {
  keptColors: string[];
  droppedColors: { color: string; reason: string }[];
} {
  const keptColors: string[] = [];
  const droppedColors: { color: string; reason: string }[] = [];

  for (const col of palette) {
    const ink = dualTrack && col.isDark ? inkDarkHex : inkLightHex;
    const ratio = contrastRatio(ink, col.hex);
    if (ratio >= 2.6) {
      keptColors.push(col.name);
    } else {
      droppedColors.push({
        color: col.name,
        reason: `ink contrast too low on ${col.name} (${ratio}:1)`,
      });
    }
  }
  return { keptColors, droppedColors };
}

/**
 * Studio-Grade Auto Background Remover for POD Artwork (Full-Color Preserving).
 * 1. If REMOVE_BG_API_KEY is configured, calls remove.bg neural matting API for 100% hair-level cutout.
 * 2. Otherwise runs an upgraded local multi-pass remover:
 *    - Border flood-fill (higher tolerance for compressed AI backgrounds)
 *    - Disconnected interior pocket removal (inside O, A, D, P, R, between legs/clubs)
 *    - 1px fringe erosion + alpha decontamination to eliminate dark/white leftover halos!
 */
export async function autoRemoveSolidBackground(
  inputBuffer: Buffer,
  options?: { removeBgApiKey?: string }
): Promise<{ buffer: Buffer; removedBg: boolean; bgHex: string; fgHex: string; engine: string }> {
  const apiKey = options?.removeBgApiKey || process.env.REMOVE_BG_API_KEY || "";

  // Path A: Production Neural AI Matting (remove.bg API) when key is configured
  if (apiKey) {
    try {
      const fd = new FormData();
      fd.append("image_file", new Blob([new Uint8Array(inputBuffer)]), "design.png");
      fd.append("size", "auto");
      const res = await fetch("https://api.remove.bg/v1.0/removebg", {
        method: "POST",
        headers: { "X-Api-Key": apiKey },
        body: fd,
      });
      if (res.ok) {
        const aiBuf = Buffer.from(await res.arrayBuffer());
        const normalized = await sharp(aiBuf)
          .trim({ threshold: 10 })
          .resize(1020, 1020, { fit: "inside" })
          .resize(1080, 1080, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .png({ compressionLevel: 9 })
          .toBuffer();
        return { buffer: normalized, removedBg: true, bgHex: "ai-matting", fgHex: "#D4B483", engine: "remove.bg AI" };
      }
    } catch {
      // Fallback to local engine if network fails
    }
  }

  const { data, info } = await sharp(inputBuffer)
    .resize(1080, 1080, { fit: "inside", withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;

  // 1. Check if border is already transparent
  let transparentBorder = 0;
  let totalBorder = 0;
  const borderSamples: [number, number, number][] = [];

  for (let x = 0; x < w; x += 2) {
    for (const y of [0, 1, h - 2, h - 1]) {
      const idx = (y * w + x) * 4;
      totalBorder++;
      if (data[idx + 3] < 25) transparentBorder++;
      else borderSamples.push([data[idx], data[idx + 1], data[idx + 2]]);
    }
  }
  for (let y = 0; y < h; y += 2) {
    for (const x of [0, 1, w - 2, w - 1]) {
      const idx = (y * w + x) * 4;
      totalBorder++;
      if (data[idx + 3] < 25) transparentBorder++;
      else borderSamples.push([data[idx], data[idx + 1], data[idx + 2]]);
    }
  }

  const toHex = (r: number, g: number, b: number) =>
    "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");

  if (transparentBorder / Math.max(1, totalBorder) > 0.45 || borderSamples.length === 0) {
    let fr = 0, fg = 0, fb = 0, fc = 0;
    for (let i = 0; i < data.length; i += 16) {
      if (data[i + 3] > 180) {
        fr += data[i]; fg += data[i + 1]; fb += data[i + 2]; fc++;
      }
    }
    const fgHex = fc > 0 ? toHex(fr / fc, fg / fc, fb / fc) : "#2C241E";
    const padded = await sharp(inputBuffer)
      .resize(1080, 1080, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png({ compressionLevel: 9 })
      .toBuffer();
    return { buffer: padded, removedBg: false, bgHex: "transparent", fgHex, engine: "native-alpha" };
  }

  // 2. Median background RGB from border
  const rs = borderSamples.map((s) => s[0]).sort((a, b) => a - b);
  const gs = borderSamples.map((s) => s[1]).sort((a, b) => a - b);
  const bs = borderSamples.map((s) => s[2]).sort((a, b) => a - b);
  const mid = Math.floor(borderSamples.length / 2);
  const bgR = rs[mid];
  const bgG = gs[mid];
  const bgB = bs[mid];
  const bgHex = toHex(bgR, bgG, bgB);

  const colorDist = (r: number, g: number, b: number) => {
    const dr = r - bgR;
    const dg = g - bgG;
    const db = b - bgB;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  // 3. BFS Flood-Fill from perimeter (tolerance 64 to handle AI JPEG/gradient compression)
  const visited = new Uint8Array(w * h);
  const isBg = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  const outerTol = 64;

  const tryPush = (px: number, py: number) => {
    const p = py * w + px;
    if (visited[p]) return;
    const idx = p * 4;
    if (data[idx + 3] < 25 || colorDist(data[idx], data[idx + 1], data[idx + 2]) <= outerTol) {
      visited[p] = 1;
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    tryPush(x, 0);
    tryPush(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    tryPush(0, y);
    tryPush(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) tryPush(x - 1, y);
    if (x < w - 1) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y < h - 1) tryPush(x, y + 1);
  }

  // 4. Clear interior enclosed background pockets (tolerance 42) + hard alpha cutoff
  const innerTol = 42;
  const alphaMask = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) {
    const idx = p * 4;
    if (isBg[p]) {
      alphaMask[p] = 0;
      continue;
    }
    const dist = colorDist(data[idx], data[idx + 1], data[idx + 2]);
    if (dist <= innerTol) {
      alphaMask[p] = 0;
    } else if (dist < outerTol + 18) {
      const ratio = (dist - innerTol) / (outerTol + 18 - innerTol);
      const a = Math.round(data[idx + 3] * Math.max(0, Math.min(1, ratio)));
      alphaMask[p] = a < 145 ? 0 : a;
    } else {
      alphaMask[p] = data[idx + 3];
    }
  }

  // 5. 1px Fringe Erosion Pass: removes lingering 1px dark/light halo pixels touching transparent bg
  const out = Buffer.from(data);
  let fr = 0, fg = 0, fb = 0, fc = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const idx = p * 4;
      let a = alphaMask[p];
      if (a > 0 && x > 0 && x < w - 1 && y > 0 && y < h - 1) {
        const touchesBg =
          alphaMask[p - 1] === 0 ||
          alphaMask[p + 1] === 0 ||
          alphaMask[p - w] === 0 ||
          alphaMask[p + w] === 0;
        if (touchesBg && colorDist(out[idx], out[idx + 1], out[idx + 2]) < outerTol + 38) {
          a = 0;
        }
      }
      out[idx + 3] = a;
      if (a > 180) {
        fr += out[idx]; fg += out[idx + 1]; fb += out[idx + 2]; fc++;
      }
    }
  }

  const fgHex = fc > 0 ? toHex(fr / fc, fg / fc, fb / fc) : "#EDE5D5";

  const cleanedPng = await sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .trim({ threshold: 12 })
    .resize(1020, 1020, { fit: "inside", withoutEnlargement: false })
    .extend({
      top: 30,
      bottom: 30,
      left: 30,
      right: 30,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .resize(1080, 1080, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toBuffer();

  return { buffer: cleanedPng, removedBg: true, bgHex, fgHex, engine: "local-erosion-v2" };
}

/**
 * Brand Automation Step 1: Hard-edge DTG alpha cleaning + dual-track ink recoloring.
 * Eliminates semi-transparent white-ink DTG halo artifacts on dark/light garments.
 */
export async function generateDualTrackInkPng(
  inputBuffer: Buffer,
  inkHex: string,
  options: { removeWhiteBg?: boolean; threshold?: number } = {}
): Promise<Buffer> {
  const threshold = options.threshold ?? 225;
  const [rInk, gInk, bInk] = hexToRgb(inkHex);

  const { data, info } = await sharp(inputBuffer)
    .resize(1080, 1080, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const out = Buffer.alloc(data.length);
  const removeWhite = options.removeWhiteBg ?? true;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];

    if (a < 20) continue;

    if (removeWhite) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum < threshold) {
        const computedAlpha =
          lum < 160 ? 255 : Math.round(((threshold - lum) / (threshold - 160)) * 255);
        if (computedAlpha >= 110) {
          out[i] = rInk;
          out[i + 1] = gInk;
          out[i + 2] = bInk;
          out[i + 3] = 255;
        }
      }
    } else if (a >= 110) {
      out[i] = rInk;
      out[i + 1] = gInk;
      out[i + 2] = bInk;
      out[i + 3] = 255;
    }
  }

  return sharp(out, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/**
 * Brand Automation Step 2: Realistic Garment Fabric Mockup Compositor with Rotation.
 * - Light garments: Multiply blend (~90% opacity) so cotton grain & studio folds show through.
 * - Dark garments: Screen blend (~92% opacity) preserving soft garment weave.
 */
export async function compositeDesignOnMockup(
  mockupBuffer: Buffer,
  designBuffer: Buffer,
  options: CompositeOptions
): Promise<Buffer> {
  const baseMeta = await sharp(mockupBuffer).metadata();
  const bw = baseMeta.width || 1000;
  const bh = baseMeta.height || 1000;

  const targetW = Math.max(64, Math.round(bw * options.scale));
  const rotateDeg = options.rotateDeg ?? 0;

  let pipeline = sharp(designBuffer).resize(targetW, targetW, {
    fit: "contain",
    kernel: sharp.kernel.lanczos3,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  });

  if (Math.abs(rotateDeg) >= 0.5) {
    pipeline = pipeline.rotate(rotateDeg, { background: { r: 0, g: 0, b: 0, alpha: 0 } });
  }

  const { data: designRaw, info: dInfo } = await pipeline
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const xOffsetPx = Math.round(bw * (options.xOffset ?? 0));
  const left = Math.max(0, Math.min(bw - dInfo.width, Math.round((bw - dInfo.width) / 2) + xOffsetPx));
  const top = Math.max(0, Math.min(bh - dInfo.height, Math.round(bh * options.yRatio)));

  const extractW = Math.min(dInfo.width, bw - left);
  const extractH = Math.min(dInfo.height, bh - top);

  const blendMode = options.blendMode ?? (options.isDarkGarment ? "screen" : "multiply");
  const opacity = options.blendOpacity ?? (options.isDarkGarment ? 0.92 : 0.9);

  const { data: baseRaw } = await sharp(mockupBuffer)
    .extract({ left, top, width: extractW, height: extractH })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const blended = Buffer.alloc(extractW * extractH * 4);

  for (let row = 0; row < extractH; row++) {
    for (let col = 0; col < extractW; col++) {
      const bIdx = (row * extractW + col) * 4;
      const dIdx = (row * dInfo.width + col) * 4;

      const da = (designRaw[dIdx + 3] / 255) * opacity;
      const br = baseRaw[bIdx];
      const bg = baseRaw[bIdx + 1];
      const bb = baseRaw[bIdx + 2];

      if (da <= 0.001) {
        blended[bIdx] = br;
        blended[bIdx + 1] = bg;
        blended[bIdx + 2] = bb;
        blended[bIdx + 3] = 255;
        continue;
      }

      const dr = designRaw[dIdx];
      const dg = designRaw[dIdx + 1];
      const db = designRaw[dIdx + 2];

      let mr: number, mg: number, mb: number;
      if (blendMode === "multiply") {
        mr = (br * dr) / 255;
        mg = (bg * dg) / 255;
        mb = (bb * db) / 255;
      } else if (blendMode === "screen") {
        mr = 255 - ((255 - br) * (255 - dr)) / 255;
        mg = 255 - ((255 - bg) * (255 - dg)) / 255;
        mb = 255 - ((255 - bb) * (255 - db)) / 255;
      } else {
        mr = dr;
        mg = dg;
        mb = db;
      }

      blended[bIdx] = Math.round(br * (1 - da) + mr * da);
      blended[bIdx + 1] = Math.round(bg * (1 - da) + mg * da);
      blended[bIdx + 2] = Math.round(bb * (1 - da) + mb * da);
      blended[bIdx + 3] = 255;
    }
  }

  const patchPng = await sharp(blended, {
    raw: { width: extractW, height: extractH, channels: 4 },
  })
    .png()
    .toBuffer();

  return sharp(mockupBuffer)
    .composite([{ input: patchPng, left, top }])
    .jpeg({ quality: 96, chromaSubsampling: "4:4:4" })
    .toBuffer();
}

export async function createStudioTeeBaseSvgBuffer(
  garmentHex: string,
  isDark: boolean,
  label: string
): Promise<Buffer> {
  const bg = isDark ? "#EAE5DC" : "#F3EFE8";
  const shadow = isDark ? "rgba(0,0,0,0.34)" : "rgba(44,36,30,0.16)";
  const highlight = isDark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.28)";
  const foldDark = isDark ? "rgba(0,0,0,0.22)" : "rgba(0,0,0,0.07)";
  const collarInner = isDark ? "#121212" : "#D6CEC2";

  const safeLabel = label.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").toUpperCase();
  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">
    <defs>
      <radialGradient id="studioBg" cx="50%" cy="38%" r="68%">
        <stop offset="0%" stop-color="${bg}" />
        <stop offset="100%" stop-color="#DDD6C9" />
      </radialGradient>
      <linearGradient id="fabricShade" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${highlight}" />
        <stop offset="50%" stop-color="rgba(0,0,0,0)" />
        <stop offset="100%" stop-color="${foldDark}" />
      </linearGradient>
      <filter id="dropShadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="18" stdDeviation="20" flood-color="${shadow}" />
      </filter>
    </defs>
    <rect width="1000" height="1000" fill="url(#studioBg)" />
    <g filter="url(#dropShadow)">
      <path d="M 385 118 Q 500 185 615 118 L 725 148 L 892 282 L 798 422 L 718 360 L 726 882 Q 500 904 274 882 L 282 360 L 202 422 L 108 282 L 275 148 Z" fill="${garmentHex}" />
      <path d="M 385 118 Q 500 185 615 118 L 725 148 L 892 282 L 798 422 L 718 360 L 726 882 Q 500 904 274 882 L 282 360 L 202 422 L 108 282 L 275 148 Z" fill="url(#fabricShade)" />
    </g>
    <path d="M 385 118 Q 500 186 615 118 Q 596 144 500 154 Q 404 144 385 118 Z" fill="${collarInner}" opacity="0.88" />
    <path d="M 378 124 Q 500 202 622 124" fill="none" stroke="${foldDark}" stroke-width="10" stroke-linecap="round" />
    <path d="M 325 360 Q 340 580 315 845" fill="none" stroke="${foldDark}" stroke-width="14" stroke-linecap="round" opacity="0.45" />
    <path d="M 675 360 Q 658 585 682 845" fill="none" stroke="${foldDark}" stroke-width="14" stroke-linecap="round" opacity="0.45" />
    <rect x="466" y="156" width="68" height="26" rx="3" fill="#FAF7F2" opacity="0.65" />
    <text x="500" y="173" font-family="ui-monospace, SFMono-Regular, monospace" font-size="9" text-anchor="middle" fill="#4A423A" letter-spacing="1.5">1717</text>
    <text x="500" y="965" font-family="ui-sans-serif, system-ui, sans-serif" font-size="14" text-anchor="middle" fill="#6E665C" opacity="0.65" letter-spacing="2">${safeLabel}</text>
  </svg>`;

  return sharp(Buffer.from(svg)).png().toBuffer();
}

export async function generateContactSheet(
  items: { label: string; buffer: Buffer }[]
): Promise<Buffer> {
  const cols = Math.min(4, Math.max(1, items.length));
  const rows = Math.ceil(items.length / cols);
  const cellW = 360;
  const cellH = 400;
  const width = cols * cellW;
  const height = rows * cellH;

  const composites: sharp.OverlayOptions[] = [];

  for (let idx = 0; idx < items.length; idx++) {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const thumb = await sharp(items[idx].buffer)
      .resize(cellW - 24, cellW - 24, { fit: "cover" })
      .jpeg({ quality: 92 })
      .toBuffer();

    composites.push({ input: thumb, left: c * cellW + 12, top: r * cellH + 12 });

    const labelSvg = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${cellW - 24}" height="32">
        <rect width="${cellW - 24}" height="32" rx="6" fill="#FFFFFF" />
        <text x="10" y="21" font-family="ui-monospace, monospace" font-size="12" fill="#231F1C">${items[idx].label
          .replace(/[<>&"]/g, "")
          .slice(0, 38)}</text>
      </svg>`
    );
    composites.push({ input: labelSvg, left: c * cellW + 12, top: r * cellH + cellW - 4 });
  }

  return sharp({
    create: { width, height, channels: 3, background: { r: 247, g: 244, b: 238 } },
  })
    .composite(composites)
    .jpeg({ quality: 92 })
    .toBuffer();
}
