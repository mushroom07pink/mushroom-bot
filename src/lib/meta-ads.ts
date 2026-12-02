import fs from "fs";
import path from "path";
import sharp from "sharp";

const META_API_BASE = "https://graph.facebook.com/v22.0";
const META_CONFIG_PATH = path.join(process.cwd(), "data", "meta-config.json");

export interface MetaSavedConfig {
  accessToken: string;
  defaultAdAccountId?: string;
  defaultPageId?: string;
  updatedAt?: string;
}

export function loadMetaConfig(): MetaSavedConfig {
  try {
    if (fs.existsSync(META_CONFIG_PATH)) {
      return JSON.parse(fs.readFileSync(META_CONFIG_PATH, "utf-8")) as MetaSavedConfig;
    }
  } catch {
    // ignore corrupted config
  }
  return { accessToken: process.env.META_ADS_ACCESS_TOKEN || "" };
}

export function saveMetaConfig(partial: Partial<MetaSavedConfig>): MetaSavedConfig {
  const current = loadMetaConfig();
  const next: MetaSavedConfig = {
    ...current,
    ...partial,
    updatedAt: new Date().toISOString(),
  };
  fs.mkdirSync(path.dirname(META_CONFIG_PATH), { recursive: true });
  fs.writeFileSync(META_CONFIG_PATH, JSON.stringify(next, null, 2), "utf-8");
  return next;
}

export async function metaGet(endpoint: string, accessToken: string, params?: Record<string, string>) {
  const url = new URL(`${META_API_BASE}${endpoint}`);
  url.searchParams.set("access_token", accessToken);
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  }
  const res = await fetch(url.toString());
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Meta API error: ${res.status}`);
  }
  return res.json();
}

export async function metaPost(endpoint: string, accessToken: string, body: Record<string, unknown>) {
  const res = await fetch(`${META_API_BASE}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, access_token: accessToken }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = err?.error?.error_user_msg || err?.error?.message || `Meta API error: ${res.status}`;
    const detail = err?.error?.error_data ? ` [${JSON.stringify(err.error.error_data)}]` : "";
    throw new Error(`${msg}${detail}`);
  }
  return res.json();
}

export async function getAdAccounts(accessToken: string) {
  const data = await metaGet("/me/adaccounts", accessToken, {
    fields: "id,name,account_id,account_status,currency",
    limit: "100",
  });
  return (data.data || []) as { id: string; name: string; account_id: string; currency?: string }[];
}

export async function getPages(accessToken: string) {
  const data = await metaGet("/me/accounts", accessToken, {
    fields: "id,name",
    limit: "100",
  });
  return (data.data || []) as { id: string; name: string }[];
}

export async function getCampaigns(adAccountId: string, accessToken: string) {
  const data = await metaGet(`/${adAccountId}/campaigns`, accessToken, {
    fields: "id,name,status,objective",
    limit: "100",
  });
  return (data.data || []) as { id: string; name: string; status: string; objective?: string }[];
}

export async function getAdSets(campaignId: string, accessToken: string) {
  const data = await metaGet(`/${campaignId}/adsets`, accessToken, {
    fields: "id,name,status",
    limit: "100",
  });
  return (data.data || []) as { id: string; name: string; status: string }[];
}

export async function getAdSetDetails(adSetId: string, accessToken: string) {
  return metaGet(`/${adSetId}`, accessToken, {
    fields:
      "name,targeting,billing_event,optimization_goal,bid_amount,bid_strategy,daily_budget,lifetime_budget,start_time,end_time,promoted_object,destination_type,attribution_spec,status",
  });
}

export async function createAdSetFromSource(
  adAccountId: string,
  accessToken: string,
  params: {
    name: string;
    campaignId: string;
    sourceAdSetId: string;
    isDynamicCreative?: boolean;
  }
) {
  const source = await getAdSetDetails(params.sourceAdSetId, accessToken);
  const targeting = { ...(source.targeting || {}) };
  delete targeting.targeting_optimization;

  const body: Record<string, unknown> = {
    name: params.name,
    campaign_id: params.campaignId,
    targeting,
    billing_event: source.billing_event || "IMPRESSIONS",
    optimization_goal: source.optimization_goal || "OFFSITE_CONVERSIONS",
    status: "PAUSED",
    is_dynamic_creative: Boolean(params.isDynamicCreative),
  };

  if (source.bid_amount) body.bid_amount = source.bid_amount;
  if (source.bid_strategy) body.bid_strategy = source.bid_strategy;
  if (source.promoted_object) body.promoted_object = source.promoted_object;
  if (source.destination_type) body.destination_type = source.destination_type;
  if (source.attribution_spec) body.attribution_spec = source.attribution_spec;

  if (source.lifetime_budget && source.end_time && new Date(source.end_time) > new Date()) {
    body.lifetime_budget = source.lifetime_budget;
    body.end_time = source.end_time;
  } else if (source.daily_budget) {
    body.daily_budget = source.daily_budget;
  } else {
    body.daily_budget = "2000"; // $20/day safe fallback
  }

  return metaPost(`/${adAccountId}/adsets`, accessToken, body) as Promise<{ id: string }>;
}

export async function uploadImageToMeta(
  adAccountId: string,
  accessToken: string,
  imageBuffer: Buffer,
  fileName: string
): Promise<{ hash: string }> {
  let finalBuffer = imageBuffer;
  let finalName = fileName;
  const ext = fileName.split(".").pop()?.toLowerCase();
  if (ext && !["jpg", "jpeg", "png"].includes(ext)) {
    finalBuffer = Buffer.from(await sharp(imageBuffer).jpeg({ quality: 92 }).toBuffer());
    finalName = fileName.replace(/\.[^.]+$/, ".jpg");
  }

  const formData = new FormData();
  formData.append("access_token", accessToken);
  formData.append("filename", finalName);
  formData.append("source", new Blob([new Uint8Array(finalBuffer)], { type: "image/jpeg" }), finalName);

  const res = await fetch(`${META_API_BASE}/${adAccountId}/adimages`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Image upload failed: ${res.status}`);
  }
  const data = await res.json();
  const images = data.images as Record<string, { hash: string }>;
  const key = Object.keys(images)[0];
  return { hash: images[key].hash };
}

export async function createSingleImageCreative(
  adAccountId: string,
  accessToken: string,
  params: {
    name: string;
    imageHash: string;
    primaryText: string;
    headline: string;
    description: string;
    ctaType: string;
    websiteUrl: string;
    pageId: string;
  }
) {
  return metaPost(`/${adAccountId}/adcreatives`, accessToken, {
    name: params.name,
    object_story_spec: {
      page_id: params.pageId,
      link_data: {
        image_hash: params.imageHash,
        link: params.websiteUrl,
        message: params.primaryText,
        name: params.headline,
        description: params.description,
        call_to_action: { type: params.ctaType },
      },
    },
  }) as Promise<{ id: string }>;
}

export async function createAd(
  adAccountId: string,
  accessToken: string,
  params: {
    name: string;
    adSetId: string;
    creativeId: string;
    status: "ACTIVE" | "PAUSED";
  }
) {
  return metaPost(`/${adAccountId}/ads`, accessToken, {
    name: params.name,
    adset_id: params.adSetId,
    creative: { creative_id: params.creativeId },
    status: params.status,
  }) as Promise<{ id: string }>;
}
