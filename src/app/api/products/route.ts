import { NextResponse } from "next/server";
import { getWorkspaceState, renderDesignMockups, resolveDataFilePath, saveWorkspaceState } from "@/lib/store";
import type { ProductStatus } from "@/lib/types";

export async function PATCH(request: Request) {
  const body = await request.json();
  const state = await getWorkspaceState();
  const bs = state.brandSettings;

  // Bulk status update
  if (Array.isArray(body.bulkProductIds) && body.status) {
    const ids = new Set<string>(body.bulkProductIds);
    const newStatus = body.status as ProductStatus;
    state.products = state.products.map((p) =>
      ids.has(p.id)
        ? {
            ...p,
            status: newStatus,
            conflictNote: undefined,
            pendingDiff: undefined,
            updatedAt: new Date().toISOString(),
          }
        : p
    );
    saveWorkspaceState(state);
    return NextResponse.json({ state });
  }

  const productId = String(body.productId || "");
  for (let i = 0; i < state.products.length; i++) {
    const p = state.products[i];
    if (p.id !== productId) continue;

    const baseName = body.baseName !== undefined ? String(body.baseName) : p.baseName;
    const fullTitle = [bs.titlePrefix, baseName, bs.titleSuffix].filter(Boolean).join(" ");
    const resolvedConflict = Boolean(body.resolveConflict);
    const nextPlacement = body.placement ? { ...p.placement, ...body.placement } : p.placement;

    let renderedMockups = p.renderedMockups;
    if (body.placement) {
      const design = state.designs.find((d) => d.id === p.designId);
      if (design) {
        renderedMockups = await renderDesignMockups(
          design.id,
          resolveDataFilePath(design.lightPngUrl),
          resolveDataFilePath(design.darkPngUrl),
          state.mockupTemplates,
          p.activeColors,
          nextPlacement,
          bs.defaultMockupOpacity
        );
        design.renderedMockups = renderedMockups;
      }
    }

    state.products[i] = {
      ...p,
      baseName,
      fullTitle,
      shopifyHandle: fullTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      leadColor: body.leadColor ?? p.leadColor,
      activeColors: Array.isArray(body.activeColors) ? body.activeColors : p.activeColors,
      placement: nextPlacement,
      renderedMockups,
      status: resolvedConflict ? "live" : (body.status ?? p.status),
      conflictNote: resolvedConflict ? undefined : p.conflictNote,
      pendingDiff: resolvedConflict ? undefined : p.pendingDiff,
      updatedAt: new Date().toISOString(),
    };
  }

  saveWorkspaceState(state);
  return NextResponse.json({ state });
}
