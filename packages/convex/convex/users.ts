import { ConvexError, v } from "convex/values";
import { components } from "./_generated/api";
import { internalMutation, query } from "./_generated/server";
import { DEFAULT_MIN_PASSWORD_LENGTH } from "@convex-dev/auth/methods/username-password";
import { isValidEmail, normalizeEmail } from "./emailOtp";

export const createUser = internalMutation({
  args: {
    method: v.object({
      name: v.union(v.literal("usernamePassword"), v.literal("emailOtp")),
      profile: v.any(),
    }),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    const existing = await ctx.db.query("users").take(1);
    return await ctx.db.insert("users", {
      displayName: existing.length === 0 ? "Owner" : "Admin",
      role: existing.length === 0 ? "owner" : "admin",
      active: existing.length === 0,
    });
  },
});

export const onSignIn = internalMutation({
  args: {
    method: v.object({
      name: v.union(v.literal("usernamePassword"), v.literal("emailOtp")),
      profile: v.any(),
    }),
    userId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user || !user.active) {
      throw new ConvexError("This administrator account is disabled.");
    }

    if (args.method.name === "usernamePassword") {
      const authPolicy = await ctx.db
        .query("adminAuthSettings")
        .withIndex("by_key", (q) => q.eq("key", "default"))
        .unique();
      if (authPolicy?.requireEmailOtp2fa) {
        throw new ConvexError(
          "Two-factor Email OTP verification is enabled for this console."
        );
      }
    }

    const now = Date.now();
    await ctx.db.patch(args.userId, {
      lastSignInAt: now,
    });
    const username = await ctx.runQuery(
      components.authUsername.public.getUsername,
      { userId: args.userId }
    );
    const viaLabel =
      args.method.name === "emailOtp"
        ? args.method.profile?.purpose === "mfa"
          ? "via Password + Email OTP"
          : "via Email OTP"
        : "via Password";

    await ctx.db.insert("adminAuditLogs", {
      actorId: args.userId,
      actorName: user.displayName ?? username ?? "Admin",
      action: "auth.signIn",
      target: username ?? user.email ?? String(args.userId),
      summary: `Signed in to admin console (@${username ?? "staff"}) ${viaLabel}`,
      createdAt: now,
    });
    return null;
  },
});

export const getSetupStatus = query({
  args: {},
  returns: v.object({
    needsSetup: v.boolean(),
  }),
  handler: async (ctx) => {
    const owner = await ctx.db
      .query("users")
      .withIndex("by_role", (q) => q.eq("role", "owner"))
      .first();
    return { needsSetup: owner === null };
  },
});

/**
 * Internal CLI / server-only account provisioning mutation.
 * Invoke via:
 *   npm run admin:create -- --username <user> --password <pass> --email <email> --name "<Name>" --role owner
 */
export const createAccountInternal = internalMutation({
  args: {
    username: v.string(),
    password: v.string(),
    email: v.optional(v.string()),
    displayName: v.optional(v.string()),
    role: v.optional(v.union(v.literal("owner"), v.literal("admin"))),
  },
  returns: v.object({
    userId: v.id("users"),
    username: v.string(),
    email: v.optional(v.string()),
    role: v.union(v.literal("owner"), v.literal("admin")),
  }),
  handler: async (ctx, args) => {
    const username = args.username.trim();
    const role = args.role ?? "owner";
    const displayName = args.displayName?.trim() || username;
    const email = args.email ? normalizeEmail(args.email) : undefined;

    if (email !== undefined) {
      if (!isValidEmail(email)) {
        throw new ConvexError(`Invalid email address: "${args.email}".`);
      }
      const emailOwner = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", email))
        .first();
      if (emailOwner) {
        throw new ConvexError(
          `Email "${email}" is already assigned to another admin.`
        );
      }
    }

    const existingId = await ctx.runQuery(
      components.authUsername.public.getUserIdByUsername,
      { username }
    );
    if (existingId !== null) {
      throw new ConvexError(`Username "${username}" is already registered.`);
    }

    const userId = await ctx.db.insert("users", {
      displayName,
      email,
      role,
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

    return { userId, username, email, role };
  },
});

export const setEmailInternal = internalMutation({
  args: {
    username: v.string(),
    email: v.string(),
  },
  returns: v.object({
    userId: v.id("users"),
    username: v.string(),
    email: v.string(),
  }),
  handler: async (ctx, args) => {
    const username = args.username.trim();
    const email = normalizeEmail(args.email);
    if (!isValidEmail(email)) {
      throw new ConvexError(`Invalid email address: "${args.email}".`);
    }

    const existingId = await ctx.runQuery(
      components.authUsername.public.getUserIdByUsername,
      { username }
    );
    if (existingId === null) {
      throw new ConvexError(`Admin user "@${username}" not found.`);
    }
    const targetUser = await ctx.db.get(existingId as never);
    if (!targetUser) {
      throw new ConvexError(`Admin user "@${username}" not found.`);
    }

    const conflict = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
    if (conflict && conflict._id !== existingId) {
      throw new ConvexError(
        `Email "${email}" is already assigned to another admin.`
      );
    }

    await ctx.db.patch(existingId as never, { email });
    return {
      userId: existingId as never,
      username,
      email,
    };
  },
});
