import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

export const upsertCategories = internalMutation({
  args: {
    categories: v.array(
      v.object({
        slug: v.string(),
        name: v.string(),
        short: v.string(),
        description: v.string(),
        count: v.number(),
        order: v.number(),
      })
    ),
  },
  handler: async (ctx, args) => {
    let inserted = 0;
    let updated = 0;
    for (const cat of args.categories) {
      const existing = await ctx.db
        .query("categories")
        .withIndex("by_slug", (q) => q.eq("slug", cat.slug))
        .unique();
      if (existing) {
        await ctx.db.patch(existing._id, cat);
        updated += 1;
      } else {
        await ctx.db.insert("categories", cat);
        inserted += 1;
      }
    }
    return { inserted, updated };
  },
});

export const upsertProductsBatch = internalMutation({
  args: {
    products: v.array(
      v.object({
        sno: v.number(),
        sku: v.string(),
        slug: v.string(),
        name: v.string(),
        rawName: v.string(),
        category: v.string(),
        categorySlug: v.string(),
        price: v.number(),
        stock: v.number(),
        imageId: v.string(),
        imageUrl: v.string(),
        thumbUrl: v.string(),
        specs: v.array(v.string()),
        featured: v.boolean(),
      })
    ),
  },
  handler: async (ctx, args) => {
    let inserted = 0;
    let updated = 0;
    for (const prod of args.products) {
      const normSku = prod.sku.toUpperCase();
      const searchText =
        `${normSku} ${prod.name} ${prod.category} ${prod.specs.join(" ")}`.toLowerCase();
      const doc = {
        ...prod,
        sku: normSku,
        searchText,
      };

      const existing = await ctx.db
        .query("products")
        .withIndex("by_sku", (q) => q.eq("sku", normSku))
        .unique();

      if (existing) {
        await ctx.db.patch(existing._id, doc);
        updated += 1;
      } else {
        await ctx.db.insert("products", doc);
        inserted += 1;
      }
    }
    return { inserted, updated };
  },
});

export const upsertHeroSpotlights = internalMutation({
  args: {
    spotlights: v.array(
      v.object({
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
        specs: v.array(v.string()),
      })
    ),
  },
  handler: async (ctx, args) => {
    let inserted = 0;
    let updated = 0;
    for (const item of args.spotlights) {
      const normSku = item.sku.toUpperCase();
      const doc = { ...item, sku: normSku };
      const existing = await ctx.db
        .query("heroSpotlights")
        .withIndex("by_sku", (q) => q.eq("sku", normSku))
        .first();
      if (existing) {
        await ctx.db.patch(existing._id, doc);
        updated += 1;
      } else {
        await ctx.db.insert("heroSpotlights", doc);
        inserted += 1;
      }
    }
    return { inserted, updated };
  },
});

export const upsertPostsBatch = internalMutation({
  args: {
    posts: v.array(
      v.object({
        order: v.number(),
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
      })
    ),
  },
  handler: async (ctx, args) => {
    let inserted = 0;
    let updated = 0;
    for (const post of args.posts) {
      const { contentHtml, ...meta } = post;

      const existingMeta = await ctx.db
        .query("posts")
        .withIndex("by_slug", (q) => q.eq("slug", post.slug))
        .first();

      if (existingMeta) {
        await ctx.db.patch(existingMeta._id, meta);
        updated += 1;
      } else {
        await ctx.db.insert("posts", meta);
        inserted += 1;
      }

      const existingBody = await ctx.db
        .query("postBodies")
        .withIndex("by_slug", (q) => q.eq("slug", post.slug))
        .first();

      if (existingBody) {
        await ctx.db.patch(existingBody._id, {
          slug: post.slug,
          contentHtml,
        });
      } else {
        await ctx.db.insert("postBodies", {
          slug: post.slug,
          contentHtml,
        });
      }
    }
    return { inserted, updated };
  },
});
