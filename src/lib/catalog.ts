import productsData from "@/data/products.json";
import categoriesData from "@/data/categories.json";
import postsData from "@/data/posts.json";
import type { BlogPost, Category, PostSummary, Product } from "./types";

const products = productsData as Product[];
const categories = categoriesData as Category[];
const posts = postsData as BlogPost[];

const productBySku = new Map<string, Product>(
  products.map((p) => [p.sku.toUpperCase(), p])
);

const productBySlug = new Map<string, Product>(
  products.map((p) => [p.slug, p])
);

const postBySlug = new Map<string, BlogPost>(
  posts.map((p) => [p.slug, p])
);

export function getAllProducts(): Product[] {
  return products;
}

export function getCategories(): Category[] {
  return categories;
}

export function getFeaturedProducts(limit = 12): Product[] {
  const flagged = products.filter((p) => p.featured);
  if (flagged.length >= limit) {
    return flagged.slice(0, limit);
  }
  return [...flagged, ...products.filter((p) => !p.featured)].slice(0, limit);
}

export function getProductBySlug(slug: string): Product | undefined {
  return productBySlug.get(slug);
}

export function getProductBySku(sku: string): Product | undefined {
  return productBySku.get(sku.toUpperCase());
}

export function getRelatedProducts(product: Product, limit = 8): Product[] {
  const sameCat = products.filter(
    (p) => p.categorySlug === product.categorySlug && p.sku !== product.sku
  );
  return sameCat.slice(0, limit);
}

function toPostSummary(post: BlogPost): PostSummary {
  return {
    slug: post.slug,
    title: post.title,
    published: post.published,
    topic: post.topic,
    excerpt: post.excerpt,
    thumbnail: post.thumbnail,
    youtubeLinks: post.youtubeLinks,
    githubLinks: post.githubLinks,
    originalUrl: post.originalUrl,
  };
}

export function getAllPostSummaries(): PostSummary[] {
  return posts.map(toPostSummary);
}

export function getPostBySlug(slug: string): BlogPost | undefined {
  return postBySlug.get(slug);
}

export function getMatchingGuidesForProduct(
  product: Product,
  limit = 3
): PostSummary[] {
  const tokens = product.name
    .toLowerCase()
    .split(/[\s,/()-]+/)
    .filter((t) => t.length >= 3);
  const scored = posts
    .map((post) => {
      const hay = `${post.title} ${post.topic}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 1;
      }
      return { post, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ post }) => toPostSummary(post));

  return scored;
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

export function getMatchingProductsForPost(
  post: BlogPost,
  limit = 8
): Product[] {
  const tokens = `${post.title} ${post.topic}`
    .toLowerCase()
    .split(/[^a-z0-9+]+/)
    .filter((t) => t.length >= 3 && !GUIDE_STOPWORDS.has(t));

  if (tokens.length === 0) {
    return getFeaturedProducts(limit);
  }

  const scored = products
    .map((product) => {
      const hay = `${product.name} ${product.category} ${product.specs.join(" ")}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) {
          score += product.name.toLowerCase().includes(tok) ? 3 : 1;
        }
      }
      return { product, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ product }) => product);

  return scored.length > 0 ? scored : getFeaturedProducts(limit);
}
