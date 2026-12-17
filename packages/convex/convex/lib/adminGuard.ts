import { ConvexError } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

export async function assertAdmin(
  ctx: QueryCtx | MutationCtx
): Promise<Doc<"users">> {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    throw new ConvexError("Authentication required.");
  }
  const user = await ctx.db.get(userId);
  if (!user || !user.active || (user.role !== "owner" && user.role !== "admin")) {
    throw new ConvexError("Administrator access required.");
  }
  return user;
}

export async function assertOwner(
  ctx: QueryCtx | MutationCtx
): Promise<Doc<"users">> {
  const user = await assertAdmin(ctx);
  if (user.role !== "owner") {
    throw new ConvexError("Owner privileges required.");
  }
  return user;
}

export async function logAdminAction(
  ctx: MutationCtx,
  actor: Doc<"users">,
  action: string,
  target: string,
  summary: string
): Promise<void> {
  await ctx.db.insert("adminAuditLogs", {
    actorId: actor._id,
    actorName: actor.displayName ?? "Admin",
    action,
    target,
    summary,
    createdAt: Date.now(),
  });
}
