import { NextResponse } from "next/server";
import { getLocalSecrets, getWorkspaceState, saveLocalSecrets, saveWorkspaceState } from "@/lib/store";

export async function GET() {
  const state = await getWorkspaceState();
  const secrets = getLocalSecrets();
  if (secrets.printifyToken) {
    state.connections.printify.apiTokenMasked = `saved_••••${secrets.printifyToken.slice(-4)}`;
  }
  if (secrets.shopifyToken) {
    state.connections.shopify.accessTokenMasked = `saved_••••${secrets.shopifyToken.slice(-4)}`;
  }
  return NextResponse.json(state);
}

export async function PATCH(request: Request) {
  const body = await request.json();
  const state = await getWorkspaceState();

  if (body.secrets) {
    const saved = saveLocalSecrets(body.secrets);
    if (saved.printifyToken) {
      state.connections.printify.apiTokenMasked = `saved_••••${saved.printifyToken.slice(-4)}`;
    }
    if (saved.shopifyToken) {
      state.connections.shopify.accessTokenMasked = `saved_••••${saved.shopifyToken.slice(-4)}`;
    }
  }

  if (body.workspaceName) state.workspaceName = String(body.workspaceName);
  if (body.newBrand && body.newBrand.name) {
    const name = String(body.newBrand.name).trim();
    const storeDomain =
      String(body.newBrand.storeDomain || "").trim() ||
      `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "store"}.myshopify.com`;
    const newId = `brand-${Date.now().toString(36)}`;
    state.brands.push({ id: newId, name, storeDomain });
    state.activeBrandId = newId;
    state.brandSettings.brandName = name;
    state.connections.shopify.shopDomain = storeDomain;
    state.connections.shopify.storeName = name;
  }
  if (body.activeBrandId) {
    state.activeBrandId = String(body.activeBrandId);
    const found = state.brands.find((b) => b.id === state.activeBrandId);
    if (found) {
      state.brandSettings.brandName = found.name;
      state.connections.shopify.shopDomain = found.storeDomain;
    }
  }
  if (body.plan && ["sprout", "pro", "scale"].includes(body.plan)) {
    state.plan = body.plan;
    state.monthlyQuota = body.plan === "sprout" ? 30 : body.plan === "pro" ? 500 : 5000;
  }
  if (body.brandInkLight) state.brandInkLight = String(body.brandInkLight);
  if (body.brandInkDark) state.brandInkDark = String(body.brandInkDark);
  if (body.brandSettings) {
    state.brandSettings = { ...state.brandSettings, ...body.brandSettings };
  }
  if (body.connections) {
    state.connections = {
      printify: { ...state.connections.printify, ...(body.connections.printify ?? {}) },
      shopify: { ...state.connections.shopify, ...(body.connections.shopify ?? {}) },
    };
  }
  if (body.mockupTemplateUpdate) {
    const upd = body.mockupTemplateUpdate;
    state.mockupTemplates = state.mockupTemplates.map((m) =>
      m.id === upd.id ? { ...m, ...upd } : m
    );
  }

  saveWorkspaceState(state);
  return NextResponse.json(state);
}
