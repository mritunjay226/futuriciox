"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  FolderTree,
  LayoutDashboard,
  Package,
  RefreshCw,
  Search,
  Settings,
  Store,
  X,
} from "lucide-react";
import { api } from "@convex/_generated/api";
import { formatINR } from "@futuristiciox/shared/format";
import { useRevalidation } from "./RevalidationContext";

const ROUTE_SHORTCUTS = [
  { href: "/", label: "Overview", hint: "Dashboard", icon: LayoutDashboard },
  {
    href: "/orders",
    label: "Orders & Quotes",
    hint: "Quotes, billing & dispatch",
    icon: ClipboardList,
  },
  {
    href: "/products",
    label: "Products & Stock",
    hint: "1,314+ SKUs",
    icon: Package,
  },
  {
    href: "/products?stock=low-stock",
    label: "Low Stock Queue",
    hint: "SKUs <= 5 units",
    icon: Package,
  },
  {
    href: "/categories",
    label: "Categories & Hero",
    hint: "Spotlights & departments",
    icon: FolderTree,
  },
  {
    href: "/guides",
    label: "Guides & Posts",
    hint: "Wiring guides & HTML",
    icon: BookOpen,
  },
  {
    href: "/storefront",
    label: "Storefront Content",
    hint: "Banner, projects & partners",
    icon: Store,
  },
  {
    href: "/settings",
    label: "Team & Security",
    hint: "Sessions, password & roles",
    icon: Settings,
  },
] as const;

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { revalidateStorefront } = useRevalidation();
  const [queryText, setQueryText] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(queryText), 140);
    return () => window.clearTimeout(t);
  }, [queryText]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const liveResults = useQuery(
    api.admin.commandPaletteSearch,
    open && debounced.trim().length > 0 ? { query: debounced } : "skip"
  );

  if (!open) return null;

  const qLower = queryText.trim().toLowerCase();
  const filteredRoutes = ROUTE_SHORTCUTS.filter(
    (r) =>
      !qLower ||
      r.label.toLowerCase().includes(qLower) ||
      r.hint.toLowerCase().includes(qLower)
  );

  function go(href: string) {
    onClose();
    setQueryText("");
    router.push(href);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-20"
      role="dialog"
      aria-modal="true"
      aria-label="Quick command palette"
    >
      <div className="fixed inset-0 bg-zinc-950/45" onClick={onClose} />
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl">
        <div className="flex items-center gap-3 border-b border-zinc-200 px-4 py-3">
          <Search className="h-4 w-4 text-zinc-400" aria-hidden="true" />
          <input
            type="search"
            autoFocus
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Jump to page, search SKU (F01297), or find order (FIOX-)..."
            className="flex-1 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close palette"
            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-3">
          {liveResults &&
            (liveResults.products.length > 0 ||
              liveResults.orders.length > 0) && (
              <>
                {liveResults.orders.length > 0 && (
                  <div>
                    <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      Matching Orders
                    </p>
                    <div className="space-y-0.5">
                      {liveResults.orders.map((ord) => (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={() => go("/orders")}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-zinc-100"
                        >
                          <div>
                            <span className="font-mono-tech font-bold text-zinc-950">
                              {ord.orderRef}
                            </span>{" "}
                            <span className="text-zinc-700">{ord.fullName}</span>
                          </div>
                          <span className="font-mono-tech text-zinc-600">
                            {formatINR(ord.grandTotal)} · {ord.status}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {liveResults.products.length > 0 && (
                  <div>
                    <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      Matching Products
                    </p>
                    <div className="space-y-0.5">
                      {liveResults.products.map((p) => (
                        <button
                          key={p.sku}
                          type="button"
                          onClick={() =>
                            go(`/products?q=${encodeURIComponent(p.sku)}`)
                          }
                          className="flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-zinc-100"
                        >
                          <div className="min-w-0 truncate">
                            <span className="font-mono-tech font-bold text-zinc-950">
                              {p.sku}
                            </span>{" "}
                            <span className="text-zinc-700">{p.name}</span>
                          </div>
                          <span className="shrink-0 font-mono-tech text-zinc-600">
                            {formatINR(p.price)} · {p.stock} qty
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

          <div>
            <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Pages &amp; Actions
            </p>
            <div className="space-y-0.5">
              {filteredRoutes.map((route) => {
                const Icon = route.icon;
                return (
                  <button
                    key={route.href}
                    type="button"
                    onClick={() => go(route.href)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-zinc-100"
                  >
                    <span className="flex items-center gap-2.5 font-semibold text-zinc-900">
                      <Icon
                        className="h-3.5 w-3.5 text-zinc-500"
                        aria-hidden="true"
                      />
                      {route.label}
                    </span>
                    <span className="flex items-center gap-1 text-[11px] text-zinc-500">
                      {route.hint}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  void revalidateStorefront();
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-zinc-100"
              >
                <span className="flex items-center gap-2.5 font-semibold text-[#9f1239]">
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Publish / Revalidate Storefront Cache
                </span>
                <span className="text-[11px] text-zinc-500">tag: catalog</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
