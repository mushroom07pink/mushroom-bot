import { NextResponse } from "next/server";
import { getLocalSecrets, saveLocalSecrets } from "@/lib/store";

export async function GET(request: Request) {
  const secrets = getLocalSecrets();
  const clientId = process.env.SHOPIFY_CLIENT_ID || secrets.shopifyClientId || "";
  const clientSecret = process.env.SHOPIFY_CLIENT_SECRET || secrets.shopifyClientSecret || "";
  const reqUrl = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || reqUrl.host;
  const proto = request.headers.get("x-forwarded-proto") || reqUrl.protocol.replace(":", "") || "http";
  const detectedOrigin = `${proto}://${host.replace(/^0\.0\.0\.0/, "localhost")}`;
  const appOrigin = (process.env.NEXT_PUBLIC_APP_URL || detectedOrigin).replace(/\/$/, "");

  return NextResponse.json({
    configured: Boolean(clientId && clientSecret),
    clientIdMasked: clientId ? `${clientId.slice(0, 6)}••••${clientId.slice(-4)}` : "",
    hasClientSecret: Boolean(clientSecret),
    callbackUrl: `${appOrigin}/api/shopify/oauth/callback`,
    scopes:
      "read_products,write_products,read_files,write_files,read_content,write_content,read_themes,write_themes,read_metaobjects,write_metaobjects",
  });
}

export async function POST(request: Request) {
  const body = await request.json();
  const clientId = String(body.clientId || "").trim();
  const clientSecret = String(body.clientSecret || "").trim();

  if (!clientId && !clientSecret) {
    return NextResponse.json({ error: "请填入 Client ID 和 Client Secret" }, { status: 400 });
  }

  saveLocalSecrets({
    shopifyClientId: clientId || undefined,
    shopifyClientSecret: clientSecret || undefined,
  });

  const secrets = getLocalSecrets();
  const finalId = process.env.SHOPIFY_CLIENT_ID || secrets.shopifyClientId || "";
  const finalSecret = process.env.SHOPIFY_CLIENT_SECRET || secrets.shopifyClientSecret || "";

  return NextResponse.json({
    ok: true,
    configured: Boolean(finalId && finalSecret),
    clientIdMasked: finalId ? `${finalId.slice(0, 6)}••••${finalId.slice(-4)}` : "",
    hasClientSecret: Boolean(finalSecret),
  });
}
