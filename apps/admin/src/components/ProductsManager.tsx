"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAction, useConvex, useMutation, useQuery } from "convex/react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CloudDownload,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { api } from "@convex/_generated/api";
import type { Product } from "@futuristiciox/shared/types";
import { useRevalidation } from "./RevalidationContext";
import { ProductDrawer } from "./ProductDrawer";
import { BulkImportDrawer } from "./BulkImportDrawer";

type StockFilter =
  | "all"
  | "in-stock"
  | "low-stock"
  | "out-of-stock"
  | "featured";
type SortBy = "sno" | "price-asc" | "price-desc" | "stock-asc" | "name-asc";

function ProductRow({
  product,
  selected,
  onToggleSelect,
  onEdit,
}: {
  product: Product;
  selected: boolean;
  onToggleSelect: (sku: string) => void;
  onEdit: (product: Product) => void;
}) {
  const quickUpdate = useMutation(api.admin.quickUpdateProduct);
  const deleteProduct = useMutation(api.admin.deleteProduct);
  const { markCatalogChanged, notify } = useRevalidation();

  const [priceOverride, setPriceOverride] = useState<string | null>(null);
  const [stockOverride, setStockOverride] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const priceDraft = priceOverride ?? String(product.price);
  const stockDraft = stockOverride ?? String(product.stock);

  const parsedPrice = Number(priceDraft);
  const parsedStock = Number(stockDraft);
  const isDirty =
    (priceOverride !== null &&
      Number.isFinite(parsedPrice) &&
      Math.round(parsedPrice) !== product.price) ||
    (stockOverride !== null &&
      Number.isFinite(parsedStock) &&
      Math.floor(parsedStock) !== product.stock);

  async function saveInline() {
    if (!isDirty) return;
    setSaving(true);
    try {
      await quickUpdate({
        sku: product.sku,
        price: parsedPrice,
        stock: parsedStock,
      });
      setPriceOverride(null);
      setStockOverride(null);
      markCatalogChanged(`Saved ${product.sku} inline.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Update failed.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleFeatured() {
    setSaving(true);
    try {
      await quickUpdate({
        sku: product.sku,
        featured: !product.featured,
      });
      markCatalogChanged(
        `${product.sku} ${!product.featured ? "marked featured" : "unfeatured"}.`
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : "Update failed.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      window.setTimeout(() => setConfirmDelete(false), 3500);
      return;
    }
    setSaving(true);
    try {
      await deleteProduct({ sku: product.sku });
      markCatalogChanged(`Deleted ${product.sku}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Delete failed.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <tr className={`border-b border-zinc-100 hover:bg-zinc-50/70 ${selected ? "bg-rose-50/40" : ""}`}>
      <td className="w-10 px-4 py-3 align-middle">
        <input
          type="checkbox"
          aria-label={`Select ${product.sku}`}
          checked={selected}
          onChange={() => onToggleSelect(product.sku)}
          className="h-4 w-4 rounded border-zinc-300 accent-[#c81e4a]"
        />
      </td>
      <td className="px-3 py-3 align-middle">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-white p-1">
            {product.thumbUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.thumbUrl}
                alt=""
                className="h-full w-full object-contain"
                loading="lazy"
              />
            ) : (
              <div className="h-full w-full rounded bg-zinc-100" />
            )}
          </div>
          <div className="min-w-0 max-w-md">
            <div className="flex items-center gap-2">
              <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono-tech text-[11px] font-semibold text-zinc-800">
                {product.sku}
              </span>
              <span className="truncate text-[11px] text-zinc-500">
                {product.category}
              </span>
            </div>
            <p className="mt-0.5 truncate text-sm font-medium text-zinc-950">
              {product.name}
            </p>
          </div>
        </div>
      </td>

      <td className="px-3 py-3 align-middle">
        <div className="flex items-center gap-1">
          <span className="text-xs text-zinc-500">₹</span>
          <input
            aria-label={`Price for ${product.sku}`}
            type="number"
            min={0}
            step={1}
            value={priceDraft}
            onChange={(e) => setPriceOverride(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") saveInline();
            }}
            className="w-24 rounded-md border border-zinc-300 bg-white px-2 py-1 font-mono-tech text-xs text-zinc-950 focus:border-[#c81e4a] focus:outline-none"
          />
        </div>
      </td>

      <td className="px-3 py-3 align-middle">
        <div className="flex items-center gap-2">
          <input
            aria-label={`Stock for ${product.sku}`}
            type="number"
            min={0}
            step={1}
            value={stockDraft}
            onChange={(e) => setStockOverride(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") saveInline();
            }}
            className={`w-20 rounded-md border px-2 py-1 font-mono-tech text-xs focus:border-[#c81e4a] focus:outline-none ${
              product.stock === 0
                ? "border-red-300 bg-red-50 text-red-900"
                : product.stock <= 5
                  ? "border-amber-300 bg-amber-50 text-amber-900"
                  : "border-zinc-300 bg-white text-zinc-950"
            }`}
          />
          {isDirty && (
            <button
              type="button"
              onClick={saveInline}
              disabled={saving}
              aria-label={`Save price and stock for ${product.sku}`}
              className="inline-flex h-7 items-center gap-1 rounded-md bg-zinc-900 px-2 text-[11px] font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              <Check className="h-3 w-3" aria-hidden="true" />
              Save
            </button>
          )}
        </div>
      </td>

      <td className="px-3 py-3 align-middle">
        <button
          type="button"
          onClick={toggleFeatured}
          disabled={saving}
          aria-pressed={product.featured}
          aria-label={`Toggle featured for ${product.sku}`}
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
            product.featured
              ? "border-[#c81e4a]/30 bg-[#c81e4a]/10 text-[#9f1239]"
              : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100"
          }`}
        >
          <Star
            className={`h-3 w-3 ${product.featured ? "fill-[#c81e4a] text-[#c81e4a]" : ""}`}
            aria-hidden="true"
          />
          <span>{product.featured ? "Featured" : "Standard"}</span>
        </button>
      </td>

      <td className="px-4 py-3 text-right align-middle">
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onEdit(product)}
            aria-label={`Edit ${product.sku}`}
            className="rounded-md border border-zinc-200 bg-white p-1.5 text-zinc-700 hover:bg-zinc-100"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={saving}
            aria-label={`Delete ${product.sku}`}
            className={`rounded-md border px-2 py-1.5 text-[11px] font-semibold transition ${
              confirmDelete
                ? "border-red-600 bg-red-600 text-white"
                : "border-zinc-200 bg-white text-zinc-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
            }`}
          >
            {confirmDelete ? (
              "Confirm"
            ) : (
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </td>
    </tr>
  );
}

const VALID_STOCK_FILTERS = new Set<StockFilter>([
  "all",
  "in-stock",
  "low-stock",
  "out-of-stock",
  "featured",
]);

export function ProductsManager() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const rawStockParam = searchParams.get("stock") as StockFilter | null;
  const initialStock: StockFilter =
    rawStockParam && VALID_STOCK_FILTERS.has(rawStockParam)
      ? rawStockParam
      : "all";

  const [searchInput, setSearchInput] = useState(initialQuery);
  const [debouncedSearch, setDebouncedSearch] = useState(initialQuery);
  const [categorySlug, setCategorySlug] = useState("all");
  const [stockFilter, setStockFilter] = useState<StockFilter>(initialStock);
  const [sortBy, setSortBy] = useState<SortBy>("sno");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [syncingSheet, setSyncingSheet] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);

  const [selectedSkus, setSelectedSkus] = useState<Set<string>>(new Set());
  const [bulkCatSlug, setBulkCatSlug] = useState("");
  const [bulkPricePct, setBulkPricePct] = useState("10");
  const [runningBulk, setRunningBulk] = useState(false);

  const convex = useConvex();
  const bulkAction = useMutation(api.admin.bulkActionProducts);
  const categories = useQuery(api.admin.listCategoriesAdmin, {}) ?? [];
  const listResult = useQuery(api.admin.listProductsAdmin, {
    query: debouncedSearch,
    categorySlug,
    stockFilter,
    sortBy,
    page,
    pageSize,
  });

  const syncSheet = useAction(api.sync.syncLiveGoogleSheet);
  const { markCatalogChanged, notify } = useRevalidation();

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 180);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  async function handleSheetSync() {
    setSyncingSheet(true);
    try {
      const res = await syncSheet({});
      markCatalogChanged(
        `Google Sheet sync: ${res.inserted} inserted, ${res.updated} updated (${res.totalProducts} total SKUs).`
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

  async function handleExportCsv() {
    setExportingCsv(true);
    try {
      const rows = await convex.query(api.admin.exportCatalogRows, {
        categorySlug: categorySlug === "all" ? undefined : categorySlug,
      });
      const escapeCsv = (val: string | number | boolean) => {
        const s = String(val);
        return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const header = "sno,sku,name,categorySlug,price,stock,featured,imageUrl,specs";
      const lines = rows.map((r) =>
        [
          r.sno,
          r.sku,
          r.name,
          r.categorySlug,
          r.price,
          r.stock,
          r.featured,
          r.imageUrl,
          r.specs,
        ]
          .map(escapeCsv)
          .join(",")
      );
      const blob = new Blob([[header, ...lines].join("\r\n")], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fiox_catalog_${categorySlug}_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify(`Exported ${rows.length} SKUs to CSV.`, "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "CSV export failed.", "error");
    } finally {
      setExportingCsv(false);
    }
  }

  function toggleRowSelection(sku: string) {
    setSelectedSkus((prev) => {
      const next = new Set(prev);
      if (next.has(sku)) next.delete(sku);
      else next.add(sku);
      return next;
    });
  }

  function toggleSelectAllPage() {
    const pageItems = listResult?.items ?? [];
    if (pageItems.length === 0) return;
    const allSelected = pageItems.every((p) => selectedSkus.has(p.sku));
    setSelectedSkus((prev) => {
      const next = new Set(prev);
      for (const p of pageItems) {
        if (allSelected) next.delete(p.sku);
        else next.add(p.sku);
      }
      return next;
    });
  }

  async function runBulkOp(
    operation:
      | { type: "setFeatured"; featured: boolean }
      | { type: "moveCategory"; categorySlug: string }
      | { type: "adjustPricePercent"; percent: number }
  ) {
    if (selectedSkus.size === 0) return;
    setRunningBulk(true);
    try {
      const res = await bulkAction({
        skus: Array.from(selectedSkus),
        operation,
      });
      markCatalogChanged(`Updated ${res.updated} selected SKUs.`);
      setSelectedSkus(new Set());
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Bulk operation failed.",
        "error"
      );
    } finally {
      setRunningBulk(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Products &amp; Inventory
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Search, inline-edit pricing and stock, toggle featured SKUs, or
            sync bulk updates.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exportingCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{exportingCsv ? "Exporting..." : "Export CSV"}</span>
          </button>

          <button
            type="button"
            onClick={handleSheetSync}
            disabled={syncingSheet}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
          >
            <CloudDownload
              className={`h-3.5 w-3.5 ${syncingSheet ? "animate-pulse" : ""}`}
              aria-hidden="true"
            />
            <span>{syncingSheet ? "Syncing..." : "Sync Google Sheet"}</span>
          </button>

          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bulk CSV / TSV</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setDrawerOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#c81e4a] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#b1173f]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add SKU</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-xl border border-zinc-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search SKUs or product names"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search SKU (F01297), ESP32, LoRa, STM32..."
              className="block w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#c81e4a] focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <select
              aria-label="Filter by category"
              value={categorySlug}
              onChange={(e) => {
                setCategorySlug(e.target.value);
                setPage(1);
              }}
              className="block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-[#c81e4a] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name} ({cat.liveCount})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortBy);
                setPage(1);
              }}
              className="block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-[#c81e4a] focus:outline-none"
            >
              <option value="sno">Catalog Order (SNo)</option>
              <option value="stock-asc">Lowest Stock First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name-asc">Name: A to Z</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all", label: "All SKUs" },
                { id: "in-stock", label: "Healthy Stock (>5)" },
                { id: "low-stock", label: "Low Stock (1–5)" },
                { id: "out-of-stock", label: "Out of Stock" },
                { id: "featured", label: "Featured" },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setStockFilter(pill.id);
                  setPage(1);
                }}
                aria-pressed={stockFilter === pill.id}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  stockFilter === pill.id
                    ? "bg-zinc-900 text-white"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-600">
            <span className="font-mono-tech">
              {listResult
                ? `${listResult.total.toLocaleString("en-IN")} matches`
                : "Loading..."}
            </span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-md border border-zinc-200 bg-white px-2 py-1 font-mono-tech text-xs"
            >
              <option value={25}>25 / pg</option>
              <option value={50}>50 / pg</option>
              <option value={100}>100 / pg</option>
            </select>
          </div>
        </div>
      </div>

      {/* Bulk Selection Action Bar */}
      {selectedSkus.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-900 bg-zinc-900 px-4 py-3 text-xs text-white">
          <div className="flex items-center gap-3">
            <span className="font-mono-tech font-bold">
              {selectedSkus.size} SKU{selectedSkus.size === 1 ? "" : "s"} selected
            </span>
            <button
              type="button"
              onClick={() => setSelectedSkus(new Set())}
              className="text-zinc-300 underline hover:text-white"
            >
              Clear
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              <select
                aria-label="Bulk target category"
                value={bulkCatSlug || categories[0]?.slug || ""}
                onChange={(e) => setBulkCatSlug(e.target.value)}
                className="rounded-md bg-zinc-800 px-2 py-1 text-xs text-white"
              >
                {categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={runningBulk}
                onClick={() =>
                  runBulkOp({
                    type: "moveCategory",
                    categorySlug: bulkCatSlug || categories[0]?.slug || "",
                  })
                }
                className="rounded-md bg-white px-2.5 py-1 font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50"
              >
                Move
              </button>
            </div>

            <div className="flex items-center gap-1">
              <input
                aria-label="Bulk price percentage change"
                type="number"
                value={bulkPricePct}
                onChange={(e) => setBulkPricePct(e.target.value)}
                className="w-16 rounded-md bg-zinc-800 px-2 py-1 font-mono-tech text-xs text-white"
              />
              <button
                type="button"
                disabled={runningBulk}
                onClick={() =>
                  runBulkOp({
                    type: "adjustPricePercent",
                    percent: Number(bulkPricePct) || 0,
                  })
                }
                className="rounded-md bg-white px-2.5 py-1 font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50"
              >
                Price %
              </button>
            </div>

            <button
              type="button"
              disabled={runningBulk}
              onClick={() => runBulkOp({ type: "setFeatured", featured: true })}
              className="rounded-md bg-[#c81e4a] px-2.5 py-1 font-semibold text-white hover:bg-[#b1173f] disabled:opacity-50"
            >
              Feature
            </button>
            <button
              type="button"
              disabled={runningBulk}
              onClick={() => runBulkOp({ type: "setFeatured", featured: false })}
              className="rounded-md border border-zinc-600 px-2.5 py-1 font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
            >
              Unfeature
            </button>
          </div>
        </div>
      )}

      {/* Inventory Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all SKUs on page"
                    checked={
                      Boolean(listResult?.items.length) &&
                      listResult!.items.every((p) => selectedSkus.has(p.sku))
                    }
                    onChange={toggleSelectAllPage}
                    className="h-4 w-4 rounded border-zinc-300 accent-[#c81e4a]"
                  />
                </th>
                <th className="px-3 py-3">SKU &amp; Product</th>
                <th className="px-3 py-3">Unit Price</th>
                <th className="px-3 py-3">Stock</th>
                <th className="px-3 py-3">Placement</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {listResult === undefined ? (
                Array.from({ length: 8 }).map((_, idx) => (
                  <tr key={idx} className="border-b border-zinc-100">
                    <td colSpan={6} className="px-4 py-4">
                      <div className="h-6 animate-pulse rounded bg-zinc-100" />
                    </td>
                  </tr>
                ))
              ) : listResult.items.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-sm text-zinc-500"
                  >
                    No products match the current filters. Clear search or add a
                    new SKU.
                  </td>
                </tr>
              ) : (
                listResult.items.map((product) => (
                  <ProductRow
                    key={product._id}
                    product={product}
                    selected={selectedSkus.has(product.sku)}
                    onToggleSelect={toggleRowSelection}
                    onEdit={(prod) => {
                      setEditingProduct(prod);
                      setDrawerOpen(true);
                    }}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {listResult && listResult.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-zinc-200 bg-zinc-50 px-4 py-3 text-xs text-zinc-600">
            <span className="font-mono-tech">
              Page {listResult.page} of {listResult.totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={listResult.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </button>
              <button
                type="button"
                disabled={listResult.page >= listResult.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(listResult.totalPages, p + 1))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ProductDrawer
        open={drawerOpen}
        product={editingProduct}
        categories={categories}
        onClose={() => setDrawerOpen(false)}
      />

      <BulkImportDrawer
        open={bulkOpen}
        categories={categories}
        onClose={() => setBulkOpen(false)}
      />
    </div>
  );
}
