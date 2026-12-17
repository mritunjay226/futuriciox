import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  categories: defineTable({
    slug: v.string(),
    name: v.string(),
    short: v.string(),
    description: v.string(),
    count: v.number(),
    order: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_order", ["order"]),

  products: defineTable({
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
    searchText: v.string(),
    storageId: v.optional(v.id("_storage")),
  })
    .index("by_sku", ["sku"])
    .index("by_slug", ["slug"])
    .index("by_sno", ["sno"])
    .index("by_categorySlug_sno", ["categorySlug", "sno"])
    .index("by_featured_sno", ["featured", "sno"])
    .index("by_price", ["price"])
    .searchIndex("search_products", {
      searchField: "searchText",
      filterFields: ["categorySlug", "featured"],
    }),

  heroSpotlights: defineTable({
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
    storageId: v.optional(v.id("_storage")),
  })
    .index("by_order", ["order"])
    .index("by_sku", ["sku"]),

  posts: defineTable({
    order: v.number(),
    slug: v.string(),
    title: v.string(),
    published: v.string(),
    topic: v.string(),
    excerpt: v.string(),
    thumbnail: v.string(),
    youtubeLinks: v.array(v.string()),
    githubLinks: v.array(v.string()),
    originalUrl: v.string(),
    status: v.optional(v.union(v.literal("published"), v.literal("draft"))),
    linkedSkus: v.optional(v.array(v.string())),
  })
    .index("by_slug", ["slug"])
    .index("by_order", ["order"]),

  postBodies: defineTable({
    slug: v.string(),
    contentHtml: v.string(),
  }).index("by_slug", ["slug"]),

  users: defineTable({
    displayName: v.optional(v.string()),
    email: v.optional(v.string()),
    role: v.union(v.literal("owner"), v.literal("admin")),
    active: v.boolean(),
    lastSignInAt: v.optional(v.number()),
  })
    .index("by_role", ["role"])
    .index("by_email", ["email"]),

  adminAuthSettings: defineTable({
    key: v.literal("default"),
    requireEmailOtp2fa: v.boolean(),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),

  adminEmailOtps: defineTable({
    challengeId: v.string(),
    browserSecretHash: v.string(),
    userId: v.id("users"),
    email: v.string(),
    purpose: v.union(v.literal("login"), v.literal("mfa")),
    otpHash: v.string(),
    attempts: v.number(),
    expiresAt: v.number(),
    consumedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_challengeId", ["challengeId"])
    .index("by_email_createdAt", ["email", "createdAt"])
    .index("by_userId_createdAt", ["userId", "createdAt"])
    .index("by_expiresAt", ["expiresAt"]),

  adminAuditLogs: defineTable({
    actorId: v.id("users"),
    actorName: v.string(),
    action: v.string(),
    target: v.string(),
    summary: v.string(),
    createdAt: v.number(),
  }).index("by_createdAt", ["createdAt"]),

  quotes: defineTable({
    orderRef: v.string(),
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
        name: v.string(),
        price: v.number(),
        qty: v.number(),
        lineTotal: v.number(),
      })
    ),
    subtotal: v.number(),
    discountAmount: v.optional(v.number()),
    shippingCharge: v.optional(v.number()),
    grandTotal: v.optional(v.number()),
    amountPaid: v.optional(v.number()),
    paymentStatus: v.optional(
      v.union(
        v.literal("unpaid"),
        v.literal("partial"),
        v.literal("paid"),
        v.literal("refunded")
      )
    ),
    paymentMethod: v.optional(
      v.union(
        v.literal("upi"),
        v.literal("bank_transfer"),
        v.literal("cash"),
        v.literal("cod"),
        v.literal("other")
      )
    ),
    source: v.optional(v.union(v.literal("storefront"), v.literal("admin"))),
    courierName: v.optional(v.string()),
    trackingId: v.optional(v.string()),
    stockDeducted: v.optional(v.boolean()),
    shareUrl: v.optional(v.string()),
    status: v.union(
      v.literal("pending"),
      v.literal("quoted"),
      v.literal("confirmed"),
      v.literal("packed"),
      v.literal("dispatched"),
      v.literal("completed"),
      v.literal("cancelled")
    ),
    adminNotes: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_orderRef", ["orderRef"])
    .index("by_createdAt", ["createdAt"])
    .index("by_status_createdAt", ["status", "createdAt"]),

  inquiries: defineTable({
    name: v.string(),
    phone: v.string(),
    topic: v.string(),
    message: v.string(),
    status: v.union(
      v.literal("new"),
      v.literal("replied"),
      v.literal("resolved")
    ),
    adminNotes: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_createdAt", ["createdAt"])
    .index("by_status_createdAt", ["status", "createdAt"]),

  storeSettings: defineTable({
    key: v.literal("default"),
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
    updatedAt: v.number(),
  }).index("by_key", ["key"]),
});
