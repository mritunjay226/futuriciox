import { ConvexError, v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { DEFAULT_MIN_PASSWORD_LENGTH } from "@convex-dev/auth/methods/username-password";
import { components } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  internalMutation,
  mutation,
  query,
  type MutationCtx,
} from "./_generated/server";
import {
  assertAdmin,
  assertOwner,
  logAdminAction,
} from "./lib/adminGuard";
import { isValidEmail, normalizeEmail } from "./emailOtp";

function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function buildSearchText(input: {
  sku: string;
  name: string;
  category: string;
  specs: string[];
}): string {
  return `${input.sku.toUpperCase()} ${input.name} ${input.category} ${input.specs.join(" ")}`.toLowerCase();
}

async function recomputeCategoryCountsHelper(ctx: MutationCtx) {
  const [cats, prods] = await Promise.all([
    ctx.db.query("categories").withIndex("by_order").order("asc").collect(),
    ctx.db.query("products").collect(),
  ]);

  const counts = new Map<string, number>();
  for (const p of prods) {
    counts.set(p.categorySlug, (counts.get(p.categorySlug) ?? 0) + 1);
  }

  let updated = 0;
  for (const c of cats) {
    const nextCount = counts.get(c.slug) ?? 0;
    if (c.count !== nextCount) {
      await ctx.db.patch(c._id, { count: nextCount });
      updated += 1;
    }
  }
  return { totalProducts: prods.length, categoriesUpdated: updated };
}

export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const user = await ctx.db.get(userId);
    if (!user || !user.active) return null;
    const username = await ctx.runQuery(
      components.authUsername.public.getUsername,
      { userId: user._id }
    );
    return {
      id: user._id,
      username,
      email: user.email ?? null,
      displayName: user.displayName ?? username ?? "Admin",
      role: user.role,
      active: user.active,
      lastSignInAt: user.lastSignInAt,
    };
  },
});

export const getDashboardSummary = query({
  args: {},
  handler: async (ctx) => {
    await assertAdmin(ctx);
    const [
      products,
      categories,
      spotlights,
      posts,
      recentLogs,
      pendingQuotes,
      newInquiries,
    ] = await Promise.all([
      ctx.db.query("products").collect(),
      ctx.db.query("categories").withIndex("by_order").order("asc").collect(),
      ctx.db
        .query("heroSpotlights")
        .withIndex("by_order")
        .order("asc")
        .collect(),
      ctx.db.query("posts").withIndex("by_order").order("asc").collect(),
      ctx.db
        .query("adminAuditLogs")
        .withIndex("by_createdAt")
        .order("desc")
        .take(15),
      ctx.db
        .query("quotes")
        .withIndex("by_status_createdAt", (q) => q.eq("status", "pending"))
        .collect(),
      ctx.db
        .query("inquiries")
        .withIndex("by_status_createdAt", (q) => q.eq("status", "new"))
        .collect(),
    ]);

    let totalStockUnits = 0;
    let featuredCount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    for (const p of products) {
      totalStockUnits += p.stock;
      if (p.featured) featuredCount += 1;
      if (p.stock <= 0) outOfStockCount += 1;
      else if (p.stock <= 5) lowStockCount += 1;
    }

    const lowStockItems = products
      .filter((p) => p.stock <= 5)
      .sort((a, b) => a.stock - b.stock || a.sno - b.sno)
      .slice(0, 10)
      .map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.category,
        stock: p.stock,
        price: p.price,
      }));

    return {
      totalProducts: products.length,
      totalStockUnits,
      featuredCount,
      lowStockCount,
      outOfStockCount,
      categoriesCount: categories.length,
      postsCount: posts.length,
      spotlightsCount: spotlights.length,
      pendingQuotesCount: pendingQuotes.length,
      newInquiriesCount: newInquiries.length,
      lowStockItems,
      recentLogs,
    };
  },
});

export const listProductsAdmin = query({
  args: {
    query: v.string(),
    categorySlug: v.string(),
    stockFilter: v.union(
      v.literal("all"),
      v.literal("in-stock"),
      v.literal("low-stock"),
      v.literal("out-of-stock"),
      v.literal("featured")
    ),
    sortBy: v.union(
      v.literal("sno"),
      v.literal("price-asc"),
      v.literal("price-desc"),
      v.literal("stock-asc"),
      v.literal("name-asc")
    ),
    page: v.number(),
    pageSize: v.number(),
  },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);

    const pageSize = Math.max(10, Math.min(100, args.pageSize));
    const page = Math.max(1, args.page);
    const trimmed = args.query.trim();
    const hasSearch = trimmed.length > 0;
    const hasCat = args.categorySlug !== "all";

    let docs: Doc<"products">[];

    if (hasSearch) {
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
                .eq("categorySlug", args.categorySlug)
            : q.search("searchText", trimmed.toLowerCase())
        )
        .take(300);

      const map = new Map<string, Doc<"products">>();
      if (exactSku && (!hasCat || exactSku.categorySlug === args.categorySlug)) {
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
          q.eq("categorySlug", args.categorySlug)
        )
        .collect();
    } else {
      docs = await ctx.db.query("products").withIndex("by_sno").collect();
    }

    const tokens = hasSearch
      ? trimmed.toLowerCase().split(/\s+/).filter(Boolean)
      : [];

    const filtered = docs.filter((p) => {
      if (hasCat && p.categorySlug !== args.categorySlug) return false;
      if (args.stockFilter === "in-stock" && p.stock <= 5) return false;
      if (args.stockFilter === "low-stock" && (p.stock <= 0 || p.stock > 5))
        return false;
      if (args.stockFilter === "out-of-stock" && p.stock > 0) return false;
      if (args.stockFilter === "featured" && !p.featured) return false;
      for (const t of tokens) {
        if (!p.searchText.includes(t)) return false;
      }
      return true;
    });

    if (args.sortBy === "price-asc") {
      filtered.sort((a, b) => a.price - b.price);
    } else if (args.sortBy === "price-desc") {
      filtered.sort((a, b) => b.price - a.price);
    } else if (args.sortBy === "stock-asc") {
      filtered.sort((a, b) => a.stock - b.stock || a.sno - b.sno);
    } else if (args.sortBy === "name-asc") {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      filtered.sort((a, b) => a.sno - b.sno);
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const items = filtered.slice(
      (safePage - 1) * pageSize,
      safePage * pageSize
    );

    return { items, total, page: safePage, totalPages };
  },
});

export const quickUpdateProduct = mutation({
  args: {
    sku: v.string(),
    price: v.optional(v.number()),
    stock: v.optional(v.number()),
    featured: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    const normSku = args.sku.trim().toUpperCase();
    const existing = await ctx.db
      .query("products")
      .withIndex("by_sku", (q) => q.eq("sku", normSku))
      .unique();
    if (!existing) {
      throw new ConvexError(`Product ${normSku} not found.`);
    }

    const patch: Partial<Doc<"products">> = {};
    const changes: string[] = [];

    if (args.price !== undefined) {
      if (!Number.isFinite(args.price) || args.price < 0) {
        throw new ConvexError("Price must be a non-negative number.");
      }
      patch.price = Math.round(args.price);
      changes.push(`price ₹${patch.price}`);
    }
    if (args.stock !== undefined) {
      if (!Number.isFinite(args.stock) || args.stock < 0) {
        throw new ConvexError("Stock must be a non-negative integer.");
      }
      patch.stock = Math.floor(args.stock);
      changes.push(`stock ${patch.stock}`);
    }
    if (args.featured !== undefined) {
      patch.featured = args.featured;
      changes.push(args.featured ? "featured on" : "featured off");
    }

    if (Object.keys(patch).length > 0) {
      await ctx.db.patch(existing._id, patch);

      const spotlight = await ctx.db
        .query("heroSpotlights")
        .withIndex("by_sku", (q) => q.eq("sku", normSku))
        .first();
      if (spotlight) {
        await ctx.db.patch(spotlight._id, {
          price: patch.price ?? spotlight.price,
          stockLabel:
            patch.stock !== undefined
              ? `In Stock (${patch.stock} units)`
              : spotlight.stockLabel,
        });
      }

      await logAdminAction(
        ctx,
        actor,
        "product.quickUpdate",
        normSku,
        `${normSku}: ${changes.join(", ")}`
      );
    }

    return { sku: normSku, updated: Object.keys(patch).length > 0 };
  },
});

export const upsertProduct = mutation({
  args: {
    originalSku: v.optional(v.string()),
    sno: v.optional(v.number()),
    sku: v.string(),
    slug: v.optional(v.string()),
    name: v.string(),
    rawName: v.optional(v.string()),
    categorySlug: v.string(),
    price: v.number(),
    stock: v.number(),
    imageId: v.optional(v.string()),
    imageUrl: v.string(),
    thumbUrl: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    specs: v.array(v.string()),
    featured: v.boolean(),
  },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    const normSku = args.sku.trim().toUpperCase();
    if (!normSku) throw new ConvexError("SKU is required.");
    const name = args.name.trim();
    if (!name) throw new ConvexError("Product name is required.");
    if (!Number.isFinite(args.price) || args.price < 0) {
      throw new ConvexError("Price must be a non-negative number.");
    }
    if (!Number.isFinite(args.stock) || args.stock < 0) {
      throw new ConvexError("Stock must be a non-negative integer.");
    }

    const categoryDoc = await ctx.db
      .query("categories")
      .withIndex("by_slug", (q) => q.eq("slug", args.categorySlug))
      .unique();
    if (!categoryDoc) {
      throw new ConvexError(`Category "${args.categorySlug}" not found.`);
    }

    const lookupSku = args.originalSku?.trim().toUpperCase() || normSku;
    const existing = await ctx.db
      .query("products")
      .withIndex("by_sku", (q) => q.eq("sku", lookupSku))
      .unique();

    if (existing && lookupSku !== normSku) {
      const collision = await ctx.db
        .query("products")
        .withIndex("by_sku", (q) => q.eq("sku", normSku))
        .unique();
      if (collision) {
        throw new ConvexError(`SKU ${normSku} already exists.`);
      }
    }

    const cleanSpecs = args.specs.map((s) => s.trim()).filter(Boolean);
    const slug =
      args.slug?.trim() ||
      existing?.slug ||
      `${slugifyText(name)}-${normSku.toLowerCase()}`;

    let sno = args.sno;
    if (sno === undefined) {
      if (existing) {
        sno = existing.sno;
      } else {
        const last = await ctx.db
          .query("products")
          .withIndex("by_sno")
          .order("desc")
          .first();
        sno = (last?.sno ?? 0) + 1;
      }
    }

    const resolvedStorageUrl = args.storageId
      ? await ctx.storage.getUrl(args.storageId)
      : null;
    const finalImageUrl = resolvedStorageUrl ?? args.imageUrl.trim();
    const finalThumbUrl =
      resolvedStorageUrl ?? (args.thumbUrl?.trim() || finalImageUrl);

    const doc = {
      sno,
      sku: normSku,
      slug,
      name,
      rawName: args.rawName?.trim() || `${name} ${normSku}`,
      category: categoryDoc.name,
      categorySlug: categoryDoc.slug,
      price: Math.round(args.price),
      stock: Math.floor(args.stock),
      imageId: args.imageId?.trim() || existing?.imageId || "",
      imageUrl: finalImageUrl,
      thumbUrl: finalThumbUrl,
      storageId: args.storageId ?? existing?.storageId,
      specs: cleanSpecs,
      featured: args.featured,
      searchText: buildSearchText({
        sku: normSku,
        name,
        category: categoryDoc.name,
        specs: cleanSpecs,
      }),
    };

    if (existing) {
      const oldCategorySlug = existing.categorySlug;
      await ctx.db.patch(existing._id, doc);
      if (oldCategorySlug !== doc.categorySlug) {
        const oldCat = await ctx.db
          .query("categories")
          .withIndex("by_slug", (q) => q.eq("slug", oldCategorySlug))
          .unique();
        if (oldCat) {
          await ctx.db.patch(oldCat._id, {
            count: Math.max(0, oldCat.count - 1),
          });
        }
        await ctx.db.patch(categoryDoc._id, { count: categoryDoc.count + 1 });
      }
      await logAdminAction(
        ctx,
        actor,
        "product.update",
        normSku,
        `Updated ${normSku} (${name})`
      );
      return { sku: normSku, mode: "updated" as const };
    }

    await ctx.db.insert("products", doc);
    await ctx.db.patch(categoryDoc._id, { count: categoryDoc.count + 1 });
    await logAdminAction(
      ctx,
      actor,
      "product.create",
      normSku,
      `Created ${normSku} (${name})`
    );
    return { sku: normSku, mode: "created" as const };
  },
});

export const deleteProduct = mutation({
  args: { sku: v.string() },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    const normSku = args.sku.trim().toUpperCase();
    const existing = await ctx.db
      .query("products")
      .withIndex("by_sku", (q) => q.eq("sku", normSku))
      .unique();
    if (!existing) {
      throw new ConvexError(`Product ${normSku} not found.`);
    }

    await ctx.db.delete(existing._id);
    const cat = await ctx.db
      .query("categories")
      .withIndex("by_slug", (q) => q.eq("slug", existing.categorySlug))
      .unique();
    if (cat) {
      await ctx.db.patch(cat._id, { count: Math.max(0, cat.count - 1) });
    }

    await logAdminAction(
      ctx,
      actor,
      "product.delete",
      normSku,
      `Deleted ${normSku} (${existing.name})`
    );
    return { deleted: true, sku: normSku };
  },
});

export const bulkUpsertProducts = mutation({
  args: {
    products: v.array(
      v.object({
        sno: v.optional(v.number()),
        sku: v.string(),
        slug: v.optional(v.string()),
        name: v.string(),
        rawName: v.optional(v.string()),
        category: v.optional(v.string()),
        categorySlug: v.string(),
        price: v.number(),
        stock: v.number(),
        imageId: v.optional(v.string()),
        imageUrl: v.string(),
        thumbUrl: v.optional(v.string()),
        specs: v.optional(v.array(v.string())),
        featured: v.optional(v.boolean()),
      })
    ),
    recalculateCounts: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    const cats = await ctx.db.query("categories").collect();
    const catBySlug = new Map(cats.map((c) => [c.slug, c]));

    const last = await ctx.db
      .query("products")
      .withIndex("by_sno")
      .order("desc")
      .first();
    let nextSno = (last?.sno ?? 0) + 1;

    let inserted = 0;
    let updated = 0;

    for (const item of args.products) {
      const normSku = item.sku.trim().toUpperCase();
      if (!normSku || !item.name.trim()) continue;
      const catDoc = catBySlug.get(item.categorySlug);
      const categoryName = catDoc?.name ?? item.category ?? item.categorySlug;
      const specs = (item.specs ?? []).map((s) => s.trim()).filter(Boolean);

      const existing = await ctx.db
        .query("products")
        .withIndex("by_sku", (q) => q.eq("sku", normSku))
        .unique();

      const doc = {
        sno: item.sno ?? existing?.sno ?? nextSno++,
        sku: normSku,
        slug:
          item.slug?.trim() ||
          existing?.slug ||
          `${slugifyText(item.name)}-${normSku.toLowerCase()}`,
        name: item.name.trim(),
        rawName: item.rawName?.trim() || `${item.name.trim()} ${normSku}`,
        category: categoryName,
        categorySlug: item.categorySlug,
        price: Math.max(0, Math.round(item.price)),
        stock: Math.max(0, Math.floor(item.stock)),
        imageId: item.imageId?.trim() ?? existing?.imageId ?? "",
        imageUrl: item.imageUrl.trim() || existing?.imageUrl || "",
        thumbUrl:
          item.thumbUrl?.trim() ||
          item.imageUrl.trim() ||
          existing?.thumbUrl ||
          "",
        specs,
        featured: item.featured ?? existing?.featured ?? false,
        searchText: buildSearchText({
          sku: normSku,
          name: item.name.trim(),
          category: categoryName,
          specs,
        }),
      };

      if (existing) {
        await ctx.db.patch(existing._id, doc);
        updated += 1;
      } else {
        await ctx.db.insert("products", doc);
        inserted += 1;
      }
    }

    if (args.recalculateCounts) {
      await recomputeCategoryCountsHelper(ctx);
    }

    await logAdminAction(
      ctx,
      actor,
      "product.bulkImport",
      "catalog",
      `Bulk upsert: ${inserted} inserted, ${updated} updated`
    );

    return { inserted, updated };
  },
});

export const applySheetSyncBatch = internalMutation({
  args: {
    rows: v.array(
      v.object({
        sku: v.string(),
        name: v.string(),
        price: v.number(),
        stock: v.number(),
        imageId: v.string(),
        imageUrl: v.string(),
        thumbUrl: v.string(),
        categorySlug: v.optional(v.string()),
      })
    ),
  },
  handler: async (ctx, args) => {
    const cats = await ctx.db.query("categories").collect();
    const catBySlug = new Map(cats.map((c) => [c.slug, c]));
    const fallbackCat =
      catBySlug.get("electronics-accessories") ?? cats[0] ?? null;

    const last = await ctx.db
      .query("products")
      .withIndex("by_sno")
      .order("desc")
      .first();
    let nextSno = (last?.sno ?? 0) + 1;

    let inserted = 0;
    let updated = 0;

    for (const row of args.rows) {
      const normSku = row.sku.trim().toUpperCase();
      const existing = await ctx.db
        .query("products")
        .withIndex("by_sku", (q) => q.eq("sku", normSku))
        .unique();

      if (existing) {
        const nextName = row.name || existing.name;
        await ctx.db.patch(existing._id, {
          name: nextName,
          price: row.price >= 0 ? Math.round(row.price) : existing.price,
          stock: row.stock >= 0 ? Math.floor(row.stock) : existing.stock,
          imageId: row.imageId || existing.imageId,
          imageUrl: row.imageUrl || existing.imageUrl,
          thumbUrl: row.thumbUrl || existing.thumbUrl,
          searchText: buildSearchText({
            sku: normSku,
            name: nextName,
            category: existing.category,
            specs: existing.specs,
          }),
        });
        updated += 1;
      } else if (fallbackCat) {
        const catDoc =
          (row.categorySlug ? catBySlug.get(row.categorySlug) : null) ??
          fallbackCat;
        await ctx.db.insert("products", {
          sno: nextSno++,
          sku: normSku,
          slug: `${slugifyText(row.name)}-${normSku.toLowerCase()}`,
          name: row.name,
          rawName: `${row.name} ${normSku}`,
          category: catDoc.name,
          categorySlug: catDoc.slug,
          price: Math.max(0, Math.round(row.price)),
          stock: Math.max(0, Math.floor(row.stock)),
          imageId: row.imageId,
          imageUrl: row.imageUrl,
          thumbUrl: row.thumbUrl,
          specs: [],
          featured: false,
          searchText: buildSearchText({
            sku: normSku,
            name: row.name,
            category: catDoc.name,
            specs: [],
          }),
        });
        inserted += 1;
      }
    }

    return { inserted, updated };
  },
});

export const finalizeSheetSync = internalMutation({
  args: {
    actorId: v.id("users"),
    summary: v.string(),
  },
  handler: async (ctx, args) => {
    const actor = await ctx.db.get(args.actorId);
    const counts = await recomputeCategoryCountsHelper(ctx);
    if (actor) {
      await logAdminAction(
        ctx,
        actor,
        "catalog.googleSheetSync",
        "products",
        args.summary
      );
    }
    return counts;
  },
});

export const listCategoriesAdmin = query({
  args: {},
  handler: async (ctx) => {
    await assertAdmin(ctx);
    const [cats, prods] = await Promise.all([
      ctx.db.query("categories").withIndex("by_order").order("asc").collect(),
      ctx.db.query("products").collect(),
    ]);

    const liveCounts = new Map<string, number>();
    for (const p of prods) {
      liveCounts.set(p.categorySlug, (liveCounts.get(p.categorySlug) ?? 0) + 1);
    }

    return cats.map((c) => ({
      ...c,
      liveCount: liveCounts.get(c.slug) ?? 0,
    }));
  },
});

export const upsertCategory = mutation({
  args: {
    id: v.optional(v.id("categories")),
    slug: v.string(),
    name: v.string(),
    short: v.string(),
    description: v.string(),
    order: v.number(),
  },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    const slug = slugifyText(args.slug);
    if (!slug) throw new ConvexError("Category slug is required.");

    if (args.id) {
      const existing = await ctx.db.get(args.id);
      if (!existing) throw new ConvexError("Category not found.");
      await ctx.db.patch(args.id, {
        slug,
        name: args.name.trim(),
        short: args.short.trim(),
        description: args.description.trim(),
        order: Math.floor(args.order),
      });
      await logAdminAction(
        ctx,
        actor,
        "category.update",
        slug,
        `Updated category ${args.name.trim()}`
      );
      return { id: args.id, slug };
    }

    const collision = await ctx.db
      .query("categories")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
    if (collision) {
      throw new ConvexError(`Category "${slug}" already exists.`);
    }

    const id = await ctx.db.insert("categories", {
      slug,
      name: args.name.trim(),
      short: args.short.trim(),
      description: args.description.trim(),
      count: 0,
      order: Math.floor(args.order),
    });
    await logAdminAction(
      ctx,
      actor,
      "category.create",
      slug,
      `Created category ${args.name.trim()}`
    );
    return { id, slug };
  },
});

export const recalculateCategoryCounts = mutation({
  args: {},
  handler: async (ctx) => {
    const actor = await assertAdmin(ctx);
    const result = await recomputeCategoryCountsHelper(ctx);
    await logAdminAction(
      ctx,
      actor,
      "category.recalculate",
      "categories",
      `Recalculated counts (${result.totalProducts} SKUs, ${result.categoriesUpdated} categories updated)`
    );
    return result;
  },
});

export const listSpotlightsAdmin = query({
  args: {},
  handler: async (ctx) => {
    await assertAdmin(ctx);
    return await ctx.db
      .query("heroSpotlights")
      .withIndex("by_order")
      .order("asc")
      .collect();
  },
});

export const saveSpotlight = mutation({
  args: {
    id: v.optional(v.id("heroSpotlights")),
    order: v.number(),
    sku: v.string(),
    slug: v.string(),
    shortTab: v.string(),
    titleLines: v.array(v.string()),
    name: v.string(),
    price: v.number(),
    tag: v.string(),
    stockLabel: v.string(),
    desc: v.string(),
    heroImage: v.string(),
    storageId: v.optional(v.id("_storage")),
    specs: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    const normSku = args.sku.trim().toUpperCase();
    const resolvedHeroUrl = args.storageId
      ? await ctx.storage.getUrl(args.storageId)
      : null;
    const doc = {
      order: Math.floor(args.order),
      sku: normSku,
      slug: args.slug.trim(),
      shortTab: args.shortTab.trim(),
      titleLines: [
        args.titleLines[0]?.trim() ?? "",
        args.titleLines[1]?.trim() ?? "",
        args.titleLines[2]?.trim() ?? "",
      ],
      name: args.name.trim(),
      price: Math.max(0, Math.round(args.price)),
      tag: args.tag.trim(),
      stockLabel: args.stockLabel.trim(),
      desc: args.desc.trim(),
      heroImage: resolvedHeroUrl ?? args.heroImage.trim(),
      storageId: args.storageId,
      specs: args.specs.map((s) => s.trim()).filter(Boolean),
    };

    if (args.id) {
      await ctx.db.patch(args.id, doc);
      await logAdminAction(
        ctx,
        actor,
        "spotlight.update",
        normSku,
        `Updated hero spotlight ${doc.shortTab} (${normSku})`
      );
      return { id: args.id };
    }

    const id = await ctx.db.insert("heroSpotlights", doc);
    await logAdminAction(
      ctx,
      actor,
      "spotlight.create",
      normSku,
      `Created hero spotlight ${doc.shortTab} (${normSku})`
    );
    return { id };
  },
});

export const reorderSpotlights = mutation({
  args: {
    orderedIds: v.array(v.id("heroSpotlights")),
  },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    for (let i = 0; i < args.orderedIds.length; i++) {
      await ctx.db.patch(args.orderedIds[i], { order: i });
    }
    await logAdminAction(
      ctx,
      actor,
      "spotlight.reorder",
      "heroSpotlights",
      `Reordered ${args.orderedIds.length} hero spotlights`
    );
    return { reordered: args.orderedIds.length };
  },
});

export const listPostsAdmin = query({
  args: {},
  handler: async (ctx) => {
    await assertAdmin(ctx);
    return await ctx.db
      .query("posts")
      .withIndex("by_order")
      .order("asc")
      .collect();
  },
});

export const getPostAdmin = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const meta = await ctx.db
      .query("posts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!meta) return null;
    const body = await ctx.db
      .query("postBodies")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    return {
      ...meta,
      contentHtml: body?.contentHtml ?? "",
    };
  },
});

export const upsertPost = mutation({
  args: {
    originalSlug: v.optional(v.string()),
    order: v.optional(v.number()),
    slug: v.string(),
    title: v.string(),
    published: v.string(),
    topic: v.string(),
    excerpt: v.string(),
    contentHtml: v.string(),
    thumbnail: v.string(),
    youtubeLinks: v.array(v.string()),
    githubLinks: v.array(v.string()),
    originalUrl: v.string(),
    status: v.optional(v.union(v.literal("published"), v.literal("draft"))),
    linkedSkus: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    const slug = slugifyText(args.slug);
    if (!slug) throw new ConvexError("Guide slug is required.");

    const lookupSlug = args.originalSlug?.trim() || slug;
    const existingMeta = await ctx.db
      .query("posts")
      .withIndex("by_slug", (q) => q.eq("slug", lookupSlug))
      .first();

    if (existingMeta && lookupSlug !== slug) {
      const collision = await ctx.db
        .query("posts")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .first();
      if (collision) {
        throw new ConvexError(`Guide slug "${slug}" already exists.`);
      }
    }

    let order = args.order;
    if (order === undefined) {
      if (existingMeta) {
        order = existingMeta.order;
      } else {
        const first = await ctx.db
          .query("posts")
          .withIndex("by_order")
          .order("asc")
          .first();
        order = first ? first.order - 1 : 0;
      }
    }

    const metaDoc = {
      order,
      slug,
      title: args.title.trim(),
      published: args.published.trim(),
      topic: args.topic.trim(),
      excerpt: args.excerpt.trim(),
      thumbnail: args.thumbnail.trim(),
      youtubeLinks: args.youtubeLinks.map((u) => u.trim()).filter(Boolean),
      githubLinks: args.githubLinks.map((u) => u.trim()).filter(Boolean),
      originalUrl: args.originalUrl.trim(),
      status: args.status ?? existingMeta?.status ?? ("published" as const),
      linkedSkus: Array.from(
        new Set(
          (args.linkedSkus ?? existingMeta?.linkedSkus ?? [])
            .map((s) => s.trim().toUpperCase())
            .filter(Boolean)
        )
      ),
    };

    if (existingMeta) {
      await ctx.db.patch(existingMeta._id, metaDoc);
    } else {
      await ctx.db.insert("posts", metaDoc);
    }

    const existingBody = await ctx.db
      .query("postBodies")
      .withIndex("by_slug", (q) => q.eq("slug", lookupSlug))
      .first();
    if (existingBody) {
      await ctx.db.patch(existingBody._id, {
        slug,
        contentHtml: args.contentHtml,
      });
    } else {
      await ctx.db.insert("postBodies", {
        slug,
        contentHtml: args.contentHtml,
      });
    }

    await logAdminAction(
      ctx,
      actor,
      existingMeta ? "post.update" : "post.create",
      slug,
      `${existingMeta ? "Updated" : "Created"} guide "${metaDoc.title}"`
    );

    return { slug, mode: existingMeta ? ("updated" as const) : ("created" as const) };
  },
});

export const deletePost = mutation({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    const meta = await ctx.db
      .query("posts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!meta) throw new ConvexError("Guide not found.");
    await ctx.db.delete(meta._id);

    const body = await ctx.db
      .query("postBodies")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (body) await ctx.db.delete(body._id);

    await logAdminAction(
      ctx,
      actor,
      "post.delete",
      args.slug,
      `Deleted guide "${meta.title}"`
    );
    return { deleted: true };
  },
});

export const listAdminUsers = query({
  args: {},
  handler: async (ctx) => {
    await assertOwner(ctx);
    const users = await ctx.db.query("users").collect();
    return await Promise.all(
      users.map(async (u) => {
        const username = await ctx.runQuery(
          components.authUsername.public.getUsername,
          { userId: u._id }
        );
        return {
          id: u._id,
          username,
          email: u.email ?? null,
          displayName: u.displayName ?? username ?? "Admin",
          role: u.role,
          active: u.active,
          lastSignInAt: u.lastSignInAt,
        };
      })
    );
  },
});

export const createAdminUser = mutation({
  args: {
    username: v.string(),
    password: v.string(),
    displayName: v.string(),
    email: v.optional(v.string()),
    role: v.union(v.literal("owner"), v.literal("admin")),
  },
  handler: async (ctx, args) => {
    const actor = await assertOwner(ctx);
    const username = args.username.trim();
    const rawEmail = args.email?.trim() ?? "";
    const email = rawEmail ? normalizeEmail(rawEmail) : undefined;
    if (email !== undefined) {
      if (!isValidEmail(email)) {
        throw new ConvexError("Enter a valid email address.");
      }
      const existingEmail = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", email))
        .first();
      if (existingEmail) {
        throw new ConvexError(`Email "${email}" is already assigned to another admin.`);
      }
    }

    const existingId = await ctx.runQuery(
      components.authUsername.public.getUserIdByUsername,
      { username }
    );
    if (existingId !== null) {
      throw new ConvexError(`Username "${username}" is already taken.`);
    }

    const userId = await ctx.db.insert("users", {
      displayName: args.displayName.trim() || username,
      email,
      role: args.role,
      active: true,
    });

    const setUsernameRes = await ctx.runMutation(
      components.authUsername.public.setUsername,
      { userId, username }
    );
    if (!setUsernameRes.success) {
      throw new ConvexError(
        `Invalid username: ${setUsernameRes.userError.error}`
      );
    }

    const setPasswordRes = await ctx.runMutation(
      components.authPassword.public._internal_dangerous_setPassword,
      {
        userId,
        password: args.password,
        minimumLength: DEFAULT_MIN_PASSWORD_LENGTH,
      }
    );
    if (!setPasswordRes.success) {
      throw new ConvexError(
        `Invalid password: ${setPasswordRes.userError.error}`
      );
    }

    await logAdminAction(
      ctx,
      actor,
      "admin.create",
      username,
      `Provisioned ${args.role} account "${username}"`
    );
    return { id: userId, username };
  },
});

export const updateAdminUser = mutation({
  args: {
    userId: v.id("users"),
    active: v.optional(v.boolean()),
    role: v.optional(v.union(v.literal("owner"), v.literal("admin"))),
    email: v.optional(v.string()),
    displayName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actor = await assertOwner(ctx);
    const target = await ctx.db.get(args.userId);
    if (!target) throw new ConvexError("User not found.");

    if (args.userId === actor._id && args.active === false) {
      throw new ConvexError("You cannot deactivate your own active session.");
    }

    if (
      (args.active === false || args.role === "admin") &&
      target.role === "owner"
    ) {
      const owners = await ctx.db
        .query("users")
        .withIndex("by_role", (q) => q.eq("role", "owner"))
        .collect();
      const activeOwners = owners.filter((o) => o.active);
      if (activeOwners.length <= 1 && activeOwners[0]?._id === target._id) {
        throw new ConvexError("At least one active owner account is required.");
      }
    }

    const patch: {
      active?: boolean;
      role?: "owner" | "admin";
      email?: string | undefined;
      displayName?: string;
    } = {};
    if (args.active !== undefined) patch.active = args.active;
    if (args.role !== undefined) patch.role = args.role;
    if (args.displayName !== undefined && args.displayName.trim()) {
      patch.displayName = args.displayName.trim();
    }

    let emailChanged = false;
    if (args.email !== undefined) {
      const cleaned = args.email.trim();
      if (cleaned === "") {
        const policy = await ctx.db
          .query("adminAuthSettings")
          .withIndex("by_key", (q) => q.eq("key", "default"))
          .unique();
        if (policy?.requireEmailOtp2fa && target._id === actor._id) {
          throw new ConvexError(
            "Disable mandatory Email OTP 2FA before removing your own email."
          );
        }
        emailChanged = target.email !== undefined;
        patch.email = undefined;
      } else {
        const normalized = normalizeEmail(cleaned);
        if (!isValidEmail(normalized)) {
          throw new ConvexError("Enter a valid email address.");
        }
        const conflict = await ctx.db
          .query("users")
          .withIndex("by_email", (q) => q.eq("email", normalized))
          .first();
        if (conflict && conflict._id !== args.userId) {
          throw new ConvexError(
            `Email "${normalized}" is already assigned to another admin.`
          );
        }
        emailChanged = target.email !== normalized;
        patch.email = normalized;
      }
    }

    await ctx.db.patch(args.userId, patch);

    let revokedCount = 0;
    if (args.active === false || emailChanged) {
      const sessions = await ctx.runQuery(components.auth.public.listSessions, {
        userId: args.userId,
      });
      if (sessions.length > 0) {
        await ctx.runMutation(components.auth.public.revokeSessions, {
          sessionIds: sessions.map((s) => s.sessionId),
        });
        revokedCount = sessions.length;
      }
    }

    await logAdminAction(
      ctx,
      actor,
      "admin.update",
      String(args.userId),
      `Updated admin access for ${target.displayName ?? target._id}${
        revokedCount > 0 ? ` (revoked ${revokedCount} active sessions)` : ""
      }`
    );
    return { updated: true, revokedCount };
  },
});

export const resetAdminPassword = mutation({
  args: {
    userId: v.id("users"),
    newPassword: v.string(),
  },
  handler: async (ctx, args) => {
    const actor = await assertOwner(ctx);
    const target = await ctx.db.get(args.userId);
    if (!target) throw new ConvexError("User not found.");

    const setPasswordRes = await ctx.runMutation(
      components.authPassword.public._internal_dangerous_setPassword,
      {
        userId: args.userId,
        password: args.newPassword,
        minimumLength: DEFAULT_MIN_PASSWORD_LENGTH,
      }
    );
    if (!setPasswordRes.success) {
      throw new ConvexError(
        `Invalid password: ${setPasswordRes.userError.error}`
      );
    }

    const sessions = await ctx.runQuery(components.auth.public.listSessions, {
      userId: args.userId,
    });
    if (sessions.length > 0) {
      await ctx.runMutation(components.auth.public.revokeSessions, {
        sessionIds: sessions.map((s) => s.sessionId),
      });
    }

    await logAdminAction(
      ctx,
      actor,
      "admin.resetPassword",
      String(args.userId),
      `Reset password & revoked ${sessions.length} session(s) for ${target.displayName ?? target._id}`
    );
    return { revokedSessions: sessions.length };
  },
});

export const listMySessions = query({
  args: {},
  handler: async (ctx) => {
    const actor = await assertAdmin(ctx);
    const sessions = await ctx.runQuery(components.auth.public.listSessions, {
      userId: actor._id,
    });
    return sessions.sort((a, b) => b.lastRefreshedAt - a.lastRefreshedAt);
  },
});

export const revokeMySession = mutation({
  args: { sessionId: v.string() },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    const mine = await ctx.runQuery(components.auth.public.listSessions, {
      userId: actor._id,
    });
    const owned = mine.find((s) => s.sessionId === args.sessionId);
    if (!owned) {
      throw new ConvexError("Session not found.");
    }
    await ctx.runMutation(components.auth.public.revokeSessions, {
      sessionIds: [args.sessionId],
    });
    await logAdminAction(
      ctx,
      actor,
      "auth.revokeSession",
      args.sessionId,
      "Revoked admin session"
    );
    return { revoked: true };
  },
});

export const updateMyEmail = mutation({
  args: {
    email: v.string(),
    currentPassword: v.string(),
  },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    const normalized = normalizeEmail(args.email);
    if (!isValidEmail(normalized)) {
      throw new ConvexError("Enter a valid email address.");
    }

    const verify = await ctx.runMutation(
      components.authPassword.public.verifyPassword,
      {
        userId: actor._id,
        password: args.currentPassword,
      }
    );
    if (!verify.success) {
      throw new ConvexError(
        verify.userError.error === "RATE_LIMITED"
          ? `Too many verification attempts. Try again in ${Math.ceil(verify.userError.retryAfterMs / 1000)}s.`
          : "Current password is incorrect."
      );
    }

    const conflict = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", normalized))
      .first();
    if (conflict && conflict._id !== actor._id) {
      throw new ConvexError(
        `Email "${normalized}" is already registered to another administrator.`
      );
    }

    await ctx.db.patch(actor._id, { email: normalized });
    await logAdminAction(
      ctx,
      actor,
      "admin.updateEmail",
      normalized,
      `Updated Email OTP address to ${normalized}`
    );
    return { email: normalized };
  },
});

export const getAuthSecuritySettings = query({
  args: {},
  handler: async (ctx) => {
    await assertAdmin(ctx);
    const policy = await ctx.db
      .query("adminAuthSettings")
      .withIndex("by_key", (q) => q.eq("key", "default"))
      .unique();
    return {
      requireEmailOtp2fa: policy?.requireEmailOtp2fa ?? false,
      emailDeliveryConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
      devConsoleOtpEnabled: process.env.AUTH_DEV_OTP_CONSOLE === "true",
      fromAddress:
        process.env.AUTH_EMAIL_FROM?.trim() ||
        "FuturisticIOx Admin <onboarding@resend.dev>",
      updatedAt: policy?.updatedAt ?? null,
    };
  },
});

export const updateAuthSecuritySettings = mutation({
  args: {
    requireEmailOtp2fa: v.boolean(),
  },
  handler: async (ctx, args) => {
    const actor = await assertOwner(ctx);
    if (args.requireEmailOtp2fa) {
      if (!actor.email) {
        throw new ConvexError(
          "Assign an email address to your own owner account before requiring Email OTP 2FA."
        );
      }
      const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
      const hasDevConsole = process.env.AUTH_DEV_OTP_CONSOLE === "true";
      if (!hasResend && !hasDevConsole) {
        throw new ConvexError(
          "Configure RESEND_API_KEY (or AUTH_DEV_OTP_CONSOLE=true in dev) on Convex before enforcing Email OTP 2FA."
        );
      }
    }

    const now = Date.now();
    const existing = await ctx.db
      .query("adminAuthSettings")
      .withIndex("by_key", (q) => q.eq("key", "default"))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, {
        requireEmailOtp2fa: args.requireEmailOtp2fa,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("adminAuthSettings", {
        key: "default",
        requireEmailOtp2fa: args.requireEmailOtp2fa,
        updatedAt: now,
      });
    }

    await logAdminAction(
      ctx,
      actor,
      "auth.policyUpdate",
      "requireEmailOtp2fa",
      args.requireEmailOtp2fa
        ? "Enabled mandatory Email OTP 2FA for password sign-ins"
        : "Disabled mandatory Email OTP 2FA (Dual Mode enabled)"
    );
    return { requireEmailOtp2fa: args.requireEmailOtp2fa };
  },
});

export const getNavBadges = query({
  args: {},
  handler: async (ctx) => {
    await assertAdmin(ctx);
    const [pendingQuotes, newInquiries, products] = await Promise.all([
      ctx.db
        .query("quotes")
        .withIndex("by_status_createdAt", (q) => q.eq("status", "pending"))
        .collect(),
      ctx.db
        .query("inquiries")
        .withIndex("by_status_createdAt", (q) => q.eq("status", "new"))
        .collect(),
      ctx.db.query("products").collect(),
    ]);
    let lowStock = 0;
    for (const p of products) {
      if (p.stock <= 5) lowStock += 1;
    }
    return {
      pendingOrders: pendingQuotes.length + newInquiries.length,
      lowStock,
    };
  },
});

export const commandPaletteSearch = query({
  args: { query: v.string() },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const trimmed = args.query.trim();
    if (!trimmed) {
      return { products: [], orders: [] };
    }

    const upper = trimmed.toUpperCase();
    const lower = trimmed.toLowerCase();

    const [exactSku, productMatches, recentOrders] = await Promise.all([
      ctx.db
        .query("products")
        .withIndex("by_sku", (q) => q.eq("sku", upper))
        .unique(),
      ctx.db
        .query("products")
        .withSearchIndex("search_products", (q) => q.search("searchText", lower))
        .take(5),
      ctx.db
        .query("quotes")
        .withIndex("by_createdAt")
        .order("desc")
        .take(80),
    ]);

    const prodMap = new Map<
      string,
      { sku: string; name: string; price: number; stock: number }
    >();
    for (const p of exactSku ? [exactSku, ...productMatches] : productMatches) {
      if (!prodMap.has(p.sku)) {
        prodMap.set(p.sku, {
          sku: p.sku,
          name: p.name,
          price: p.price,
          stock: p.stock,
        });
      }
      if (prodMap.size >= 5) break;
    }

    const orders = recentOrders
      .filter((o) =>
        `${o.orderRef} ${o.fullName} ${o.phone}`.toLowerCase().includes(lower)
      )
      .slice(0, 5)
      .map((o) => ({
        id: o._id,
        orderRef: o.orderRef,
        fullName: o.fullName,
        status: o.status,
        grandTotal: o.grandTotal ?? o.subtotal,
      }));

    return {
      products: Array.from(prodMap.values()),
      orders,
    };
  },
});

export const recordRevalidationLog = mutation({
  args: {
    ok: v.boolean(),
    detail: v.string(),
  },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    await logAdminAction(
      ctx,
      actor,
      "storefront.revalidate",
      "catalog",
      args.ok
        ? `Storefront cache revalidated (${args.detail})`
        : `Storefront revalidation failed: ${args.detail}`
    );
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await assertAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const resolveStorageUrl = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const url = await ctx.storage.getUrl(args.storageId);
    if (!url) throw new ConvexError("Uploaded file could not be resolved.");
    return { storageId: args.storageId, url };
  },
});

export const bulkActionProducts = mutation({
  args: {
    skus: v.array(v.string()),
    operation: v.union(
      v.object({ type: v.literal("setFeatured"), featured: v.boolean() }),
      v.object({ type: v.literal("moveCategory"), categorySlug: v.string() }),
      v.object({ type: v.literal("adjustPricePercent"), percent: v.number() })
    ),
  },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    const uniqueSkus = Array.from(
      new Set(args.skus.map((s) => s.trim().toUpperCase()).filter(Boolean))
    ).slice(0, 200);
    if (uniqueSkus.length === 0) {
      throw new ConvexError("Select at least one SKU.");
    }

    let targetCategory: Doc<"categories"> | null = null;
    if (args.operation.type === "moveCategory") {
      const targetSlug = args.operation.categorySlug;
      targetCategory = await ctx.db
        .query("categories")
        .withIndex("by_slug", (q) => q.eq("slug", targetSlug))
        .unique();
      if (!targetCategory) {
        throw new ConvexError(`Category "${targetSlug}" not found.`);
      }
    }

    if (
      args.operation.type === "adjustPricePercent" &&
      (!Number.isFinite(args.operation.percent) ||
        args.operation.percent <= -100 ||
        args.operation.percent > 500)
    ) {
      throw new ConvexError("Percentage adjustment must be between -99% and +500%.");
    }

    let updated = 0;
    for (const sku of uniqueSkus) {
      const prod = await ctx.db
        .query("products")
        .withIndex("by_sku", (q) => q.eq("sku", sku))
        .unique();
      if (!prod) continue;

      if (args.operation.type === "setFeatured") {
        await ctx.db.patch(prod._id, { featured: args.operation.featured });
      } else if (args.operation.type === "moveCategory" && targetCategory) {
        await ctx.db.patch(prod._id, {
          category: targetCategory.name,
          categorySlug: targetCategory.slug,
          searchText: buildSearchText({
            sku: prod.sku,
            name: prod.name,
            category: targetCategory.name,
            specs: prod.specs,
          }),
        });
      } else if (args.operation.type === "adjustPricePercent") {
        const multiplier = 1 + args.operation.percent / 100;
        const nextPrice = Math.max(1, Math.round(prod.price * multiplier));
        await ctx.db.patch(prod._id, { price: nextPrice });
      }
      updated += 1;
    }

    if (args.operation.type === "moveCategory") {
      await recomputeCategoryCountsHelper(ctx);
    }

    const opLabel =
      args.operation.type === "setFeatured"
        ? `featured=${args.operation.featured}`
        : args.operation.type === "moveCategory"
          ? `category=${args.operation.categorySlug}`
          : `price ${args.operation.percent >= 0 ? "+" : ""}${args.operation.percent}%`;

    await logAdminAction(
      ctx,
      actor,
      "product.bulkAction",
      `${updated} SKUs`,
      `Bulk updated ${updated} SKUs (${opLabel})`
    );
    return { updated };
  },
});

export const exportCatalogRows = query({
  args: { categorySlug: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const docs =
      args.categorySlug && args.categorySlug !== "all"
        ? await ctx.db
            .query("products")
            .withIndex("by_categorySlug_sno", (q) =>
              q.eq("categorySlug", args.categorySlug!)
            )
            .collect()
        : await ctx.db.query("products").withIndex("by_sno").collect();

    return docs.map((p) => ({
      sno: p.sno,
      sku: p.sku,
      name: p.name,
      categorySlug: p.categorySlug,
      price: p.price,
      stock: p.stock,
      featured: p.featured,
      imageUrl: p.imageUrl,
      specs: p.specs.join(" | "),
    }));
  },
});

const orderStatusValidator = v.union(
  v.literal("pending"),
  v.literal("quoted"),
  v.literal("confirmed"),
  v.literal("packed"),
  v.literal("dispatched"),
  v.literal("completed"),
  v.literal("cancelled")
);

const paymentStatusValidator = v.union(
  v.literal("unpaid"),
  v.literal("partial"),
  v.literal("paid"),
  v.literal("refunded")
);

const paymentMethodValidator = v.union(
  v.literal("upi"),
  v.literal("bank_transfer"),
  v.literal("cash"),
  v.literal("cod"),
  v.literal("other")
);

async function adjustOrderInventory(
  ctx: MutationCtx,
  items: Array<{ sku: string; qty: number }>,
  direction: "deduct" | "restore",
  allowBackorder = false
) {
  for (const item of items) {
    const normSku = item.sku.trim().toUpperCase();
    const product = await ctx.db
      .query("products")
      .withIndex("by_sku", (q) => q.eq("sku", normSku))
      .unique();
    if (!product) continue;

    if (direction === "deduct") {
      if (!allowBackorder && product.stock < item.qty) {
        throw new ConvexError(
          `Insufficient stock for ${normSku} (${product.stock} available, ${item.qty} requested).`
        );
      }
      const nextStock = Math.max(0, product.stock - item.qty);
      await ctx.db.patch(product._id, { stock: nextStock });

      const spotlight = await ctx.db
        .query("heroSpotlights")
        .withIndex("by_sku", (q) => q.eq("sku", normSku))
        .first();
      if (spotlight) {
        await ctx.db.patch(spotlight._id, {
          stockLabel: `In Stock (${nextStock} units)`,
        });
      }
    } else {
      const nextStock = product.stock + item.qty;
      await ctx.db.patch(product._id, { stock: nextStock });

      const spotlight = await ctx.db
        .query("heroSpotlights")
        .withIndex("by_sku", (q) => q.eq("sku", normSku))
        .first();
      if (spotlight) {
        await ctx.db.patch(spotlight._id, {
          stockLabel: `In Stock (${nextStock} units)`,
        });
      }
    }
  }
}

export const searchProductsForOrder = query({
  args: { query: v.string() },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const trimmed = args.query.trim();
    if (!trimmed) {
      const featured = await ctx.db
        .query("products")
        .withIndex("by_featured_sno", (q) => q.eq("featured", true))
        .order("asc")
        .take(10);
      return featured.map((p) => ({
        sku: p.sku,
        name: p.name,
        price: p.price,
        stock: p.stock,
        thumbUrl: p.thumbUrl,
        category: p.category,
      }));
    }

    const upper = trimmed.toUpperCase();
    const exactSku = await ctx.db
      .query("products")
      .withIndex("by_sku", (q) => q.eq("sku", upper))
      .unique();

    const matches = await ctx.db
      .query("products")
      .withSearchIndex("search_products", (q) =>
        q.search("searchText", trimmed.toLowerCase())
      )
      .take(12);

    const seen = new Set<string>();
    const out: Array<{
      sku: string;
      name: string;
      price: number;
      stock: number;
      thumbUrl: string;
      category: string;
    }> = [];

    for (const p of exactSku ? [exactSku, ...matches] : matches) {
      if (seen.has(p.sku)) continue;
      seen.add(p.sku);
      out.push({
        sku: p.sku,
        name: p.name,
        price: p.price,
        stock: p.stock,
        thumbUrl: p.thumbUrl,
        category: p.category,
      });
      if (out.length >= 12) break;
    }
    return out;
  },
});

export const listQuotesAdmin = query({
  args: {
    status: v.optional(
      v.union(v.literal("all"), orderStatusValidator)
    ),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const allDocs = await ctx.db
      .query("quotes")
      .withIndex("by_createdAt")
      .order("desc")
      .take(300);

    let pendingCount = 0;
    let activeFulfillmentCount = 0;
    let paidRevenue = 0;
    let unpaidBalance = 0;

    for (const doc of allDocs) {
      const grandTotal = doc.grandTotal ?? doc.subtotal;
      const amountPaid = doc.amountPaid ?? (doc.paymentStatus === "paid" ? grandTotal : 0);
      if (doc.status === "pending" || doc.status === "quoted") {
        pendingCount += 1;
      }
      if (
        doc.status === "confirmed" ||
        doc.status === "packed" ||
        doc.status === "dispatched"
      ) {
        activeFulfillmentCount += 1;
      }
      if (doc.status !== "cancelled") {
        if (doc.paymentStatus === "paid") {
          paidRevenue += grandTotal;
        } else if (doc.paymentStatus === "partial") {
          paidRevenue += amountPaid;
          unpaidBalance += Math.max(0, grandTotal - amountPaid);
        } else if (doc.paymentStatus !== "refunded") {
          unpaidBalance += grandTotal;
        }
      }
    }

    const status = args.status ?? "all";
    const q = args.search?.trim().toLowerCase() ?? "";

    const items = allDocs.filter((doc) => {
      if (status !== "all" && doc.status !== status) return false;
      if (!q) return true;
      const hay = [
        doc.orderRef,
        doc.fullName,
        doc.phone,
        doc.gstOrOrg ?? "",
        doc.trackingId ?? "",
        ...doc.items.map((i) => `${i.sku} ${i.name}`),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    return {
      items,
      summary: {
        totalOrders: allDocs.length,
        pendingCount,
        activeFulfillmentCount,
        paidRevenue,
        unpaidBalance,
      },
    };
  },
});

export const createOrderAdmin = mutation({
  args: {
    orderRef: v.optional(v.string()),
    fulfillment: v.union(v.literal("delivery"), v.literal("pickup")),
    fullName: v.string(),
    phone: v.string(),
    email: v.optional(v.string()),
    address: v.optional(v.string()),
    city: v.optional(v.string()),
    pincode: v.optional(v.string()),
    gstOrOrg: v.optional(v.string()),
    notes: v.optional(v.string()),
    items: v.array(
      v.object({
        sku: v.string(),
        name: v.optional(v.string()),
        price: v.optional(v.number()),
        qty: v.number(),
      })
    ),
    discountAmount: v.optional(v.number()),
    shippingCharge: v.optional(v.number()),
    amountPaid: v.optional(v.number()),
    paymentStatus: paymentStatusValidator,
    paymentMethod: paymentMethodValidator,
    status: orderStatusValidator,
    courierName: v.optional(v.string()),
    trackingId: v.optional(v.string()),
    adminNotes: v.optional(v.string()),
    deductStock: v.boolean(),
    allowBackorder: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    const fullName = args.fullName.trim();
    const phone = args.phone.trim();
    if (!fullName || phone.length < 7) {
      throw new ConvexError("Customer name and valid phone are required.");
    }
    if (args.items.length === 0) {
      throw new ConvexError("Add at least one SKU to the order.");
    }

    const hydratedItems: Array<{
      sku: string;
      name: string;
      price: number;
      qty: number;
      lineTotal: number;
    }> = [];
    let subtotal = 0;

    for (const rawItem of args.items) {
      const sku = rawItem.sku.trim().toUpperCase();
      const qty = Math.max(1, Math.min(999, Math.floor(rawItem.qty)));
      const product = await ctx.db
        .query("products")
        .withIndex("by_sku", (q) => q.eq("sku", sku))
        .unique();

      const unitPrice = Math.max(
        0,
        Math.round(rawItem.price ?? product?.price ?? 0)
      );
      const name = rawItem.name?.trim() || product?.name || sku;
      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;
      hydratedItems.push({ sku, name, price: unitPrice, qty, lineTotal });
    }

    const discountAmount = Math.max(0, Math.round(args.discountAmount ?? 0));
    const shippingCharge = Math.max(0, Math.round(args.shippingCharge ?? 0));
    const grandTotal = Math.max(0, subtotal - discountAmount + shippingCharge);
    const amountPaid =
      args.paymentStatus === "paid"
        ? grandTotal
        : Math.max(0, Math.round(args.amountPaid ?? 0));

    const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, "");
    const rand = Math.floor(1000 + Math.random() * 9000);
    const orderRef =
      args.orderRef?.trim().toUpperCase() || `FIOX-${stamp}-${rand}`;

    const shouldDeduct =
      args.deductStock && args.status !== "cancelled";
    if (shouldDeduct) {
      await adjustOrderInventory(
        ctx,
        hydratedItems,
        "deduct",
        Boolean(args.allowBackorder)
      );
    }

    const now = Date.now();
    const id = await ctx.db.insert("quotes", {
      orderRef,
      fulfillment: args.fulfillment,
      fullName,
      phone,
      email: args.email?.trim() || undefined,
      address: args.address?.trim() || undefined,
      city: args.city?.trim() || undefined,
      pincode: args.pincode?.trim() || undefined,
      gstOrOrg: args.gstOrOrg?.trim() || undefined,
      notes: args.notes?.trim() || undefined,
      items: hydratedItems,
      subtotal,
      discountAmount,
      shippingCharge,
      grandTotal,
      amountPaid,
      paymentStatus: args.paymentStatus,
      paymentMethod: args.paymentMethod,
      source: "admin",
      courierName: args.courierName?.trim() || undefined,
      trackingId: args.trackingId?.trim() || undefined,
      stockDeducted: shouldDeduct,
      status: args.status,
      adminNotes: args.adminNotes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    });

    await logAdminAction(
      ctx,
      actor,
      "order.create",
      orderRef,
      `Created order ${orderRef} for ${fullName} (₹${grandTotal})`
    );
    return { id, orderRef, grandTotal };
  },
});

export const updateOrderAdmin = mutation({
  args: {
    id: v.id("quotes"),
    status: orderStatusValidator,
    paymentStatus: paymentStatusValidator,
    paymentMethod: paymentMethodValidator,
    amountPaid: v.number(),
    discountAmount: v.number(),
    shippingCharge: v.number(),
    courierName: v.optional(v.string()),
    trackingId: v.optional(v.string()),
    adminNotes: v.optional(v.string()),
    stockAction: v.optional(v.union(v.literal("deduct"), v.literal("restore"))),
    allowBackorder: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    const existing = await ctx.db.get(args.id);
    if (!existing) throw new ConvexError("Order not found.");

    const discountAmount = Math.max(0, Math.round(args.discountAmount));
    const shippingCharge = Math.max(0, Math.round(args.shippingCharge));
    const grandTotal = Math.max(
      0,
      existing.subtotal - discountAmount + shippingCharge
    );
    const amountPaid =
      args.paymentStatus === "paid"
        ? grandTotal
        : Math.max(0, Math.round(args.amountPaid));

    let nextStockDeducted = Boolean(existing.stockDeducted);

    if (args.status === "cancelled" && nextStockDeducted) {
      await adjustOrderInventory(ctx, existing.items, "restore");
      nextStockDeducted = false;
    } else if (args.stockAction === "deduct" && !nextStockDeducted) {
      await adjustOrderInventory(
        ctx,
        existing.items,
        "deduct",
        Boolean(args.allowBackorder)
      );
      nextStockDeducted = true;
    } else if (args.stockAction === "restore" && nextStockDeducted) {
      await adjustOrderInventory(ctx, existing.items, "restore");
      nextStockDeducted = false;
    }

    await ctx.db.patch(args.id, {
      status: args.status,
      paymentStatus: args.paymentStatus,
      paymentMethod: args.paymentMethod,
      amountPaid,
      discountAmount,
      shippingCharge,
      grandTotal,
      courierName: args.courierName?.trim() || undefined,
      trackingId: args.trackingId?.trim() || undefined,
      adminNotes: args.adminNotes?.trim() || undefined,
      stockDeducted: nextStockDeducted,
      updatedAt: Date.now(),
    });

    await logAdminAction(
      ctx,
      actor,
      "order.update",
      existing.orderRef,
      `Updated ${existing.orderRef}: ${args.status}, payment=${args.paymentStatus}`
    );
    return { updated: true, grandTotal, stockDeducted: nextStockDeducted };
  },
});

export const updateQuoteStatus = mutation({
  args: {
    id: v.id("quotes"),
    status: orderStatusValidator,
    adminNotes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    const quote = await ctx.db.get(args.id);
    if (!quote) throw new ConvexError("Quote not found.");

    let stockDeducted = Boolean(quote.stockDeducted);
    if (args.status === "cancelled" && stockDeducted) {
      await adjustOrderInventory(ctx, quote.items, "restore");
      stockDeducted = false;
    }

    await ctx.db.patch(args.id, {
      status: args.status,
      stockDeducted,
      adminNotes:
        args.adminNotes !== undefined
          ? args.adminNotes.trim()
          : quote.adminNotes,
      updatedAt: Date.now(),
    });

    await logAdminAction(
      ctx,
      actor,
      "quote.update",
      quote.orderRef,
      `Order ${quote.orderRef} marked ${args.status}`
    );
    return { updated: true };
  },
});

export const listInquiriesAdmin = query({
  args: {
    status: v.optional(
      v.union(
        v.literal("all"),
        v.literal("new"),
        v.literal("replied"),
        v.literal("resolved")
      )
    ),
  },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const status = args.status ?? "all";
    if (status === "all") {
      return await ctx.db
        .query("inquiries")
        .withIndex("by_createdAt")
        .order("desc")
        .take(150);
    }
    return await ctx.db
      .query("inquiries")
      .withIndex("by_status_createdAt", (q) => q.eq("status", status))
      .order("desc")
      .take(150);
  },
});

export const updateInquiryStatus = mutation({
  args: {
    id: v.id("inquiries"),
    status: v.union(
      v.literal("new"),
      v.literal("replied"),
      v.literal("resolved")
    ),
    adminNotes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    const inquiry = await ctx.db.get(args.id);
    if (!inquiry) throw new ConvexError("Inquiry not found.");

    await ctx.db.patch(args.id, {
      status: args.status,
      adminNotes:
        args.adminNotes !== undefined
          ? args.adminNotes.trim()
          : inquiry.adminNotes,
    });

    await logAdminAction(
      ctx,
      actor,
      "inquiry.update",
      inquiry.phone,
      `Inquiry from ${inquiry.name} marked ${args.status}`
    );
    return { updated: true };
  },
});

export const getStoreSettingsAdmin = query({
  args: {},
  handler: async (ctx) => {
    await assertAdmin(ctx);
    return await ctx.db
      .query("storeSettings")
      .withIndex("by_key", (q) => q.eq("key", "default"))
      .unique();
  },
});

export const saveStoreSettings = mutation({
  args: {
    announcementEnabled: v.boolean(),
    announcementText: v.string(),
    announcementHref: v.optional(v.string()),
    whatsappNumber: v.string(),
    phoneDisplay: v.string(),
    email: v.string(),
    location: v.string(),
    readyProjects: v.array(
      v.object({
        sno: v.number(),
        title: v.string(),
        description: v.string(),
        tags: v.array(v.string()),
      })
    ),
    ecosystemPartners: v.array(
      v.object({
        service: v.string(),
        partner: v.string(),
        location: v.string(),
        phone: v.string(),
        href: v.string(),
        description: v.string(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const actor = await assertAdmin(ctx);
    const existing = await ctx.db
      .query("storeSettings")
      .withIndex("by_key", (q) => q.eq("key", "default"))
      .unique();

    const doc = {
      key: "default" as const,
      announcementEnabled: args.announcementEnabled,
      announcementText: args.announcementText.trim(),
      announcementHref: args.announcementHref?.trim() || undefined,
      whatsappNumber: args.whatsappNumber.replace(/[^\d]/g, ""),
      phoneDisplay: args.phoneDisplay.trim(),
      email: args.email.trim(),
      location: args.location.trim(),
      readyProjects: args.readyProjects.map((p, idx) => ({
        sno: idx + 1,
        title: p.title.trim(),
        description: p.description.trim(),
        tags: p.tags.map((t) => t.trim()).filter(Boolean),
      })),
      ecosystemPartners: args.ecosystemPartners.map((p) => ({
        service: p.service.trim(),
        partner: p.partner.trim(),
        location: p.location.trim(),
        phone: p.phone.trim(),
        href: p.href.trim(),
        description: p.description.trim(),
      })),
      updatedAt: Date.now(),
    };

    if (existing) {
      await ctx.db.patch(existing._id, doc);
    } else {
      await ctx.db.insert("storeSettings", doc);
    }

    await logAdminAction(
      ctx,
      actor,
      "storefront.settings",
      "storeSettings",
      "Updated storefront announcement, contact info & ecosystem partners"
    );
    return { saved: true };
  },
});

export type AdminUserId = Id<"users">;
