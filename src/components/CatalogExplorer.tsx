"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  LayoutGrid,
  List,
  Minus,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import productsData from "@/data/products.json";
import categoriesData from "@/data/categories.json";
import type { Category, Product } from "@/lib/types";
import { decodeCartShareParam, formatINR } from "@/lib/format";
import { getProductDisplayMeta } from "@/lib/product-meta";
import { useCart } from "./CartContext";
import { ProductCard } from "./ProductCard";
import { ProductImage } from "./ProductImage";
import { CategoryCarousel } from "./CategoryCarousel";

const allProducts = productsData as Product[];
const categories = categoriesData as Category[];

const HERO_FIRST_SKUS = ["F01297", "F01298", "F01161", "F01098"];

function sortFeaturedFirst(a: Product, b: Product): number {
  const ia = HERO_FIRST_SKUS.indexOf(a.sku);
  const ib = HERO_FIRST_SKUS.indexOf(b.sku);
  if (ia !== -1 || ib !== -1) {
    if (ia !== -1 && ib !== -1) return ia - ib;
    return ia !== -1 ? -1 : 1;
  }
  if (a.featured !== b.featured) return a.featured ? -1 : 1;
  return a.sno - b.sno;
}

function buildCuratedCategoryRow(
  slugs: string[],
  excludeSkus: Set<string>,
  limit = 12
): Product[] {
  const buckets = slugs.map((slug) =>
    allProducts
      .filter((p) => p.categorySlug === slug && !excludeSkus.has(p.sku))
      .sort(sortFeaturedFirst)
  );
  const picked: Product[] = [];
  let round = 0;
  while (picked.length < limit) {
    let added = false;
    for (const bucket of buckets) {
      if (round < bucket.length && picked.length < limit) {
        picked.push(bucket[round]);
        added = true;
      }
    }
    if (!added) break;
    round += 1;
  }
  return picked;
}

const PRICE_BUCKETS = [
  { id: "all", label: "All Prices" },
  { id: "under-100", label: "Under ₹100" },
  { id: "100-500", label: "₹100 – ₹500" },
  { id: "500-2000", label: "₹500 – ₹2,000" },
  { id: "2000-plus", label: "₹2,000+" },
] as const;

type PriceBucket = (typeof PRICE_BUCKETS)[number]["id"];
type SortOption = "default" | "price-asc" | "price-desc" | "name-asc" | "sno";
type ViewMode = "grid" | "table";

const PAGE_SIZE = 24;

interface CatalogExplorerProps {
  /** When true (Homepage), shows 3 curated hardware rows without the full /shop filter toolbar. */
  previewMode?: boolean;
}

export function CatalogExplorer({ previewMode = false }: CatalogExplorerProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const {
    addItem,
    getItemQty,
    setItemQty,
    importItems,
    openDrawer,
    favorites,
    toggleFavorite,
    isFavorite,
  } = useCart();

  const urlQ = previewMode ? "" : searchParams.get("q") || "";
  const urlCategory = previewMode ? "all" : searchParams.get("category") || "all";

  const [queryOverride, setQueryOverride] = useState<{
    base: string;
    value: string;
  } | null>(null);

  const query =
    queryOverride && queryOverride.base === urlQ ? queryOverride.value : urlQ;
  const selectedCategory = urlCategory;

  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [priceBucket, setPriceBucket] = useState<PriceBucket>("all");
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    if (previewMode) return;
    const cartData = searchParams.get("cartdata");
    if (cartData) {
      const decoded = decodeCartShareParam(cartData);
      if (decoded.length > 0) {
        importItems(decoded, true);
        openDrawer();
      }
    }
  }, [previewMode, searchParams, importItems, openDrawer]);

  const updateUrlParams = (nextQ: string, nextCat: string) => {
    if (previewMode) return;
    const params = new URLSearchParams();
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextCat !== "all") params.set("category", nextCat);
    const qs = params.toString();
    router.replace(qs ? `/shop?${qs}` : "/shop", { scroll: false });
  };

  const curatedRows = useMemo(() => {
    if (!previewMode) return [];
    const flagship = [...allProducts].sort(sortFeaturedFirst).slice(0, 12);
    const seen = new Set(flagship.map((p) => p.sku));

    const mcusAndSensors = buildCuratedCategoryRow(
      ["microcontrollers-sbcs", "sensors-modules"],
      seen,
      12
    );
    for (const p of mcusAndSensors) seen.add(p.sku);

    const industrialAndRobotics = buildCuratedCategoryRow(
      ["industrial-plc", "motors-robotics"],
      seen,
      12
    );

    return [
      {
        title: "Featured Flagship Hardware",
        description:
          "High-demand AI accelerators, edge compute boards, and ready-stock lab staples.",
        categorySlug: "featured",
        viewAllHref: "/shop",
        products: flagship,
      },
      {
        title: "Microcontrollers & Sensors",
        description:
          "Raspberry Pi, Arduino, ESP32, and STM32 boards paired with precision sensing modules.",
        categorySlug: "microcontrollers-sbcs",
        viewAllHref: "/shop?category=microcontrollers-sbcs",
        products: mcusAndSensors,
      },
      {
        title: "Industrial & Robotics",
        description:
          "PLC automation, UHF RFID readers, BLDC/stepper drivers, and robotic actuators.",
        categorySlug: "motors-robotics",
        viewAllHref: "/shop?category=motors-robotics",
        products: industrialAndRobotics,
      },
    ];
  }, [previewMode]);

  const hasActiveFilters =
    Boolean(query.trim()) ||
    selectedCategory !== "all" ||
    priceBucket !== "all" ||
    favoritesOnly;

  const filtered = useMemo(() => {
    if (previewMode) return [];
    const tokens = query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);

    const list = allProducts.filter((p) => {
      if (favoritesOnly && !favorites.includes(p.sku.toUpperCase())) {
        return false;
      }
      if (selectedCategory !== "all" && p.categorySlug !== selectedCategory) {
        return false;
      }
      if (priceBucket === "under-100" && p.price >= 100) return false;
      if (priceBucket === "100-500" && (p.price < 100 || p.price > 500)) return false;
      if (priceBucket === "500-2000" && (p.price < 500 || p.price > 2000)) return false;
      if (priceBucket === "2000-plus" && p.price < 2000) return false;

      if (tokens.length > 0) {
        const hay = `${p.name} ${p.sku} ${p.category} ${p.specs.join(" ")}`.toLowerCase();
        for (const t of tokens) {
          if (!hay.includes(t)) return false;
        }
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === "default") {
      sorted.sort(sortFeaturedFirst);
    } else if (sortBy === "price-asc") {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === "name-asc") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      sorted.sort((a, b) => a.sno - b.sno);
    }
    return sorted;
  }, [previewMode, query, selectedCategory, priceBucket, sortBy, favoritesOnly, favorites]);

  if (previewMode) {
    return (
      <section
        aria-label="Curated Hardware Showcase"
        className="bg-[#f6f7f9] text-zinc-900 border-b border-zinc-200"
      >
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-12 space-y-11">
          {curatedRows.map((row, idx) => (
            <CategoryCarousel
              key={row.title}
              title={row.title}
              description={row.description}
              categorySlug={row.categorySlug}
              viewAllHref={row.viewAllHref}
              viewAllLabel="Browse all"
              products={row.products}
              priorityFirst={idx === 0}
            />
          ))}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200/80 pt-6">
            <p className="font-mono-tech text-xs text-zinc-600">
              {allProducts.length.toLocaleString("en-IN")}+ stocked SKUs ready for same-day NCR dispatch &amp; GST billing
            </p>
            <Link
              href="/shop"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-wider shadow-sm transition hover:opacity-90"
              style={{
                backgroundColor: "var(--btn-accent)",
                color: "var(--btn-accent-fg)",
              }}
            >
              Browse Full Catalog ({allProducts.length.toLocaleString("en-IN")}+ SKUs)
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);

  const handleReset = () => {
    setQueryOverride(null);
    setPriceBucket("all");
    setFavoritesOnly(false);
    setSortBy("default");
    setPage(1);
    router.replace("/shop", { scroll: false });
  };

  return (
    <section
      aria-label="Hardware Product Catalog"
      className="bg-[#f6f7f9] text-zinc-900 border-b border-zinc-200"
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-5">
        {/* Top Utility Toolbar matching Screenshot */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Left Breadcrumb */}
          <nav
            aria-label="Catalog breadcrumb"
            className="flex flex-wrap items-center gap-2 text-sm text-zinc-500"
          >
            <Link href="/" className="hover:text-zinc-900 transition">
              Home
            </Link>
            <span>/</span>
            <Link href="/shop" className="hover:text-zinc-900 transition">
              Catalog
            </Link>
            <span>/</span>
            <span className="font-semibold text-zinc-900">
              {activeCategoryObj ? activeCategoryObj.short : "Hardware"}
            </span>
          </nav>

          {/* Right Controls: Favorites + Search + Sort + Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setFavoritesOnly((v) => !v);
                setPage(1);
              }}
              aria-pressed={favoritesOnly}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                favoritesOnly
                  ? ""
                  : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-300"
              }`}
              style={
                favoritesOnly
                  ? {
                      backgroundColor: "var(--btn-accent)",
                      borderColor: "var(--btn-accent)",
                      color: "var(--btn-accent-fg)",
                    }
                  : undefined
              }
            >
              <Heart
                className={`h-3.5 w-3.5 ${favoritesOnly ? "fill-current" : ""}`}
                style={favoritesOnly ? undefined : { color: "var(--ink-accent)" }}
                aria-hidden="true"
              />
              <span>Favorites</span>
              <span className="rounded bg-black/10 px-1.5 py-0.5 font-mono-tech text-[11px] font-bold">
                {favorites.length}
              </span>
            </button>

            <div className="relative flex-1 min-w-[200px] sm:w-56 sm:flex-none">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  const val = e.target.value;
                  setQueryOverride({ base: urlQ, value: val });
                  updateUrlParams(val, selectedCategory);
                  setPage(1);
                }}
                placeholder="Search SKU or part..."
                aria-label="Search SKU or part"
                className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-8.5 pr-7 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQueryOverride(null);
                    setPage(1);
                    updateUrlParams("", selectedCategory);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortOption);
                setPage(1);
              }}
              className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-800 focus:border-zinc-400 focus:outline-none"
            >
              <option value="default">Sort: default</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name-asc">Name: A to Z</option>
              <option value="sno">Catalog SNo</option>
            </select>

            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={filtersOpen}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                filtersOpen || selectedCategory !== "all" || priceBucket !== "all"
                  ? ""
                  : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-300"
              }`}
              style={
                filtersOpen || selectedCategory !== "all" || priceBucket !== "all"
                  ? {
                      backgroundColor: "var(--btn-accent)",
                      borderColor: "var(--btn-accent)",
                      color: "var(--btn-accent-fg)",
                    }
                  : undefined
              }
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Filters</span>
            </button>
          </div>
        </div>

        {/* Collapsible Filter Panel (Categories + Price + Grid/BOM Toggle) */}
        {filtersOpen && (
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3">
              <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Filter by Category &amp; Price
              </span>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                      viewMode === "grid"
                        ? "bg-white text-zinc-900 shadow-sm"
                        : "text-zinc-500"
                    }`}
                  >
                    <LayoutGrid className="h-3 w-3" aria-hidden="true" />
                    Cards
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("table")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                      viewMode === "table"
                        ? "bg-white text-zinc-900 shadow-sm"
                        : "text-zinc-500"
                    }`}
                  >
                    <List className="h-3 w-3" aria-hidden="true" />
                    BOM Table
                  </button>
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-xs font-semibold hover:underline"
                    style={{ color: "var(--ink-accent)" }}
                  >
                    Reset all
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  updateUrlParams(query, "all");
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === "all"
                    ? "bg-zinc-900 text-white"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                }`}
              >
                All ({allProducts.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => {
                    updateUrlParams(query, cat.slug);
                    setPage(1);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    selectedCategory === cat.slug
                      ? "text-white"
                      : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                  }`}
                  style={
                    selectedCategory === cat.slug
                      ? {
                          backgroundColor: "var(--btn-accent)",
                          color: "var(--btn-accent-fg)",
                        }
                      : undefined
                  }
                >
                  {cat.short} ({cat.count})
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="font-mono-tech text-[11px] uppercase text-zinc-500">
                Price:
              </span>
              {PRICE_BUCKETS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setPriceBucket(b.id);
                    setPage(1);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    priceBucket === b.id
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Sub-Toolbar Telemetry Line */}
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-xs text-zinc-500">
          <p>
            {`Showing ${
              filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1
            }–${Math.min(
              safePage * PAGE_SIZE,
              filtered.length
            )} of ${filtered.length} · 1,314+ Ready-Stock SKUs`}
          </p>
          <p className="hidden sm:block">Same-day NCR dispatch · GST Invoice</p>
        </div>

        {/* Grid / Empty State / BOM Table */}
        {pageItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center">
            <p className="text-base font-semibold text-zinc-900">
              No matching components found
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Try adjusting your search query, favorites filter, or category selection.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-4 rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider"
              style={{
                backgroundColor: "var(--btn-accent)",
                color: "var(--btn-accent-fg)",
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {pageItems.map((product, idx) => (
              <ProductCard
                key={product.sku}
                product={product}
                priority={safePage === 1 && idx < 4}
              />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-sm">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 font-mono-tech text-[11px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Part</th>
                  <th className="px-4 py-3">Name &amp; Specs</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">BOM Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {pageItems.map((product) => {
                  const qty = getItemQty(product.sku);
                  const fav = isFavorite(product.sku);
                  const meta = getProductDisplayMeta(product);
                  return (
                    <tr key={product.sku} className="hover:bg-zinc-50/80">
                      <td
                        className="px-4 py-3 font-mono-tech text-xs font-bold whitespace-nowrap"
                        style={{ color: "var(--ink-accent)" }}
                      >
                        {product.sku}
                      </td>
                      <td className="px-4 py-2">
                        <Link
                          href={`/product/${product.slug}`}
                          className="block h-12 w-12 overflow-hidden rounded-lg border border-zinc-200 bg-white p-1"
                        >
                          <ProductImage
                            src={meta.imageSrc}
                            alt={product.name}
                            width={48}
                            height={48}
                            className="h-full w-full object-contain"
                          />
                        </Link>
                      </td>
                      <td className="px-4 py-3 min-w-[240px]">
                        <Link
                          href={`/product/${product.slug}`}
                          className="text-xs font-semibold text-zinc-900 hover:underline"
                        >
                          {product.name}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-zinc-500">
                          {product.category}
                        </p>
                      </td>
                      <td
                        className="px-4 py-3 font-mono-tech font-bold whitespace-nowrap"
                        style={{ color: "var(--ink-accent)" }}
                      >
                        {formatINR(product.price)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono-tech text-xs font-semibold text-emerald-700">
                          {product.stock}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleFavorite(product.sku)}
                            aria-label="Toggle favorite"
                            className="p-1.5 rounded-full hover:bg-zinc-100"
                          >
                            <Heart
                              className={`h-3.5 w-3.5 ${
                                fav ? "fill-current" : "text-zinc-400"
                              }`}
                              style={fav ? { color: "var(--ink-accent)" } : undefined}
                              aria-hidden="true"
                            />
                          </button>
                          {qty > 0 ? (
                            <div className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-1">
                              <button
                                type="button"
                                onClick={() => setItemQty(product.sku, qty - 1)}
                                className="flex h-7 w-6 items-center justify-center text-zinc-700"
                              >
                                <Minus className="h-3 w-3" aria-hidden="true" />
                              </button>
                              <span className="px-1.5 font-mono-tech text-xs font-bold text-zinc-900">
                                <Check className="inline h-3 w-3 mr-0.5" aria-hidden="true" />
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => setItemQty(product.sku, qty + 1)}
                                className="flex h-7 w-6 items-center justify-center text-zinc-700"
                              >
                                <Plus className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => addItem(product.sku, 1)}
                              className="rounded-full px-3 py-1.5 text-[11px] font-bold"
                              style={{
                                backgroundColor: "var(--btn-accent)",
                                color: "var(--btn-accent-fg)",
                              }}
                            >
                              + Add
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <nav
            aria-label="Catalog pagination"
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white px-5 py-3.5"
          >
            <p className="font-mono-tech text-xs text-zinc-500">
              Page <span className="font-bold text-zinc-900">{safePage}</span> of{" "}
              <span className="font-bold text-zinc-900">{totalPages}</span>
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-zinc-200 bg-white px-4 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-zinc-200 bg-white px-4 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </nav>
        )}
      </div>
    </section>
  );
}
