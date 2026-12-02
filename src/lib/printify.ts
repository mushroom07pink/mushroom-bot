/**
 * Printify REST API v1 Client for Mushroom Bot SaaS
 * Docs: https://developers.printify.com/
 */

const PRINTIFY_BASE = "https://api.printify.com/v1";

export interface PrintifyShop {
  id: number;
  title: string;
  sales_channel: string;
}

export interface PrintifyUploadResponse {
  id: string;
  file_name: string;
  height: number;
  width: number;
  preview_url: string;
}

export interface PrintifyCatalogVariant {
  id: number;
  title: string;
  options: { color?: string; size?: string };
}

export interface PrintifyCreateProductInput {
  title: string;
  description: string;
  blueprintId: number;
  printProviderId: number;
  imageId: string;
  variants: { id: number; priceCents: number }[];
  scale: number;
  x: number;
  y: number;
  tags?: string[];
}

export class PrintifyClient {
  private token: string;

  constructor(token: string) {
    this.token = token;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${PRINTIFY_BASE}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
        "User-Agent": "MushroomBot-SaaS/1.0",
        ...(init?.headers ?? {}),
      },
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Printify API ${res.status}: ${body.slice(0, 300)}`);
    }
    return (await res.json()) as T;
  }

  async listShops(): Promise<PrintifyShop[]> {
    return this.request<PrintifyShop[]>("/shops.json");
  }

  async getProviderVariants(
    blueprintId: number,
    printProviderId: number
  ): Promise<PrintifyCatalogVariant[]> {
    const res = await this.request<{ variants: PrintifyCatalogVariant[] }>(
      `/catalog/blueprints/${blueprintId}/print_providers/${printProviderId}/variants.json`
    );
    return res.variants || [];
  }

  async uploadImageBase64(fileName: string, base64Contents: string): Promise<PrintifyUploadResponse> {
    return this.request<PrintifyUploadResponse>("/uploads/images.json", {
      method: "POST",
      body: JSON.stringify({
        file_name: fileName,
        contents: base64Contents,
      }),
    });
  }

  async createProduct(shopId: string, input: PrintifyCreateProductInput): Promise<{ id: string }> {
    const variants = input.variants.map((v) => ({
      id: v.id,
      price: v.priceCents,
      is_enabled: true,
    }));
    const variantIds = input.variants.map((v) => v.id);

    return this.request<{ id: string }>(`/shops/${shopId}/products.json`, {
      method: "POST",
      body: JSON.stringify({
        title: input.title,
        description: input.description,
        blueprint_id: input.blueprintId,
        print_provider_id: input.printProviderId,
        tags: input.tags ?? [],
        variants,
        print_areas: [
          {
            variant_ids: variantIds,
            placeholders: [
              {
                position: "front",
                images: [
                  {
                    id: input.imageId,
                    x: input.x,
                    y: input.y,
                    scale: input.scale,
                    angle: 0,
                  },
                ],
              },
            ],
          },
        ],
      }),
    });
  }

  async publishProduct(shopId: string, productId: string): Promise<void> {
    await this.request(`/shops/${shopId}/products/${productId}/publish.json`, {
      method: "POST",
      body: JSON.stringify({
        title: true,
        description: true,
        images: true,
        variants: true,
        tags: true,
        keyFeatures: true,
        shipping_template: true,
      }),
    });
  }
}
