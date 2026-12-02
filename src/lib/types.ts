export type PlanTier = "sprout" | "pro" | "scale";

export type GarmentTrack = "dual" | "single";

export type GarmentBlankId = "cc-1717" | "bc-3001" | "gildan-64000" | "gildan-5000";

export type ProductStatus = "live" | "draft" | "processing" | "pending_updates" | "needs_attention";

export interface PaletteColor {
  name: string;
  hex: string;
  isDark: boolean;
}

export interface TimelineEntry {
  step: string;
  detail: string;
  status: "ok" | "warn";
}

export interface DesignAsset {
  id: string;
  skuCode: string;
  originalFileName: string;
  title: string;
  pillar: string;
  garmentTrack: GarmentTrack;
  originalUrl: string;
  lightPngUrl: string;
  darkPngUrl: string;
  width: number;
  height: number;
  aiHeadline: string;
  aiDescription: string;
  aiTags: string[];
  keptColors: string[];
  droppedColors: { color: string; reason: string }[];
  /** Map of garmentColor -> real Sharp-composited studio mockup URL */
  renderedMockups: Record<string, string>;
  timeline: TimelineEntry[];
  status: "draft" | "ready" | "live";
  createdAt: string;
}

export interface ProductPlacement {
  scale: number; // 0.20 - 0.65
  xOffset: number; // -0.15 - +0.15
  yRatio: number; // 0.14 - 0.48
  rotateDeg: number; // -45 - +45
}

export interface ProductRecord {
  id: string;
  designId: string;
  skuCode: string;
  baseName: string;
  fullTitle: string;
  shopifyHandle: string;
  status: ProductStatus;
  leadColor: string;
  activeColors: string[];
  renderedMockups: Record<string, string>;
  fromPriceCents: number;
  placement: ProductPlacement;
  printifyProductId: string;
  shopifyProductId: string;
  conflictNote?: string;
  pendingDiff?: string;
  updatedAt: string;
}

export interface MockupTemplate {
  id: string;
  name: string;
  garmentColor: string;
  garmentHex: string;
  isDarkGarment: boolean;
  imageUrl: string;
  blendMode: "multiply" | "screen" | "normal";
  blendOpacity: number;
  scale: number;
  xOffset: number;
  yRatio: number;
  enabled: boolean;
}

export interface BrandSettings {
  brandName: string;
  garmentBlankId: GarmentBlankId;
  garmentName: string;
  printifyBlueprintId: number;
  printifyProviderId: number;
  providerName: string;
  enabledSizes: string[];
  maxPrintWidth: number;
  maxPrintUnit: "cm" | "in";
  palette: PaletteColor[];
  defaultMockupOpacity: number;
  sizePricesCents: Record<string, number>;
  compareAtEnabled: boolean;
  compareAtMarkupCents: number;
  titlePrefix: string;
  titleSuffix: string;
  aiProductTitles: boolean;
  descriptionHtml: string;
  publishMode: "review-first" | "full-auto";
  productPageTemplate: string;
  shippingProfile: string;
  salesChannels: {
    onlineStore: boolean;
    shop: boolean;
    facebookInstagram: boolean;
  };
  autoSwatchMetaobjects: boolean;
}

export interface StoreConnectionConfig {
  printify: {
    connected: boolean;
    mode: "sandbox" | "live";
    shopId: string;
    shopName: string;
    apiTokenMasked: string;
  };
  shopify: {
    connected: boolean;
    mode: "sandbox" | "live";
    shopDomain: string;
    storeName: string;
    accessTokenMasked: string;
  };
}

export interface PublishJobItemResult {
  designId: string;
  designTitle: string;
  status: "queued" | "compositing" | "printify" | "shopify" | "done" | "error";
  printifyProductId?: string;
  shopifyProductId?: string;
  mockupsGenerated: number;
  message: string;
}

export interface PublishJob {
  id: string;
  category: "import" | "mockup_generation" | "publish";
  templateName: string;
  mode: "sandbox" | "live";
  status: "queued" | "running" | "completed" | "failed";
  totalItems: number;
  completedItems: number;
  failedItems: number;
  createdAt: string;
  finishedAt?: string;
  items: PublishJobItemResult[];
  logs: { ts: string; level: "info" | "success" | "warn" | "error"; text: string }[];
}

export interface WorkspaceState {
  workspaceName: string;
  activeBrandId: string;
  brands: { id: string; name: string; storeDomain: string }[];
  ownerEmail: string;
  plan: PlanTier;
  monthlyQuota: number;
  monthlyUsed: number;
  brandInkLight: string;
  brandInkDark: string;
  brandSettings: BrandSettings;
  connections: StoreConnectionConfig;
  designs: DesignAsset[];
  products: ProductRecord[];
  mockupTemplates: MockupTemplate[];
  jobs: PublishJob[];
}
