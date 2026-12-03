import crypto from "crypto";
import { NextResponse } from "next/server";
import { getLocalSecrets } from "@/lib/store";

const SHOPIFY_SCOPES = [
  "read_products",
  "write_products",
  "read_files",
  "write_files",
  "read_content",
  "write_content",
  "read_themes",
  "write_themes",
  "read_metaobjects",
  "write_metaobjects",
].join(",");

async function resolveShopDomain(raw: string): Promise<string | null> {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
  if (!cleaned) return null;

  // Already a myshopify.com domain or bare handle
  const direct = cleaned.includes(".") ? cleaned : `${cleaned}.myshopify.com`;
  if (/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(direct)) {
    return direct;
  }

  // Custom storefront domain (e.g. www.leftglowing.com) -> auto-detect *.myshopify.com from storefront HTML
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`https://${cleaned}/`, {
      signal: controller.signal,
      redirect: "follow",
    });
    clearTimeout(timer);
    if (res.ok) {
      const html = await res.text();
      const match = html.match(/([a-z0-9][a-z0-9-]*\.myshopify\.com)/i);
      if (match?.[1]) {
        return match[1].toLowerCase();
      }
    }
  } catch {
    // ignore fetch error
  }
  return null;
}

export async function GET(request: Request) {
  const reqUrl = new URL(request.url);
  const rawShop = reqUrl.searchParams.get("shop") || "";
  const shop = await resolveShopDomain(rawShop);

  if (!shop) {
    return NextResponse.redirect(
      new URL("/?shopify_oauth=error&reason=invalid_shop", reqUrl.origin)
    );
  }

  const secrets = getLocalSecrets();
  const clientId = process.env.SHOPIFY_CLIENT_ID || secrets.shopifyClientId || "";
  const clientSecret = process.env.SHOPIFY_CLIENT_SECRET || secrets.shopifyClientSecret || "";

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL("/?shopify_oauth=error&reason=missing_app_credentials", reqUrl.origin)
    );
  }

  const stateNonce = crypto.randomBytes(16).toString("hex");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || reqUrl.host;
  const proto = request.headers.get("x-forwarded-proto") || reqUrl.protocol.replace(":", "") || "http";
  const detectedOrigin = `${proto}://${host.replace(/^0\.0\.0\.0/, "localhost")}`;
  const appOrigin = (process.env.NEXT_PUBLIC_APP_URL || detectedOrigin).replace(/\/$/, "");
  const redirectUri = `${appOrigin}/api/shopify/oauth/callback`;

  const authUrl = new URL(`https://${shop}/admin/oauth/authorize`);
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("scope", SHOPIFY_SCOPES);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("state", stateNonce);

  const res = NextResponse.redirect(authUrl.toString());
  res.cookies.set("mb_shopify_oauth_state", stateNonce, {
    httpOnly: true,
    sameSite: "lax",
    secure: appOrigin.startsWith("https://"),
    path: "/",
    maxAge: 600,
  });
  return res;
}
