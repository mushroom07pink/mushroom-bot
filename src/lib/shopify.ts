/**
 * Shopify Admin GraphQL API (2025-01) Client for Mushroom Bot SaaS
 * Handles:
 * 1. Staged uploads of brand-composited high-conversion mockups -> Shopify Files
 * 2. Product media replacement & variant-to-color image binding
 * 3. Theme templateSuffix, SEO tags, and Color Swatch Metaobjects
 */

import { getLocalSecrets, saveLocalSecrets } from "./store";

const SHOPIFY_API_VERSION = "2025-01";

/**
 * Returns a fresh valid Shopify Admin access token.
 * Automatically rotates expiring offline tokens (Shopify 2026 requirement)
 * using the stored refresh_token whenever within 3 minutes of expiry.
 */
export async function getValidShopifyToken(shopDomain?: string): Promise<string> {
  const secrets = getLocalSecrets();
  const token = secrets.shopifyToken || process.env.SHOPIFY_ADMIN_ACCESS_TOKEN || "";
  if (!token) return "";

  const expiresAt = secrets.shopifyTokenExpiresAt || 0;
  const refreshToken = secrets.shopifyRefreshToken || "";
  const clientId = process.env.SHOPIFY_CLIENT_ID || secrets.shopifyClientId || "";
  const clientSecret = process.env.SHOPIFY_CLIENT_SECRET || secrets.shopifyClientSecret || "";
  const shop = (shopDomain || secrets.shopifyDomain || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");

  const needsRefresh = Boolean(refreshToken && expiresAt > 0 && Date.now() >= expiresAt - 180_000);
  if (!needsRefresh || !clientId || !clientSecret || !shop) {
    return token;
  }

  try {
    const form = new URLSearchParams({
      grant_type: "refresh_token",
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
    });
    const res = await fetch(`https://${shop}/admin/oauth/access_token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    if (!res.ok) {
      console.error("[Shopify OAuth] refresh_token failed:", await res.text());
      return token;
    }
    const json = (await res.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
    };
    if (json.access_token) {
      saveLocalSecrets({
        shopifyToken: json.access_token,
        shopifyRefreshToken: json.refresh_token || refreshToken,
        shopifyTokenExpiresAt: Date.now() + (json.expires_in || 3600) * 1000,
      });
      return json.access_token;
    }
  } catch (err) {
    console.error("[Shopify OAuth] refresh error:", err);
  }
  return token;
}

export class ShopifyClient {
  private domain: string;
  private accessToken: string;

  constructor(domain: string, accessToken: string) {
    this.domain = domain.replace(/^https?:\/\//, "").replace(/\/$/, "");
    this.accessToken = accessToken;
  }

  private async graphql<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
    const res = await fetch(`https://${this.domain}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": this.accessToken,
      },
      body: JSON.stringify({ query, variables }),
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Shopify GraphQL HTTP ${res.status}: ${txt.slice(0, 300)}`);
    }
    const json = (await res.json()) as { data?: T; errors?: { message: string }[] };
    if (json.errors?.length) {
      throw new Error(`Shopify GraphQL Error: ${json.errors.map((e) => e.message).join("; ")}`);
    }
    if (!json.data) {
      throw new Error("Shopify GraphQL returned empty data");
    }
    return json.data;
  }

  async verifyConnection(): Promise<{ name: string; myshopifyDomain: string }> {
    const data = await this.graphql<{
      shop: { name: string; myshopifyDomain: string };
    }>(`query { shop { name myshopifyDomain } }`);
    return data.shop;
  }

  async findProductByTitle(title: string): Promise<{ id: string; handle: string } | null> {
    const data = await this.graphql<{
      products: { edges: { node: { id: string; handle: string; title: string } }[] };
    }>(
      `query FindProduct($q: String!) {
        products(first: 3, query: $q, sortKey: CREATED_AT, reverse: true) {
          edges { node { id handle title } }
        }
      }`,
      { q: `title:"${title.replace(/"/g, "")}"` }
    );
    return data.products.edges[0]?.node ?? null;
  }

  async uploadLocalMockupBuffer(buffer: Buffer, filename: string): Promise<string> {
    const target = await this.createStagedUploadTarget(filename, buffer.length, "image/jpeg");
    const fd = new FormData();
    for (const p of target.parameters) {
      fd.append(p.name, p.value);
    }
    fd.append("file", new Blob([new Uint8Array(buffer)], { type: "image/jpeg" }), filename);
    const uploadRes = await fetch(target.url, { method: "POST", body: fd });
    if (!uploadRes.ok) {
      throw new Error(`Shopify staged upload failed (${uploadRes.status})`);
    }
    return target.resourceUrl;
  }

  async updateProductConfiguration(input: {
    productGid: string;
    title: string;
    descriptionHtml: string;
    tags: string[];
    templateSuffix?: string;
    status?: "ACTIVE" | "DRAFT";
  }): Promise<{ id: string; handle: string }> {
    const data = await this.graphql<{
      productUpdate: {
        product: { id: string; handle: string } | null;
        userErrors: { field: string[]; message: string }[];
      };
    }>(
      `mutation ProductUpdate($input: ProductInput!) {
        productUpdate(input: $input) {
          product { id handle }
          userErrors { field message }
        }
      }`,
      {
        input: {
          id: input.productGid,
          title: input.title,
          descriptionHtml: input.descriptionHtml,
          tags: input.tags,
          templateSuffix: input.templateSuffix || undefined,
          status: input.status ?? "ACTIVE",
        },
      }
    );

    if (data.productUpdate.userErrors.length) {
      throw new Error(data.productUpdate.userErrors.map((e) => e.message).join("; "));
    }
    if (!data.productUpdate.product) {
      throw new Error("Shopify productUpdate returned null product");
    }
    return data.productUpdate.product;
  }

  async createStagedUploadTarget(filename: string, fileSize: number, mimeType = "image/jpeg") {
    const data = await this.graphql<{
      stagedUploadsCreate: {
        stagedTargets: {
          url: string;
          resourceUrl: string;
          parameters: { name: string; value: string }[];
        }[];
        userErrors: { message: string }[];
      };
    }>(
      `mutation StagedUploadsCreate($input: [StagedUploadInput!]!) {
        stagedUploadsCreate(input: $input) {
          stagedTargets {
            url
            resourceUrl
            parameters { name value }
          }
          userErrors { message }
        }
      }`,
      {
        input: [
          {
            filename,
            mimeType,
            httpMethod: "POST",
            resource: "PRODUCT_IMAGE",
            fileSize: String(fileSize),
          },
        ],
      }
    );
    const target = data.stagedUploadsCreate.stagedTargets[0];
    if (!target) throw new Error("Failed to create Shopify staged upload target");
    return target;
  }

  async attachProductMedia(productGid: string, mediaUrls: { originalSource: string; alt: string }[]) {
    return this.graphql(
      `mutation ProductCreateMedia($productId: ID!, $media: [CreateMediaInput!]!) {
        productCreateMedia(productId: $productId, media: $media) {
          media { id status }
          mediaUserErrors { message }
        }
      }`,
      {
        productId: productGid,
        media: mediaUrls.map((m) => ({
          originalSource: m.originalSource,
          alt: m.alt,
          mediaContentType: "IMAGE",
        })),
      }
    );
  }

  async createBlogArticleDraft(input: {
    title: string;
    bodyHtml: string;
    summary?: string;
    handle?: string;
    authorName?: string;
    tags?: string[];
    imageUrl?: string;
    imageAlt?: string;
  }): Promise<{ id: string; handle: string; blogTitle: string }> {
    const blogsData = await this.graphql<{
      blogs: { edges: { node: { id: string; title: string; handle: string } }[] };
    }>(`query { blogs(first: 10) { edges { node { id title handle } } } }`);

    const blog = blogsData.blogs.edges[0]?.node;
    if (!blog) {
      throw new Error("Shopify 店铺里还没有博客栏目（请先在 Online Store → Blog posts 创建一个默认博客）");
    }

    const res = await this.graphql<{
      articleCreate: {
        article: { id: string; handle: string } | null;
        userErrors: { field?: string[]; message: string }[];
      };
    }>(
      `mutation ArticleCreate($article: ArticleCreateInput!) {
        articleCreate(article: $article) {
          article { id handle }
          userErrors { field message }
        }
      }`,
      {
        article: {
          blogId: blog.id,
          title: input.title,
          body: input.bodyHtml,
          summary: input.summary || undefined,
          handle: input.handle || undefined,
          author: { name: input.authorName || "Left Glowing Editorial" },
          isPublished: false,
          tags: input.tags?.length ? input.tags : undefined,
          image: input.imageUrl
            ? { url: input.imageUrl, altText: input.imageAlt || input.title }
            : undefined,
        },
      }
    );

    if (res.articleCreate.userErrors?.length) {
      throw new Error(res.articleCreate.userErrors.map((e) => e.message).join("; "));
    }
    if (!res.articleCreate.article) {
      throw new Error("Shopify articleCreate returned null");
    }
    return {
      id: res.articleCreate.article.id,
      handle: res.articleCreate.article.handle,
      blogTitle: blog.title,
    };
  }
}
