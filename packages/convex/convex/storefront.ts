import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getStoreSettings = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("storeSettings")
      .withIndex("by_key", (q) => q.eq("key", "default"))
      .unique();
  },
});

export const submitQuote = mutation({
  args: {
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
    shareUrl: v.optional(v.string()),
    items: v.array(
      v.object({
        sku: v.string(),
        qty: v.number(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const fullName = args.fullName.trim();
    const phone = args.phone.trim();
    if (!fullName || phone.length < 7) {
      throw new ConvexError("Customer name and valid phone number are required.");
    }
    if (args.items.length === 0 || args.items.length > 150) {
      throw new ConvexError("Quote must contain between 1 and 150 line items.");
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
      if (!sku) continue;
      const product = await ctx.db
        .query("products")
        .withIndex("by_sku", (q) => q.eq("sku", sku))
        .unique();
      if (!product) continue;

      const lineTotal = product.price * qty;
      subtotal += lineTotal;
      hydratedItems.push({
        sku: product.sku,
        name: product.name,
        price: product.price,
        qty,
        lineTotal,
      });
    }

    if (hydratedItems.length === 0) {
      throw new ConvexError("No valid catalog SKUs found in quote.");
    }

    const orderRef = args.orderRef.trim().toUpperCase().slice(0, 48);
    const now = Date.now();

    await ctx.db.insert("quotes", {
      orderRef,
      fulfillment: args.fulfillment,
      fullName: fullName.slice(0, 120),
      phone: phone.slice(0, 40),
      email: args.email?.trim().slice(0, 120) || undefined,
      address: args.address?.trim().slice(0, 300) || undefined,
      city: args.city?.trim().slice(0, 80) || undefined,
      pincode: args.pincode?.trim().slice(0, 20) || undefined,
      gstOrOrg: args.gstOrOrg?.trim().slice(0, 120) || undefined,
      notes: args.notes?.trim().slice(0, 1000) || undefined,
      items: hydratedItems,
      subtotal,
      discountAmount: 0,
      shippingCharge: 0,
      grandTotal: subtotal,
      amountPaid: 0,
      paymentStatus: "unpaid",
      source: "storefront",
      stockDeducted: false,
      shareUrl: args.shareUrl?.trim().slice(0, 2048) || undefined,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    });

    return { orderRef, subtotal };
  },
});

export const submitInquiry = mutation({
  args: {
    name: v.string(),
    phone: v.string(),
    topic: v.string(),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const name = args.name.trim();
    const phone = args.phone.trim();
    const message = args.message.trim();
    if (!name || phone.length < 7 || !message) {
      throw new ConvexError("Name, phone, and inquiry details are required.");
    }

    const id = await ctx.db.insert("inquiries", {
      name: name.slice(0, 120),
      phone: phone.slice(0, 40),
      topic: args.topic.trim().slice(0, 120) || "General Inquiry",
      message: message.slice(0, 2000),
      status: "new",
      createdAt: Date.now(),
    });

    return { id };
  },
});
