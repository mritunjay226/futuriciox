import crypto from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { CATALOG_CACHE_TAG } from "@futuristiciox/shared/constants";

function safeSecretEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) {
    return Response.json(
      { ok: false, error: "REVALIDATE_SECRET is not configured on storefront" },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const headerSecret = request.headers.get("x-revalidate-secret")?.trim() ?? "";
  const provided = bearer || headerSecret;

  if (!provided || !safeSecretEqual(provided, secret)) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let tags: string[] = [CATALOG_CACHE_TAG];
  let paths: string[] = [];

  try {
    const body = (await request.json()) as {
      tags?: unknown;
      paths?: unknown;
    };
    if (Array.isArray(body?.tags) && body.tags.length > 0) {
      tags = body.tags.filter((t): t is string => typeof t === "string" && t.length > 0 && t.length <= 256);
    }
    if (Array.isArray(body?.paths)) {
      paths = body.paths.filter((p): p is string => typeof p === "string" && p.startsWith("/"));
    }
  } catch {
    // Empty JSON body defaults to revalidating the catalog cache tag
  }

  if (tags.length === 0) {
    tags = [CATALOG_CACHE_TAG];
  }

  for (const tag of tags) {
    revalidateTag(tag, { expire: 0 });
  }
  for (const p of paths) {
    revalidatePath(p);
  }

  return Response.json({
    ok: true,
    revalidatedTags: tags,
    revalidatedPaths: paths,
    revalidatedAt: Date.now(),
  });
}
