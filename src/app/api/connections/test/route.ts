import { NextResponse } from "next/server";
import { PrintifyClient } from "@/lib/printify";
import { ShopifyClient } from "@/lib/shopify";
import { getLocalSecrets, getWorkspaceState, saveLocalSecrets, saveWorkspaceState } from "@/lib/store";

export async function POST(request: Request) {
  const body = await request.json();
  const secrets = getLocalSecrets();
  const printifyToken = String(body.printifyToken || secrets.printifyToken || "").trim();
  const shopifyToken = String(body.shopifyToken || secrets.shopifyToken || "").trim();
  const shopifyDomain = String(body.shopifyDomain || "").trim();

  const state = await getWorkspaceState();
  const results: {
    printify?: { ok: boolean; detail: string; shops?: { id: number; title: string }[] };
    shopify?: { ok: boolean; detail: string };
    state?: typeof state;
  } = {};

  if (printifyToken) {
    try {
      const client = new PrintifyClient(printifyToken);
      const shops = await client.listShops();
      saveLocalSecrets({ printifyToken });
      if (shops[0]) {
        state.connections.printify.shopId = String(shops[0].id);
        state.connections.printify.shopName = shops[0].title;
      }
      state.connections.printify.apiTokenMasked = `saved_••••${printifyToken.slice(-4)}`;
      results.printify = {
        ok: true,
        detail: `已连通并保存 Token！自动回填店铺：${shops[0]?.title || "Default"} (#${shops[0]?.id || ""})`,
        shops: shops.map((s) => ({ id: s.id, title: s.title })),
      };
    } catch (err) {
      results.printify = {
        ok: false,
        detail: err instanceof Error ? err.message : "Printify 连接失败",
      };
    }
  }

  if (shopifyDomain && shopifyToken) {
    try {
      const client = new ShopifyClient(shopifyDomain, shopifyToken);
      const shop = await client.verifyConnection();
      saveLocalSecrets({ shopifyToken });
      state.connections.shopify.shopDomain = shop.myshopifyDomain;
      state.connections.shopify.storeName = shop.name;
      state.connections.shopify.accessTokenMasked = `saved_••••${shopifyToken.slice(-4)}`;
      results.shopify = {
        ok: true,
        detail: `已连通并保存 Token：${shop.name} (${shop.myshopifyDomain})`,
      };
    } catch (err) {
      results.shopify = {
        ok: false,
        detail: err instanceof Error ? err.message : "Shopify 连接失败",
      };
    }
  }

  saveWorkspaceState(state);
  results.state = state;
  return NextResponse.json(results);
}
