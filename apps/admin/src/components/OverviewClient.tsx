"use client";

import { useState } from "react";
import Link from "next/link";
import { useAction, useMutation, useQuery } from "convex/react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ClipboardList,
  CloudDownload,
  Package,
  RefreshCw,
} from "lucide-react";
import { api } from "@convex/_generated/api";
import { formatINR } from "@futuristiciox/shared/format";
import { useRevalidation } from "./RevalidationContext";

export function OverviewClient() {
  const summary = useQuery(api.admin.getDashboardSummary, {});
  const quickUpdate = useMutation(api.admin.quickUpdateProduct);
  const syncSheet = useAction(api.sync.syncLiveGoogleSheet);
  const { markCatalogChanged, notify, revalidateStorefront, isRevalidating } =
    useRevalidation();

  const [restockingSku, setRestockingSku] = useState<string | null>(null);
  const [syncingSheet, setSyncingSheet] = useState(false);

  async function handleQuickRestock(sku: string, nextStock: number) {
    setRestockingSku(sku);
    try {
      await quickUpdate({ sku, stock: nextStock });
      markCatalogChanged(`Updated ${sku} stock to ${nextStock} units.`);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to update stock.",
        "error"
      );
    } finally {
      setRestockingSku(null);
    }
  }

  async function handleSheetSync() {
    setSyncingSheet(true);
    try {
      const res = await syncSheet({});
      markCatalogChanged(
        `Sheet sync complete: ${res.inserted} inserted, ${res.updated} updated across ${res.totalProducts} SKUs.`
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Google Sheet sync failed.",
        "error"
      );
    } finally {
      setSyncingSheet(false);
    }
  }

  if (summary === undefined) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-zinc-200" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-zinc-200 bg-white"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-xl border border-zinc-200 bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Operations Overview
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Real-time Convex catalog state and storefront cache controls.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleSheetSync}
            disabled={syncingSheet}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-50 disabled:opacity-60"
          >
            <CloudDownload
              className={`h-3.5 w-3.5 ${syncingSheet ? "animate-pulse" : ""}`}
              aria-hidden="true"
            />
            <span>{syncingSheet ? "Syncing Sheet..." : "Sync Google Sheet"}</span>
          </button>

          <button
            type="button"
            onClick={() => revalidateStorefront()}
            disabled={isRevalidating}
            className="inline-flex items-center gap-2 rounded-lg bg-[#c81e4a] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#b1173f] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRevalidating ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Revalidate Storefront</span>
          </button>
        </div>
      </div>

      {/* Compact Metric Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/products"
          className="rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-zinc-300 hover:shadow-xs"
        >
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Catalog SKUs</span>
            <Package className="h-4 w-4 text-zinc-400" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-tech text-2xl font-bold text-zinc-950">
            {summary.totalProducts.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-zinc-600">
            {summary.totalStockUnits.toLocaleString("en-IN")} total units across{" "}
            {summary.categoriesCount} categories
          </p>
        </Link>

        <Link
          href="/products?stock=low-stock"
          className="rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-zinc-300 hover:shadow-xs"
        >
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Stock Alerts</span>
            <AlertTriangle
              className="h-4 w-4 text-amber-600"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 font-mono-tech text-2xl font-bold text-zinc-950">
            {summary.lowStockCount + summary.outOfStockCount}
          </p>
          <p className="mt-1 text-xs text-zinc-600">
            {summary.outOfStockCount} out of stock · {summary.lowStockCount} low
            (&le;5)
          </p>
        </Link>

        <Link
          href="/orders"
          className="rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-zinc-300 hover:shadow-xs"
        >
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Quotes &amp; Inquiries</span>
            <ClipboardList
              className="h-4 w-4 text-[#c81e4a]"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 font-mono-tech text-2xl font-bold text-zinc-950">
            {summary.pendingQuotesCount + summary.newInquiriesCount}
          </p>
          <p className="mt-1 text-xs text-zinc-600">
            {summary.pendingQuotesCount} pending quotes · {summary.newInquiriesCount} new inquiries
          </p>
        </Link>

        <Link
          href="/guides"
          className="rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-zinc-300 hover:shadow-xs"
        >
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Technical Guides &amp; Hero</span>
            <BookOpen className="h-4 w-4 text-zinc-400" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-tech text-2xl font-bold text-zinc-950">
            {summary.postsCount}
          </p>
          <p className="mt-1 text-xs text-zinc-600">
            {summary.featuredCount} featured SKUs · {summary.spotlightsCount} hero spotlights
          </p>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Low / Out of Stock Queue */}
        <section className="rounded-xl border border-zinc-200 bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
            <div>
              <h2 className="text-sm font-bold text-zinc-950">
                Low &amp; Out-of-Stock Attention Queue
              </h2>
              <p className="text-xs text-zinc-500">
                SKUs at 5 units or fewer. Restock inline or manage full catalog.
              </p>
            </div>
            <Link
              href="/products?stock=low-stock"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#c81e4a] hover:underline"
            >
              <span>Open Inventory</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {summary.lowStockItems.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-500">
              All SKUs currently have more than 5 units in stock.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {summary.lowStockItems.map((item) => (
                <div
                  key={item.sku}
                  className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-zinc-800">
                        {item.sku}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono-tech text-[11px] font-semibold ${
                          item.stock === 0
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {item.stock} left
                      </span>
                      <span className="font-mono-tech text-xs text-zinc-500">
                        {formatINR(item.price)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm font-medium text-zinc-900">
                      {item.name}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={restockingSku === item.sku}
                      onClick={() =>
                        handleQuickRestock(item.sku, item.stock + 10)
                      }
                      className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 font-mono-tech text-xs font-semibold text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50 disabled:opacity-50"
                    >
                      +10 units
                    </button>
                    <button
                      type="button"
                      disabled={restockingSku === item.sku}
                      onClick={() =>
                        handleQuickRestock(item.sku, item.stock + 25)
                      }
                      className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 font-mono-tech text-xs font-semibold text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50 disabled:opacity-50"
                    >
                      +25
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Admin Activity */}
        <section className="rounded-xl border border-zinc-200 bg-white lg:col-span-5">
          <div className="border-b border-zinc-200 px-5 py-4">
            <h2 className="text-sm font-bold text-zinc-950">
              Recent Admin Activity
            </h2>
            <p className="text-xs text-zinc-500">
              Audited mutations and storefront cache publishes.
            </p>
          </div>

          {summary.recentLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-500">
              No edits recorded yet in this session.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {summary.recentLogs.map((log) => (
                <div key={log._id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500">
                    <span className="font-semibold text-zinc-700">
                      {log.actorName}
                    </span>
                    <span className="font-mono-tech">
                      {new Date(log.createdAt).toLocaleString("en-IN", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-800">{log.summary}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
