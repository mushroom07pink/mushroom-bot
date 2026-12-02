import type { GarmentBlankId, PaletteColor } from "./types";

export interface PrintifyProviderSpec {
  id: number;
  name: string;
  location: string;
  avgProductionDays: string;
  baseCostCents: number;
  supportedColorNames: string[];
}

export interface PrintifyBlueprintSpec {
  id: GarmentBlankId;
  blueprintId: number;
  name: string;
  shortDesc: string;
  maxPrintWidthCm: number;
  sizes: string[];
  colors: PaletteColor[];
  providers: PrintifyProviderSpec[];
}

export const PRINTIFY_CATALOG: PrintifyBlueprintSpec[] = [
  {
    id: "cc-1717",
    blueprintId: 706,
    name: "Comfort Colors 1717",
    shortDesc: "Garment-Dyed Heavyweight Tee · 6.1 oz 100% Ring-Spun Cotton",
    maxPrintWidthCm: 38.05,
    sizes: ["S", "M", "L", "XL", "2XL", "3XL", "4XL"],
    colors: [
      { name: "Ivory", hex: "#F1ECE1", isDark: false },
      { name: "White", hex: "#FAF9F6", isDark: false },
      { name: "Bay", hex: "#9EB3AD", isDark: false },
      { name: "Butter", hex: "#F2E2A8", isDark: false },
      { name: "Blossom", hex: "#EABCC3", isDark: false },
      { name: "Chambray", hex: "#B9CAD8", isDark: false },
      { name: "Grey", hex: "#9A9B9D", isDark: false },
      { name: "Sandstone", hex: "#C8B8A4", isDark: false },
      { name: "Seafoam", hex: "#B9C9BD", isDark: false },
      { name: "Chalky Mint", hex: "#9CC4B8", isDark: false },
      { name: "Flo Blue", hex: "#7695B8", isDark: false },
      { name: "Hemp", hex: "#8B8F7C", isDark: false },
      { name: "Khaki", hex: "#B6A58A", isDark: false },
      { name: "Pepper", hex: "#3A3A3C", isDark: true },
      { name: "Black", hex: "#202022", isDark: true },
      { name: "Espresso", hex: "#3B2F2A", isDark: true },
      { name: "Moss", hex: "#4D5D4E", isDark: true },
      { name: "Blue Jean", hex: "#5C748C", isDark: true },
      { name: "Berry", hex: "#824558", isDark: true },
      { name: "Terracotta", hex: "#B35D47", isDark: true },
      { name: "Crimson", hex: "#7A2D37", isDark: true },
      { name: "True Navy", hex: "#243044", isDark: true },
      { name: "Crunchberry", hex: "#B85468", isDark: true },
      { name: "Yam", hex: "#B3683B", isDark: true },
    ],
    providers: [
      {
        id: 39,
        name: "SwiftPOD",
        location: "USA",
        avgProductionDays: "1.8 days",
        baseCostCents: 1348,
        supportedColorNames: [
          "Ivory", "White", "Bay", "Butter", "Blossom", "Chambray", "Grey",
          "Sandstone", "Seafoam", "Chalky Mint", "Flo Blue", "Hemp", "Khaki",
          "Pepper", "Black", "Espresso", "Moss", "Blue Jean", "Berry",
          "Terracotta", "Crimson", "True Navy", "Crunchberry", "Yam",
        ],
      },
      {
        id: 29,
        name: "Monster Digital",
        location: "USA",
        avgProductionDays: "2.1 days",
        baseCostCents: 1392,
        supportedColorNames: [
          "Ivory", "White", "Bay", "Butter", "Blossom", "Chambray", "Grey",
          "Seafoam", "Pepper", "Black", "Espresso", "Moss", "Blue Jean",
          "Berry", "Crimson", "True Navy",
        ],
      },
      {
        id: 99,
        name: "Printify Choice",
        location: "USA (Auto-Routed)",
        avgProductionDays: "1.6 days",
        baseCostCents: 1319,
        supportedColorNames: [
          "Ivory", "White", "Bay", "Butter", "Blossom", "Chambray", "Grey",
          "Sandstone", "Pepper", "Black", "Espresso", "Moss", "Blue Jean",
          "Berry", "True Navy", "Yam",
        ],
      },
      {
        id: 41,
        name: "Dimona Tee",
        location: "USA",
        avgProductionDays: "2.4 days",
        baseCostCents: 1410,
        supportedColorNames: [
          "Ivory", "White", "Bay", "Blossom", "Grey", "Pepper", "Black",
          "Moss", "Blue Jean", "True Navy",
        ],
      },
    ],
  },
  {
    id: "bc-3001",
    blueprintId: 12,
    name: "Bella+Canvas 3001",
    shortDesc: "Unisex Jersey Short Sleeve · Retail Fit",
    maxPrintWidthCm: 35.56,
    sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
    colors: [
      { name: "White", hex: "#FFFFFF", isDark: false },
      { name: "Natural", hex: "#EDE6D8", isDark: false },
      { name: "Athletic Heather", hex: "#C8C9CB", isDark: false },
      { name: "Heather Peach", hex: "#F0C5B2", isDark: false },
      { name: "Sage", hex: "#9EB0A2", isDark: false },
      { name: "Tan", hex: "#CBB89D", isDark: false },
      { name: "Black", hex: "#1B1B1D", isDark: true },
      { name: "Dark Grey Heather", hex: "#4A4C4F", isDark: true },
      { name: "Navy", hex: "#1F2B3D", isDark: true },
      { name: "Forest", hex: "#284234", isDark: true },
      { name: "Army", hex: "#4D533E", isDark: true },
      { name: "Mauve", hex: "#9C6D75", isDark: true },
    ],
    providers: [
      {
        id: 29,
        name: "Monster Digital",
        location: "USA",
        avgProductionDays: "1.9 days",
        baseCostCents: 998,
        supportedColorNames: [
          "White", "Natural", "Athletic Heather", "Heather Peach", "Sage", "Tan",
          "Black", "Dark Grey Heather", "Navy", "Forest", "Army", "Mauve",
        ],
      },
      {
        id: 39,
        name: "SwiftPOD",
        location: "USA",
        avgProductionDays: "1.7 days",
        baseCostCents: 1015,
        supportedColorNames: [
          "White", "Natural", "Athletic Heather", "Sage", "Black",
          "Dark Grey Heather", "Navy", "Forest", "Army",
        ],
      },
      {
        id: 99,
        name: "Printify Choice",
        location: "USA (Auto-Routed)",
        avgProductionDays: "1.5 days",
        baseCostCents: 974,
        supportedColorNames: [
          "White", "Natural", "Athletic Heather", "Heather Peach", "Sage",
          "Black", "Dark Grey Heather", "Navy", "Forest",
        ],
      },
    ],
  },
  {
    id: "gildan-64000",
    blueprintId: 145,
    name: "Gildan 64000",
    shortDesc: "Softstyle T-Shirt · Lightweight Ring-Spun",
    maxPrintWidthCm: 35.56,
    sizes: ["S", "M", "L", "XL", "2XL", "3XL"],
    colors: [
      { name: "White", hex: "#FFFFFF", isDark: false },
      { name: "Natural", hex: "#ECE4D5", isDark: false },
      { name: "Sand", hex: "#D5C6B3", isDark: false },
      { name: "Light Blue", hex: "#A8C3D8", isDark: false },
      { name: "Black", hex: "#1C1C1E", isDark: true },
      { name: "Dark Heather", hex: "#4B4E53", isDark: true },
      { name: "Military Green", hex: "#505A45", isDark: true },
      { name: "Navy", hex: "#202A3B", isDark: true },
    ],
    providers: [
      {
        id: 39,
        name: "SwiftPOD",
        location: "USA",
        avgProductionDays: "1.8 days",
        baseCostCents: 842,
        supportedColorNames: [
          "White", "Natural", "Sand", "Light Blue", "Black",
          "Dark Heather", "Military Green", "Navy",
        ],
      },
      {
        id: 99,
        name: "Printify Choice",
        location: "USA (Auto-Routed)",
        avgProductionDays: "1.6 days",
        baseCostCents: 819,
        supportedColorNames: ["White", "Sand", "Light Blue", "Black", "Dark Heather", "Navy"],
      },
    ],
  },
  {
    id: "gildan-5000",
    blueprintId: 6,
    name: "Gildan 5000",
    shortDesc: "Heavy Cotton Classic Tee · 5.3 oz",
    maxPrintWidthCm: 35.56,
    sizes: ["S", "M", "L", "XL", "2XL", "3XL", "4XL"],
    colors: [
      { name: "White", hex: "#FFFFFF", isDark: false },
      { name: "Sport Grey", hex: "#C2C4C6", isDark: false },
      { name: "Sand", hex: "#D7C9B7", isDark: false },
      { name: "Light Pink", hex: "#F2C6CE", isDark: false },
      { name: "Black", hex: "#1B1B1D", isDark: true },
      { name: "Navy", hex: "#1E2A3C", isDark: true },
      { name: "Forest Green", hex: "#274133", isDark: true },
      { name: "Maroon", hex: "#632632", isDark: true },
    ],
    providers: [
      {
        id: 29,
        name: "Monster Digital",
        location: "USA",
        avgProductionDays: "1.9 days",
        baseCostCents: 785,
        supportedColorNames: [
          "White", "Sport Grey", "Sand", "Light Pink", "Black",
          "Navy", "Forest Green", "Maroon",
        ],
      },
      {
        id: 99,
        name: "Printify Choice",
        location: "USA (Auto-Routed)",
        avgProductionDays: "1.5 days",
        baseCostCents: 762,
        supportedColorNames: ["White", "Sport Grey", "Sand", "Black", "Navy", "Forest Green"],
      },
    ],
  },
];

export function getBlueprintSpec(id: GarmentBlankId): PrintifyBlueprintSpec {
  return PRINTIFY_CATALOG.find((b) => b.id === id) ?? PRINTIFY_CATALOG[0];
}

export function getProviderSpec(
  blueprint: PrintifyBlueprintSpec,
  providerId: number
): PrintifyProviderSpec {
  return blueprint.providers.find((p) => p.id === providerId) ?? blueprint.providers[0];
}
