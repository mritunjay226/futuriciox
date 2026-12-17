import { fetchMutation, fetchQuery } from "convex/nextjs";
import type { NextRequest } from "next/server";
import { CATALOG_CACHE_TAG } from "@futuristiciox/shared/constants";
import { api } from "@convex/_generated/api";
import { convexAuthNextjsAccessToken } from "@/lib/convexAuth";

export async function POST(request: NextRequest) {
  const token = await convexAuthNextjsAccessToken();
  if (!token) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const me = await fetchQuery(api.admin.me, {}, { token });
  if (!me) {
    return Response.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }

  const targetUrl = process.env.STOREFRONT_REVALIDATE_URL;
  const secret = process.env.REVALIDATE_SECRET;

  if (!targetUrl || !secret) {
    const missing = !targetUrl
      ? "STOREFRONT_REVALIDATE_URL"
      : "REVALIDATE_SECRET";
    await fetchMutation(
      api.admin.recordRevalidationLog,
      { ok: false, detail: `${missing} not configured` },
      { token }
    );
    return Response.json(
      {
        ok: false,
        error: `${missing} is not configured in apps/admin environment.`,
      },
      { status: 503 }
    );
  }

  let tags: string[] = [CATALOG_CACHE_TAG];
  let paths: string[] = [];

  try {
    const body = (await request.json()) as { tags?: unknown; paths?: unknown };
    if (Array.isArray(body?.tags) && body.tags.length > 0) {
      tags = body.tags.filter((t): t is string => typeof t === "string");
    }
    if (Array.isArray(body?.paths)) {
      paths = body.paths.filter((p): p is string => typeof p === "string");
    }
  } catch {
    // Use default catalog tag
  }

  try {
    const res = await fetch(targetUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${secret}`,
      },
      body: JSON.stringify({ tags, paths }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      revalidatedTags?: string[];
      revalidatedAt?: number;
    };

    if (!res.ok || !data.ok) {
      const msg = data.error || `Storefront responded with HTTP ${res.status}`;
      await fetchMutation(
        api.admin.recordRevalidationLog,
        { ok: false, detail: msg },
        { token }
      );
      return Response.json({ ok: false, error: msg }, { status: 502 });
    }

    await fetchMutation(
      api.admin.recordRevalidationLog,
      { ok: true, detail: `tags: ${(data.revalidatedTags ?? tags).join(", ")}` },
      { token }
    );

    return Response.json({
      ok: true,
      revalidatedTags: data.revalidatedTags ?? tags,
      revalidatedAt: data.revalidatedAt ?? Date.now(),
    });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to reach storefront";
    await fetchMutation(
      api.admin.recordRevalidationLog,
      { ok: false, detail: msg },
      { token }
    );
    return Response.json({ ok: false, error: msg }, { status: 502 });
  }
}
