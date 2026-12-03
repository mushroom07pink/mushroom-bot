import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { ShopifyClient } from "@/lib/shopify";
import { getLocalSecrets, getWorkspaceState, saveLocalSecrets, saveWorkspaceState } from "@/lib/store";

function verifyShopifyHmac(params: URLSearchParams, clientSecret: string): boolean {
  const receivedHmac = params.get("hmac");
  if (!receivedHmac) return false;

  const entries: string[] = [];
  params.forEach((value, key) => {
    if (key === "hmac" || key === "signature") return;
    entries.push(`${key}=${value}`);
  });
  entries.sort();
  const message = entries.join("&");

  const computed = crypto
    .createHmac("sha256", clientSecret)
    .update(message)
    .digest("hex");

  const a = Buffer.from(computed, "utf8");
  const b = Buffer.from(receivedHmac, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  const reqUrl = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || reqUrl.host;
  const proto = request.headers.get("x-forwarded-proto") || reqUrl.protocol.replace(":", "") || "http";
  const detectedOrigin = `${proto}://${host.replace(/^0\.0\.0\.0/, "localhost")}`;
  const appOrigin = (process.env.NEXT_PUBLIC_APP_URL || detectedOrigin).replace(/\/$/, "");
  const params = reqUrl.searchParams;

  const shop = (params.get("shop") || "").trim().toLowerCase();
  const code = (params.get("code") || "").trim();
  const stateParam = (params.get("state") || "").trim();
  const cookieState = request.cookies.get("mb_shopify_oauth_state")?.value || "";

  if (!shop || !code || !/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(shop)) {
    return NextResponse.redirect(`${appOrigin}/?shopify_oauth=error&reason=missing_params`);
  }

  if (cookieState && stateParam !== cookieState) {
    return NextResponse.redirect(`${appOrigin}/?shopify_oauth=error&reason=state_mismatch`);
  }

  const secrets = getLocalSecrets();
  const clientId = process.env.SHOPIFY_CLIENT_ID || secrets.shopifyClientId || "";
  const clientSecret = process.env.SHOPIFY_CLIENT_SECRET || secrets.shopifyClientSecret || "";

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${appOrigin}/?shopify_oauth=error&reason=missing_app_credentials`);
  }

  if (!verifyShopifyHmac(params, clientSecret)) {
    return NextResponse.redirect(`${appOrigin}/?shopify_oauth=error&reason=invalid_hmac`);
  }

  try {
    // Shopify 2026 requires expiring offline tokens (expiring=1) with automatic refresh_token rotation
    const formBody = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      expiring: "1",
    });

    const tokenRes = await fetch(`https://${shop}/admin/oauth/access_token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formBody.toString(),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      console.error("[Shopify OAuth] token exchange failed:", errText);
      return NextResponse.redirect(`${appOrigin}/?shopify_oauth=error&reason=token_exchange_failed`);
    }

    const tokenJson = (await tokenRes.json()) as {
      access_token?: string;
      expires_in?: number;
      refresh_token?: string;
      scope?: string;
    };
    const accessToken = tokenJson.access_token?.trim();
    if (!accessToken) {
      return NextResponse.redirect(`${appOrigin}/?shopify_oauth=error&reason=empty_token`);
    }

    const expiresAt = tokenJson.expires_in
      ? Date.now() + tokenJson.expires_in * 1000
      : Date.now() + 3600 * 1000;

    // Verify connection & fetch real store name
    const client = new ShopifyClient(shop, accessToken);
    const shopInfo = await client.verifyConnection();

    // Persist securely in local/cloud Volume .secrets.json + workspace.json
    saveLocalSecrets({
      shopifyToken: accessToken,
      shopifyRefreshToken: tokenJson.refresh_token?.trim() || undefined,
      shopifyTokenExpiresAt: expiresAt,
      shopifyDomain: shopInfo.myshopifyDomain || shop,
    });
    const ws = await getWorkspaceState();
    ws.connections.shopify = {
      ...ws.connections.shopify,
      connected: true,
      mode: "live",
      shopDomain: shopInfo.myshopifyDomain || shop,
      storeName: shopInfo.name || shop,
      accessTokenMasked: `oauth_••••${accessToken.slice(-4)}`,
    };
    saveWorkspaceState(ws);

    const okRes = NextResponse.redirect(
      `${appOrigin}/?shopify_oauth=success&shop=${encodeURIComponent(shopInfo.name || shop)}`
    );
    okRes.cookies.delete("mb_shopify_oauth_state");
    return okRes;
  } catch (err) {
    console.error("[Shopify OAuth] callback error:", err);
    return NextResponse.redirect(`${appOrigin}/?shopify_oauth=error&reason=callback_exception`);
  }
}
