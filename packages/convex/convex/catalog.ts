import { query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { v } from "convex/values";

const HERO_FIRST_SKUS = ["F01297", "F01298", "F01161", "F01098"];

const DEPARTMENT_SLUGS = [
  "microcontrollers-sbcs",
  "sensors-modules",
  "motors-robotics",
  "power-batteries",
  "wireless-iot-rfid",
  "industrial-plc",
  "relays-switching",
  "tools-workshop",
];

function toProduct(doc: Doc<"products">) {
  return {
    sno: doc.sno,
    sku: doc.sku,
    slug: doc.slug,
    name: doc.name,
    rawName: doc.rawName,
    category: doc.category,
    categorySlug: doc.categorySlug,
    price: doc.price,
    stock: doc.stock,
    imageId: doc.imageId,
    imageUrl: doc.imageUrl,
    thumbUrl: doc.thumbUrl,
    specs: doc.specs,
    featured: doc.featured,
  };
}

function toCategory(doc: Doc<"categories">) {
  return {
    slug: doc.slug,
    name: doc.name,
    short: doc.short,
    description: doc.description,
    count: doc.count,
  };
}

function sortFeaturedFirst(a: Doc<"products">, b: Doc<"products">): number {
  const ia = HERO_FIRST_SKUS.indexOf(a.sku);
  const ib = HERO_FIRST_SKUS.indexOf(b.sku);
  if (ia !== -1 || ib !== -1) {
    if (ia !== -1 && ib !== -1) return ia - ib;
    return ia !== -1 ? -1 : 1;
  }
  if (a.featured !== b.featured) return a.featured ? -1 : 1;
  return a.sno - b.sno;
}

function matchesPriceBucket(price: number, bucket: string): boolean {
  if (bucket === "under-100") return price < 100;
  if (bucket === "100-500") return price >= 100 && price <= 500;
  if (bucket === "500-2000") return price >= 500 && price <= 2000;
  if (bucket === "2000-plus") return price >= 2000;
  return true;
}

function interleaveByCategory(
  buckets: Doc<"products">[][],
  excludeSkus: Set<string>,
  limit: number
) {
  const picked: Doc<"products">[] = [];
  const seen = new Set(excludeSkus);
  let round = 0;
  while (picked.length < limit) {
    let added = false;
    for (const bucket of buckets) {
      while (round < bucket.length && seen.has(bucket[round].sku)) {
        bucket.splice(round, 1);
      }
      if (round < bucket.length && picked.length < limit) {
        picked.push(bucket[round]);
        seen.add(bucket[round].sku);
        added = true;
      }
    }
    if (!added) break;
    round += 1;
  }
  return picked;
}

export const getCategories = query({
  args: {},
  handler: async (ctx) => {
    const docs = await ctx.db
      .query("categories")
      .withIndex("by_order")
      .order("asc")
      .collect();
    return docs.map(toCategory);
  },
});

export const getHomeData = query({
  args: {},
  handler: async (ctx) => {
    const catDocs = await ctx.db
      .query("categories")
      .withIndex("by_order")
      .order("asc")
      .collect();

    const totalProducts = catDocs.reduce((sum, c) => sum + c.count, 0);

    // 1. Flagship row: HERO_FIRST_SKUS + top featured
    const heroDocs = (
      await Promise.all(
        HERO_FIRST_SKUS.map((sku) =>
          ctx.db
            .query("products")
            .withIndex("by_sku", (q) => q.eq("sku", sku))
            .unique()
        )
      )
    ).filter((d): d is Doc<"products"> => d !== null);

    const featuredDocs = await ctx.db
      .query("products")
      .withIndex("by_featured_sno", (q) => q.eq("featured", true))
      .order("asc")
      .take(20);

    const flagshipMap = new Map<string, Doc<"products">>();
    for (const d of [...heroDocs, ...featuredDocs]) {
      flagshipMap.set(d.sku, d);
    }
    const flagship = Array.from(flagshipMap.values())
      .sort(sortFeaturedFirst)
      .slice(0, 12);
    const seen = new Set(flagship.map((p) => p.sku));

    // 2. Curated category rows + department sample thumbnails
    const deptGroups = await Promise.all(
      DEPARTMENT_SLUGS.map(async (slug) => {
        const docs = await ctx.db
          .query("products")
          .withIndex("by_categorySlug_sno", (q) => q.eq("categorySlug", slug))
          .order("asc")
          .take(18);
        docs.sort(sortFeaturedFirst);
        return { slug, docs };
      })
    );

    const docsBySlug = new Map(deptGroups.map((g) => [g.slug, g.docs]));

    const mcusAndSensors = interleaveByCategory(
      [
        [...(docsBySlug.get("microcontrollers-sbcs") ?? [])],
        [...(docsBySlug.get("sensors-modules") ?? [])],
      ],
      seen,
      12
    );
    for (const p of mcusAndSensors) seen.add(p.sku);

    const industrialAndRobotics = interleaveByCategory(
      [
        [...(docsBySlug.get("industrial-plc") ?? [])],
        [...(docsBySlug.get("motors-robotics") ?? [])],
      ],
      seen,
      12
    );

    const departmentSamples = DEPARTMENT_SLUGS.map((slug) => {
      const docs = docsBySlug.get(slug) ?? [];
      const sample = docs.find((d) => d.featured) ?? docs[0] ?? null;
      return {
        slug,
        sampleProduct: sample ? toProduct(sample) : null,
      };
    });

    const spotlightDocs = await ctx.db
      .query("heroSpotlights")
      .withIndex("by_order")
      .order("asc")
      .collect();

    const spotlights = spotlightDocs.map((s) => {
      const liveProd = flagshipMap.get(s.sku);
      return {
        sku: s.sku,
        slug: liveProd?.slug ?? s.slug,
        shortTab: s.shortTab,
        titleLines: [
          s.titleLines[0] ?? "",
          s.titleLines[1] ?? "",
          s.titleLines[2] ?? "",
        ] as [string, string, string],
        name: s.name,
        price: liveProd?.price ?? s.price,
        tag: s.tag,
        stockLabel: liveProd
          ? `In Stock (${liveProd.stock} units)`
          : s.stockLabel,
        desc: s.desc,
        heroImage: s.heroImage,
        specs: s.specs,
      };
    });

    return {
      totalProducts,
      categories: catDocs.map(toCategory),
      departmentSamples,
      spotlights,
      flagship: flagship.map(toProduct),
      mcusAndSensors: mcusAndSensors.map(toProduct),
      industrialAndRobotics: industrialAndRobotics.map(toProduct),
    };
  },
});

export const searchNavbar = query({
  args: { query: v.string() },
  handler: async (ctx, args) => {
    const trimmed = args.query.trim();
    if (!trimmed) {
      const featured = await ctx.db
        .query("products")
        .withIndex("by_featured_sno", (q) => q.eq("featured", true))
        .order("asc")
        .take(6);
      return featured.map(toProduct);
    }

    const upper = trimmed.toUpperCase();
    const exactSku = await ctx.db
      .query("products")
      .withIndex("by_sku", (q) => q.eq("sku", upper))
      .unique();

    const searchMatches = await ctx.db
      .query("products")
      .withSearchIndex("search_products", (q) =>
        q.search("searchText", trimmed.toLowerCase())
      )
      .take(8);

    const merged: Doc<"products">[] = [];
    const seen = new Set<string>();
    if (exactSku) {
      merged.push(exactSku);
      seen.add(exactSku.sku);
    }
    for (const doc of searchMatches) {
      if (!seen.has(doc.sku)) {
        merged.push(doc);
        seen.add(doc.sku);
      }
      if (merged.length >= 8) break;
    }

    return merged.map(toProduct);
  },
});

export const listShop = query({
  args: {
    query: v.string(),
    category: v.string(),
    priceBucket: v.string(),
    sortBy: v.string(),
    favoritesOnly: v.boolean(),
    favoriteSkus: v.array(v.string()),
    page: v.number(),
    pageSize: v.number(),
  },
  handler: async (ctx, args) => {
    const pageSize = Math.max(1, Math.min(48, args.pageSize));
    const page = Math.max(1, args.page);
    const trimmed = args.query.trim();
    const hasSearch = trimmed.length > 0;
    const hasCat = args.category !== "all";
    const hasPrice = args.priceBucket !== "all";

    let docs: Doc<"products">[];

    if (args.favoritesOnly) {
      const uniqueSkus = Array.from(
        new Set(args.favoriteSkus.map((s) => s.toUpperCase()))
      ).slice(0, 100);
      const found = await Promise.all(
        uniqueSkus.map((sku) =>
          ctx.db
            .query("products")
            .withIndex("by_sku", (q) => q.eq("sku", sku))
            .unique()
        )
      );
      docs = found.filter((d): d is Doc<"products"> => d !== null);
    } else if (hasSearch) {
      const upper = trimmed.toUpperCase();
      const exactSku = await ctx.db
        .query("products")
        .withIndex("by_sku", (q) => q.eq("sku", upper))
        .unique();

      const searched = await ctx.db
        .query("products")
        .withSearchIndex("search_products", (q) =>
          hasCat
            ? q
                .search("searchText", trimmed.toLowerCase())
                .eq("categorySlug", args.category)
            : q.search("searchText", trimmed.toLowerCase())
        )
        .take(250);

      const map = new Map<string, Doc<"products">>();
      if (exactSku && (!hasCat || exactSku.categorySlug === args.category)) {
        map.set(exactSku.sku, exactSku);
      }
      for (const d of searched) {
        map.set(d.sku, d);
      }
      docs = Array.from(map.values());
    } else if (hasCat) {
      docs = await ctx.db
        .query("products")
        .withIndex("by_categorySlug_sno", (q) =>
          q.eq("categorySlug", args.category)
        )
        .collect();
    } else if (!hasPrice && args.sortBy === "sno") {
      // Fast indexed slice when sorting unfiltered by SNo
      const catDocs = await ctx.db.query("categories").collect();
      const total = catDocs.reduce((sum, c) => sum + c.count, 0);
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, totalPages);
      const end = safePage * pageSize;
      const sliceDocs = await ctx.db
        .query("products")
        .withIndex("by_sno")
        .order("asc")
        .take(end);
      return {
        items: sliceDocs.slice((safePage - 1) * pageSize, end).map(toProduct),
        total,
        page: safePage,
        totalPages,
      };
    } else if (
      !hasPrice &&
      (args.sortBy === "price-asc" || args.sortBy === "price-desc")
    ) {
      const catDocs = await ctx.db.query("categories").collect();
      const total = catDocs.reduce((sum, c) => sum + c.count, 0);
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, totalPages);
      const end = safePage * pageSize;
      const sliceDocs = await ctx.db
        .query("products")
        .withIndex("by_price")
        .order(args.sortBy === "price-asc" ? "asc" : "desc")
        .take(end);
      return {
        items: sliceDocs.slice((safePage - 1) * pageSize, end).map(toProduct),
        total,
        page: safePage,
        totalPages,
      };
    } else {
      docs = await ctx.db.query("products").collect();
    }

    // Apply remaining in-memory filters for combined queries
    const tokens = hasSearch
      ? trimmed.toLowerCase().split(/\s+/).filter(Boolean)
      : [];

    const filtered = docs.filter((p) => {
      if (hasCat && p.categorySlug !== args.category) return false;
      if (hasPrice && !matchesPriceBucket(p.price, args.priceBucket))
        return false;
      if (tokens.length > 0) {
        for (const t of tokens) {
          if (!p.searchText.includes(t)) return false;
        }
      }
      return true;
    });

    if (args.sortBy === "default") {
      filtered.sort(sortFeaturedFirst);
    } else if (args.sortBy === "price-asc") {
      filtered.sort((a, b) => a.price - b.price);
    } else if (args.sortBy === "price-desc") {
      filtered.sort((a, b) => b.price - a.price);
    } else if (args.sortBy === "name-asc") {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      filtered.sort((a, b) => a.sno - b.sno);
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const items = filtered
      .slice((safePage - 1) * pageSize, safePage * pageSize)
      .map(toProduct);

    return { items, total, page: safePage, totalPages };
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const doc = await ctx.db
      .query("products")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!doc) return null;

    const sameCat = await ctx.db
      .query("products")
      .withIndex("by_categorySlug_sno", (q) =>
        q.eq("categorySlug", doc.categorySlug)
      )
      .take(13);

    const related = sameCat
      .filter((p) => p.sku !== doc.sku)
      .slice(0, 12)
      .map(toProduct);

    return {
      product: toProduct(doc),
      related,
    };
  },
});

export const getBySkus = query({
  args: { skus: v.array(v.string()) },
  handler: async (ctx, args) => {
    const unique = Array.from(
      new Set(args.skus.map((s) => s.trim().toUpperCase()).filter(Boolean))
    ).slice(0, 120);

    const docs = await Promise.all(
      unique.map((sku) =>
        ctx.db
          .query("products")
          .withIndex("by_sku", (q) => q.eq("sku", sku))
          .unique()
      )
    );

    return docs
      .filter((d): d is Doc<"products"> => d !== null)
      .map(toProduct);
  },
});

export const getAllSlugs = query({
  args: {},
  handler: async (ctx) => {
    const docs = await ctx.db.query("products").collect();
    const seen = new Set<string>();
    const out: { slug: string; sku: string }[] = [];
    for (const d of docs) {
      if (!seen.has(d.slug)) {
        seen.add(d.slug);
        out.push({ slug: d.slug, sku: d.sku });
      }
    }
    return out;
  },
});

export const getFeaturedProducts = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = Math.max(1, Math.min(48, args.limit ?? 12));
    const featured = await ctx.db
      .query("products")
      .withIndex("by_featured_sno", (q) => q.eq("featured", true))
      .order("asc")
      .take(limit);
    return featured.map(toProduct);
  },
});

export const searchByText = query({
  args: { query: v.string(), limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = Math.max(1, Math.min(24, args.limit ?? 8));
    const trimmed = args.query.trim().toLowerCase();
    if (!trimmed) {
      const featured = await ctx.db
        .query("products")
        .withIndex("by_featured_sno", (q) => q.eq("featured", true))
        .order("asc")
        .take(limit);
      return featured.map(toProduct);
    }
    const matches = await ctx.db
      .query("products")
      .withSearchIndex("search_products", (q) =>
        q.search("searchText", trimmed)
      )
      .take(limit);
    return matches.map(toProduct);
  },
});
