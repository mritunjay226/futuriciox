import { cacheLife, cacheTag } from "next/cache";
import { ConvexHttpClient } from "convex/browser";
import { CATALOG_CACHE_TAG } from "@futuristiciox/shared/constants";
import { STORE_INFO } from "@futuristiciox/shared/store-info";
import { api } from "@convex/_generated/api";
import type {
  BlogPost,
  Category,
  PostSummary,
  Product,
  SpotlightProduct,
  StoreSettings,
} from "./types";

function getConvexClient(): ConvexHttpClient {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) {
    throw new Error(
      "NEXT_PUBLIC_CONVEX_URL is not configured. Run `npx convex dev` and `npm run db:seed`."
    );
  }
  return new ConvexHttpClient(url);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  return getConvexClient().query(api.catalog.getCategories, {});
}

export interface HomeCatalogData {
  totalProducts: number;
  categories: Category[];
  departmentSamples: {
    slug: string;
    sampleProduct: Product | null;
  }[];
  spotlights: SpotlightProduct[];
  flagship: Product[];
  mcusAndSensors: Product[];
  industrialAndRobotics: Product[];
}

export async function getHomeData(): Promise<HomeCatalogData> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  return getConvexClient().query(api.catalog.getHomeData, {});
}

export async function getAllProductSlugs(): Promise<
  { slug: string; sku: string }[]
> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  return getConvexClient().query(api.catalog.getAllSlugs, {});
}

export async function getProductDetailBySlug(slug: string): Promise<{
  product: Product;
  related: Product[];
} | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  return getConvexClient().query(api.catalog.getBySlug, { slug });
}

export async function getFeaturedProducts(limit = 12): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  return getConvexClient().query(api.catalog.getFeaturedProducts, { limit });
}

export async function getAllPostSummaries(): Promise<PostSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  return getConvexClient().query(api.posts.listSummaries, {});
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  return getConvexClient().query(api.posts.getBySlug, { slug });
}

export async function getMatchingGuidesForProduct(
  product: Product,
  limit = 3
): Promise<PostSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  const tokens = product.name
    .toLowerCase()
    .split(/[\s,/()-]+/)
    .filter((t) => t.length >= 3);
  if (tokens.length === 0) return [];
  return getConvexClient().query(api.posts.getMatchingForTokens, {
    tokens,
    sku: product.sku,
    limit,
  });
}

const GUIDE_STOPWORDS = new Set([
  "with",
  "from",
  "that",
  "this",
  "using",
  "guide",
  "tutorial",
  "how",
  "and",
  "for",
  "the",
  "your",
  "into",
  "code",
  "fix",
  "error",
  "part",
  "setup",
]);

export async function getMatchingProductsForPost(
  post: BlogPost,
  limit = 8
): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);

  const client = getConvexClient();

  const linkedSkus = post.linkedSkus ?? [];
  const linkedProducts =
    linkedSkus.length > 0
      ? await client.query(api.catalog.getBySkus, { skus: linkedSkus })
      : [];

  if (linkedProducts.length >= limit) {
    return linkedProducts.slice(0, limit);
  }

  const tokens = `${post.title} ${post.topic}`
    .toLowerCase()
    .split(/[^a-z0-9+]+/)
    .filter((t) => t.length >= 3 && !GUIDE_STOPWORDS.has(t));

  const fallbackMatches =
    tokens.length === 0
      ? await client.query(api.catalog.getFeaturedProducts, { limit })
      : await client.query(api.catalog.searchByText, {
          query: tokens.slice(0, 4).join(" "),
          limit,
        });

  const merged = new Map<string, Product>();
  for (const p of [...linkedProducts, ...fallbackMatches]) {
    if (!merged.has(p.sku)) merged.set(p.sku, p);
    if (merged.size >= limit) break;
  }

  if (merged.size > 0) return Array.from(merged.values());
  return client.query(api.catalog.getFeaturedProducts, { limit });
}

export async function getStoreSettings(): Promise<StoreSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);

  const saved = await getConvexClient().query(
    api.storefront.getStoreSettings,
    {}
  );

  return {
    announcementEnabled: saved?.announcementEnabled ?? false,
    announcementText: saved?.announcementText ?? "",
    announcementHref: saved?.announcementHref,
    whatsappNumber: saved?.whatsappNumber || STORE_INFO.whatsappNumber,
    phoneDisplay: saved?.phoneDisplay || STORE_INFO.phoneDisplay,
    email: saved?.email || STORE_INFO.email,
    location: saved?.location || STORE_INFO.location,
    readyProjects: saved?.readyProjects.length
      ? saved.readyProjects
      : STORE_INFO.readyProjects.map((p) => ({
          sno: p.sno,
          title: p.title,
          description: p.description,
          tags: [...p.tags],
        })),
    ecosystemPartners: saved?.ecosystemPartners.length
      ? saved.ecosystemPartners
      : STORE_INFO.ecosystemPartners.map((p) => ({ ...p })),
  };
}
