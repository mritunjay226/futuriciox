import { query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { v } from "convex/values";

function toPostSummary(doc: Doc<"posts">) {
  return {
    slug: doc.slug,
    title: doc.title,
    published: doc.published,
    topic: doc.topic,
    excerpt: doc.excerpt,
    thumbnail: doc.thumbnail,
    youtubeLinks: doc.youtubeLinks,
    githubLinks: doc.githubLinks,
    originalUrl: doc.originalUrl,
    status: doc.status ?? ("published" as const),
    linkedSkus: doc.linkedSkus ?? [],
  };
}

export const listSummaries = query({
  args: {},
  handler: async (ctx) => {
    const docs = await ctx.db
      .query("posts")
      .withIndex("by_order")
      .order("asc")
      .collect();
    return docs
      .filter((doc) => doc.status !== "draft")
      .map(toPostSummary);
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const meta = await ctx.db
      .query("posts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!meta || meta.status === "draft") return null;

    const body = await ctx.db
      .query("postBodies")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();

    return {
      ...toPostSummary(meta),
      contentHtml: body?.contentHtml ?? "",
    };
  },
});

export const getMatchingForTokens = query({
  args: {
    tokens: v.array(v.string()),
    sku: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = Math.max(1, Math.min(12, args.limit ?? 3));
    const normSku = args.sku?.trim().toUpperCase();
    const docs = await ctx.db
      .query("posts")
      .withIndex("by_order")
      .order("asc")
      .collect();

    return docs
      .filter((doc) => doc.status !== "draft")
      .map((post) => {
        const hay = `${post.title} ${post.topic}`.toLowerCase();
        let score = 0;
        if (normSku && post.linkedSkus?.includes(normSku)) {
          score += 20;
        }
        for (const tok of args.tokens) {
          if (hay.includes(tok)) score += 1;
        }
        return { post, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ post }) => toPostSummary(post));
  },
});
