import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import {
  createAd,
  createAdSetFromSource,
  createSingleImageCreative,
  getAdAccounts,
  getAdSets,
  getCampaigns,
  getPages,
  loadMetaConfig,
  saveMetaConfig,
  uploadImageToMeta,
} from "@/lib/meta-ads";

const POD_PACKS_ROOT =
  process.env.POD_PACKS_ROOT ||
  "/Users/roo/.gemini/antigravity/scratch/leftglowing-pod-agent/output/fb_10mockup_test";

const LOCAL_PACK_ROOTS = [
  {
    id: "pepper_5f605b",
    label: "Left Glowing · Pepper (#5F605B) 10-Mockup Pack",
    dir: path.join(POD_PACKS_ROOT, "pepper_ready_lg_21_aparigraha"),
  },
  {
    id: "black_05s",
    label: "Left Glowing · Black 0.5s 10-Mockup Pack",
    dir: path.join(POD_PACKS_ROOT, "black_05s_ready_lg_21_aparigraha"),
  },
  {
    id: "moss",
    label: "Left Glowing · Moss 10-Mockup Pack",
    dir: path.join(POD_PACKS_ROOT, "moss_ready_lg_21_aparigraha"),
  },
  {
    id: "mushroom_output",
    label: "Mushroom Bot Studio Rendered Mockups",
    dir: path.join(process.cwd(), "data", "output"),
  },
];

const HOOK_PRESETS = [
  {
    id: "hook-11-us-vs-them",
    label: "Hook #11 · Us vs Them (Mindful Maya — 首发主推)",
    primaryText:
      "Most yoga tees shout what you're trying to quiet down.\n\nWe printed Aparigraha — the classical practice of non-grasping — on heavyweight 6.1 oz garment-dyed Comfort Colors cotton. Soft, broken-in from the first wear, and understated enough for the coffee shop, the studio, and an afternoon with no plans.\n\nAfter the practice, the glow stays.",
    headline: "Aparigraha: the art of letting go.",
    description: "Heavyweight 6.1 oz Comfort Colors 1717",
  },
  {
    id: "hook-16-contrarian",
    label: "Hook #16 · Contrarian (重磅棉穿后场景)",
    primaryText:
      "The best yoga shirt isn't made for sweating through a 90-degree flow. It's made for everything after — the slow walk home, the coffee line, and an afternoon with no plans.\n\nPrinted on 6.1 oz garment-dyed Comfort Colors 1717 in vintage Pepper.",
    headline: "A tee for everything after class.",
    description: "Garment-dyed 6.1 oz cotton · Relaxed fit",
  },
  {
    id: "hook-13-question",
    label: "Hook #13 · Question (0.5 秒情绪停滑)",
    primaryText:
      "What are you still holding onto today that you could set down before dinner?\n\nAparigraha — the classical practice of non-grasping, etched quietly onto heavyweight washed cotton so the calm stays long after savasana.",
    headline: "Heavyweight cotton. Quiet philosophy.",
    description: "Left Glowing · Classical Yoga Tees",
  },
  {
    id: "hook-2-gifting",
    label: "Hook #2 · Gifting (Thoughtful Tessa 送礼高客单)",
    primaryText:
      "Trying to find a gift for your yoga teacher that isn't another generic mug or loud slogan tee?\n\nMeet Aparigraha — archival botanical etching on relaxed, broken-in 6.1 oz Comfort Colors cotton she will actually live in.",
    headline: "A mindful gift she will actually wear.",
    description: "Relaxed unisex fit · Vintage washed cotton",
  },
];

function scanLocalPacks() {
  return LOCAL_PACK_ROOTS.map((p) => {
    let files: { name: string; fullPath: string }[] = [];
    if (fs.existsSync(p.dir)) {
      files = fs
        .readdirSync(p.dir)
        .filter((f) => /\.(jpg|jpeg|png)$/i.test(f) && !f.startsWith("review_"))
        .sort()
        .map((name) => ({ name, fullPath: path.join(p.dir, name) }));
    }
    return { id: p.id, label: p.label, dir: p.dir, count: files.length, files };
  }).filter((p) => p.count > 0);
}

export async function GET(request: Request) {
  // Serve safe local creative preview thumbnails for Step 2 visual grid
  const previewPath = new URL(request.url).searchParams.get("preview");
  if (previewPath) {
    const resolved = path.resolve(previewPath);
    const allowedDirs = LOCAL_PACK_ROOTS.map((p) => path.resolve(p.dir));
    const isAllowed = allowedDirs.some((d) => resolved.startsWith(d + path.sep));
    if (!isAllowed || !fs.existsSync(resolved)) {
      return new NextResponse("Not found", { status: 404 });
    }
    const buf = fs.readFileSync(resolved);
    const ext = path.extname(resolved).toLowerCase();
    const contentType = ext === ".png" ? "image/png" : "image/jpeg";
    return new NextResponse(buf, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  const cfg = loadMetaConfig();
  const connected = Boolean(cfg.accessToken);
  const packs = scanLocalPacks();

  let accounts: { id: string; name: string; account_id: string; currency?: string }[] = [];
  let pages: { id: string; name: string }[] = [];
  let connectionError = "";

  if (connected) {
    try {
      [accounts, pages] = await Promise.all([
        getAdAccounts(cfg.accessToken),
        getPages(cfg.accessToken),
      ]);
    } catch (err) {
      connectionError = err instanceof Error ? err.message : "Failed to verify Meta token";
    }
  }

  return NextResponse.json({
    connected: connected && !connectionError,
    hasToken: connected,
    tokenHint: cfg.accessToken ? `${cfg.accessToken.slice(0, 8)}...${cfg.accessToken.slice(-4)}` : "",
    connectionError,
    defaultAdAccountId: cfg.defaultAdAccountId || accounts[0]?.id || "",
    defaultPageId: cfg.defaultPageId || pages[0]?.id || "",
    accounts,
    pages,
    packs,
    hookPresets: HOOK_PRESETS,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = String(body.action || "");

    if (action === "save_token") {
      const token = String(body.accessToken || "").trim();
      if (!token) {
        return NextResponse.json({ error: "Access token is required" }, { status: 400 });
      }
      const [accounts, pages] = await Promise.all([getAdAccounts(token), getPages(token)]);
      saveMetaConfig({
        accessToken: token,
        defaultAdAccountId: accounts[0]?.id || "",
        defaultPageId: pages[0]?.id || "",
      });
      return NextResponse.json({ ok: true, accounts, pages });
    }

    const cfg = loadMetaConfig();
    if (!cfg.accessToken) {
      return NextResponse.json({ error: "Please save your Meta Ads Access Token first." }, { status: 400 });
    }

    if (action === "campaigns") {
      const adAccountId = String(body.adAccountId || "");
      const campaigns = await getCampaigns(adAccountId, cfg.accessToken);
      return NextResponse.json({ campaigns });
    }

    if (action === "adsets") {
      const campaignId = String(body.campaignId || "");
      const adsets = await getAdSets(campaignId, cfg.accessToken);
      return NextResponse.json({ adsets });
    }

    if (action === "launch_batch") {
      const {
        adAccountId,
        pageId,
        campaignId,
        sourceAdSetId,
        mode = "single_adset",
        batchName = "LeftGlowing-10Mockup-Test",
        primaryText = "",
        headline = "",
        description = "",
        websiteUrl = "https://www.leftglowing.com/",
        ctaType = "SHOP_NOW",
        launchPaused = true,
        filePaths = [],
      } = body as {
        adAccountId: string;
        pageId: string;
        campaignId: string;
        sourceAdSetId: string;
        mode: "single_adset" | "per_creative";
        batchName: string;
        primaryText: string;
        headline: string;
        description: string;
        websiteUrl: string;
        ctaType: string;
        launchPaused: boolean;
        filePaths: string[];
      };

      if (!adAccountId || !pageId || !campaignId || !sourceAdSetId) {
        return NextResponse.json(
          { error: "Missing adAccountId, pageId, campaignId, or sourceAdSetId." },
          { status: 400 }
        );
      }
      if (!Array.isArray(filePaths) || filePaths.length === 0) {
        return NextResponse.json({ error: "Select at least 1 creative image to launch." }, { status: 400 });
      }

      // Security: allow only files inside known local pack directories
      const allowedDirs = LOCAL_PACK_ROOTS.map((p) => path.resolve(p.dir));
      const safeFiles = filePaths
        .map((fp) => path.resolve(fp))
        .filter((fp) => allowedDirs.some((d) => fp.startsWith(d + path.sep)) && fs.existsSync(fp));

      if (safeFiles.length === 0) {
        return NextResponse.json({ error: "No valid local creative files found." }, { status: 400 });
      }

      const status: "ACTIVE" | "PAUSED" = launchPaused ? "PAUSED" : "ACTIVE";
      let sharedAdSetId = "";

      if (mode === "single_adset") {
        const createdSet = await createAdSetFromSource(adAccountId, cfg.accessToken, {
          name: `${batchName} [Single Ad Set]`,
          campaignId,
          sourceAdSetId,
          isDynamicCreative: false,
        });
        sharedAdSetId = createdSet.id;
      }

      const results: { fileName: string; ok: boolean; adId?: string; adSetId?: string; error?: string }[] = [];

      for (const fp of safeFiles) {
        const fileName = path.basename(fp);
        const shortLabel = fileName.replace(/\.[^.]+$/, "");
        try {
          const buf = fs.readFileSync(fp);
          const { hash } = await uploadImageToMeta(adAccountId, cfg.accessToken, buf, fileName);

          const targetAdSetId =
            mode === "single_adset"
              ? sharedAdSetId
              : (
                  await createAdSetFromSource(adAccountId, cfg.accessToken, {
                    name: `${batchName} - ${shortLabel}`,
                    campaignId,
                    sourceAdSetId,
                    isDynamicCreative: false,
                  })
                ).id;

          const creative = await createSingleImageCreative(adAccountId, cfg.accessToken, {
            name: `${batchName} | ${shortLabel}`,
            imageHash: hash,
            primaryText,
            headline,
            description,
            ctaType,
            websiteUrl,
            pageId,
          });

          const ad = await createAd(adAccountId, cfg.accessToken, {
            name: shortLabel,
            adSetId: targetAdSetId,
            creativeId: creative.id,
            status,
          });

          results.push({ fileName, ok: true, adId: ad.id, adSetId: targetAdSetId });
        } catch (err) {
          results.push({
            fileName,
            ok: false,
            error: err instanceof Error ? err.message : "Upload failed",
          });
        }
      }

      const launched = results.filter((r) => r.ok).length;
      return NextResponse.json({
        ok: launched > 0,
        launched,
        total: safeFiles.length,
        status,
        results,
      });
    }

    return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Meta Ads API error" },
      { status: 500 }
    );
  }
}
