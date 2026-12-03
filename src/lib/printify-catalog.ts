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
      { name: "Banana", hex: "#FFECB9", isDark: false },
      { name: "Bay", hex: "#C3CFC1", isDark: false },
      { name: "Berry", hex: "#875570", isDark: true },
      { name: "Black", hex: "#000000", isDark: true },
      { name: "Blossom", hex: "#F8D1E2", isDark: false },
      { name: "Blue Jean", hex: "#636D82", isDark: true },
      { name: "Blue Spruce", hex: "#536758", isDark: true },
      { name: "Boysenberry", hex: "#883057", isDark: true },
      { name: "Brick", hex: "#914A4A", isDark: true },
      { name: "Bright Orange", hex: "#FFAD4F", isDark: false },
      { name: "Bright Salmon", hex: "#FF6B50", isDark: false },
      { name: "Burnt Orange", hex: "#E27C4B", isDark: false },
      { name: "Butter", hex: "#F5E1A4", isDark: false },
      { name: "Chalky Mint", hex: "#A7DCD4", isDark: false },
      { name: "Chambray", hex: "#E2F7FF", isDark: false },
      { name: "Chili", hex: "#853F44", isDark: true },
      { name: "China Blue", hex: "#43516E", isDark: true },
      { name: "Citrus", hex: "#FFC86E", isDark: false },
      { name: "Crimson", hex: "#B65858", isDark: true },
      { name: "Crunchberry", hex: "#EB7CA2", isDark: false },
      { name: "Cumin", hex: "#B06C62", isDark: true },
      { name: "Denim", hex: "#4E5064", isDark: true },
      { name: "Espresso", hex: "#846B5B", isDark: true },
      { name: "Flo Blue", hex: "#7682C2", isDark: true },
      { name: "Granite", hex: "#8A8E90", isDark: false },
      { name: "Grape", hex: "#645C81", isDark: true },
      { name: "Graphite", hex: "#373231", isDark: true },
      { name: "Grass", hex: "#488B6F", isDark: true },
      { name: "Grey", hex: "#909090", isDark: false },
      { name: "Heliconia", hex: "#E37699", isDark: false },
      { name: "Hemp", hex: "#676A4A", isDark: true },
      { name: "Hydrangea", hex: "#B2DAF3", isDark: false },
      { name: "Ice Blue", hex: "#7B8E95", isDark: true },
      { name: "Island Green", hex: "#54B188", isDark: false },
      { name: "Island Reef", hex: "#A2D8C2", isDark: false },
      { name: "Ivory", hex: "#FFF7E7", isDark: false },
      { name: "Khaki", hex: "#AEA583", isDark: false },
      { name: "Kiwi", hex: "#C9DB77", isDark: false },
      { name: "Lagoon", hex: "#3BA5B5", isDark: true },
      { name: "Lagoon Blue", hex: "#89E4ED", isDark: false },
      { name: "Light Green", hex: "#69826A", isDark: true },
      { name: "Melon", hex: "#FF9A5F", isDark: false },
      { name: "Midnight", hex: "#414A5B", isDark: true },
      { name: "Moss", hex: "#747F66", isDark: true },
      { name: "Mustard", hex: "#D0AE6E", isDark: false },
      { name: "Mystic Blue", hex: "#647CA3", isDark: true },
      { name: "Navy", hex: "#52525E", isDark: true },
      { name: "Neon Lemon", hex: "#C9DB78", isDark: false },
      { name: "Neon Pink", hex: "#F57CAF", isDark: false },
      { name: "Neon Red Orange", hex: "#FF867B", isDark: false },
      { name: "Neon Violet", hex: "#E8ACE3", isDark: false },
      { name: "Orchid", hex: "#CBB3CC", isDark: false },
      { name: "Paprika", hex: "#FF4645", isDark: true },
      { name: "Peachy", hex: "#F7C3AE", isDark: false },
      { name: "Peony", hex: "#EB979B", isDark: false },
      { name: "Pepper", hex: "#5F605B", isDark: true },
      { name: "Periwinkle", hex: "#6570AF", isDark: true },
      { name: "Red", hex: "#A80D27", isDark: true },
      { name: "Royal Caribe", hex: "#5D8AC7", isDark: true },
      { name: "Sage", hex: "#6D775C", isDark: true },
      { name: "Sandstone", hex: "#A69F88", isDark: false },
      { name: "Sapphire", hex: "#03B2D3", isDark: true },
      { name: "Seafoam", hex: "#609A95", isDark: true },
      { name: "Terracotta", hex: "#DB8C76", isDark: false },
      { name: "Topaz Blue", hex: "#1F6171", isDark: true },
      { name: "True Navy", hex: "#1C1B32", isDark: true },
      { name: "Vineyard", hex: "#65403B", isDark: true },
      { name: "Violet", hex: "#A88FD7", isDark: false },
      { name: "Washed Denim", hex: "#8595B8", isDark: false },
      { name: "Watermelon", hex: "#DA665F", isDark: true },
      { name: "White", hex: "#FFFFFF", isDark: false },
      { name: "Wine", hex: "#5E5266", isDark: true },
      { name: "Yam", hex: "#C9814F", isDark: false },
    ],
    providers: [
      {
        id: 39,
        name: "SwiftPOD",
        location: "USA",
        avgProductionDays: "1.8 days",
        baseCostCents: 1348,
        supportedColorNames: [
          "Banana", "Bay", "Berry", "Black", "Blossom", "Blue Jean", "Blue Spruce", "Brick", "Bright Salmon", "Burnt Orange", "Butter", "Chalky Mint", "Chambray", "Chili", "Citrus", "Crimson", "Crunchberry", "Denim", "Espresso", "Flo Blue", "Granite", "Grape", "Graphite", "Grey", "Hemp", "Ice Blue", "Island Reef", "Ivory", "Khaki", "Lagoon Blue", "Light Green", "Melon", "Midnight", "Moss", "Mustard", "Mystic Blue", "Navy", "Orchid", "Pepper", "Periwinkle", "Red", "Royal Caribe", "Seafoam", "Terracotta", "Topaz Blue", "True Navy", "Violet", "Washed Denim", "Watermelon", "White", "Yam",
        ],
      },
      {
        id: 29,
        name: "Monster Digital",
        location: "USA",
        avgProductionDays: "2.1 days",
        baseCostCents: 1392,
        supportedColorNames: [
          "Bay", "Berry", "Black", "Blossom", "Blue Jean", "Blue Spruce", "Brick", "Butter", "Chalky Mint", "Chambray", "Chili", "Crimson", "Crunchberry", "Espresso", "Flo Blue", "Graphite", "Grey", "Island Reef", "Ivory", "Lagoon Blue", "Light Green", "Moss", "Mustard", "Navy", "Neon Pink", "Neon Violet", "Orchid", "Pepper", "Red", "Sapphire", "Violet", "Watermelon", "White", "Yam",
        ],
      },
      {
        id: 99,
        name: "Printify Choice",
        location: "USA (Auto-Routed)",
        avgProductionDays: "1.6 days",
        baseCostCents: 1319,
        supportedColorNames: [
          "Banana", "Bay", "Berry", "Black", "Blossom", "Blue Jean", "Blue Spruce", "Brick", "Bright Salmon", "Burnt Orange", "Butter", "Chalky Mint", "Chambray", "Chili", "China Blue", "Citrus", "Crimson", "Crunchberry", "Denim", "Espresso", "Flo Blue", "Granite", "Grape", "Graphite", "Grey", "Hemp", "Ice Blue", "Island Green", "Island Reef", "Ivory", "Khaki", "Lagoon Blue", "Light Green", "Melon", "Midnight", "Moss", "Mustard", "Mystic Blue", "Navy", "Neon Pink", "Orchid", "Pepper", "Periwinkle", "Red", "Royal Caribe", "Sage", "Sapphire", "Seafoam", "Terracotta", "Topaz Blue", "True Navy", "Violet", "Washed Denim", "Watermelon", "White", "Yam",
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
