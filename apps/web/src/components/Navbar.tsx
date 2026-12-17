"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { api } from "@convex/_generated/api";
import type { Category, StoreSettings } from "@/lib/types";
import { formatINR } from "@/lib/format";
import { STORE_INFO } from "@/lib/store-info";
import { useCart } from "./CartContext";
import { useStudioTheme, type StudioTheme } from "./ThemeContext";
import { ProductImage } from "./ProductImage";
import { CategoryStrip } from "./CategoryStrip";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Catalog" },
  { href: "/guides", label: "Guides & Code" },
  { href: "/ecosystem", label: "Projects" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

const THEMES: { id: StudioTheme; label: string; color: string }[] = [
  { id: "crimson", label: "Noir Crimson", color: "#f42b5b" },
  { id: "emerald", label: "PCB Emerald", color: "#00e58b" },
  { id: "cyan", label: "Oscilloscope Cyan", color: "#06b6d4" },
];

export function Navbar({
  categories,
  storeSettings,
}: {
  categories: Category[];
  storeSettings?: StoreSettings;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { totalItems, openDrawer, showToast } = useCart();
  const { theme, setTheme } = useStudioTheme();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<"desktop" | "mobile" | null>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLElement>(null);

  const isHome = pathname === "/";

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query), 150);
    return () => window.clearTimeout(t);
  }, [query]);

  const searchResult = useQuery(
    api.catalog.searchNavbar,
    activeDropdown ? { query: debouncedQuery } : "skip"
  );
  const suggestions = searchResult ?? [];
  const isSearching = Boolean(activeDropdown) && searchResult === undefined;

  useEffect(() => {
    if (!activeDropdown) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      const inDesktop = desktopSearchRef.current?.contains(target);
      const inMobile = mobileSearchRef.current?.contains(target);
      if (!inDesktop && !inMobile) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [activeDropdown]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(e.target as Node)
      ) {
        setMobileMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const handleCopyPhone = async () => {
    await navigator.clipboard.writeText(STORE_INFO.phoneDisplay);
    showToast(`Copied ${STORE_INFO.phoneDisplay}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveDropdown(null);
    const trimmed = query.trim();
    router.push(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : "/shop");
  };

  const browseHref = query.trim()
    ? `/shop?q=${encodeURIComponent(query.trim())}`
    : "/shop";

  const renderSuggestionsPopover = (id: string, widthClass: string) => (
    <div
      id={id}
      role="region"
      aria-label="Instant SKU and product suggestions"
      className={`absolute mt-2 rounded-2xl border border-white/15 bg-[#0e0e12]/98 backdrop-blur-xl shadow-2xl overflow-hidden z-50 ${widthClass}`}
    >
      <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between text-[11px] font-mono-tech text-zinc-400">
        <span>{query.trim() ? "Instant Catalog Matches" : "Flagship Hardware"}</span>
        <span style={{ color: "var(--accent)" }}>
          {isSearching ? "Searching…" : `${suggestions.length} shown`}
        </span>
      </div>

      {isSearching ? (
        <div className="p-4 text-xs text-zinc-400">
          Searching catalog…
        </div>
      ) : suggestions.length === 0 ? (
        <div className="p-4 text-xs text-zinc-400">
          No direct match for{" "}
          <span className="text-white font-semibold">&ldquo;{query.trim()}&rdquo;</span>.
          Press Enter to search all parts.
        </div>
      ) : (
        <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06]">
          {suggestions.map((p) => (
            <Link
              key={p.sku}
              href={`/product/${p.slug}`}
              onClick={() => setActiveDropdown(null)}
              className="px-3.5 py-2.5 min-h-[44px] flex items-center gap-3 hover:bg-white/[0.06] transition-colors"
            >
              <div className="w-10 h-10 rounded-lg bg-white p-1 flex items-center justify-center shrink-0">
                <ProductImage
                  src={p.thumbUrl}
                  alt={p.name}
                  width={40}
                  height={40}
                  className="max-w-full max-h-full object-contain"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[10px] font-mono-tech text-zinc-400">
                  {p.sku} · {p.category}
                </div>
                <div className="text-xs font-semibold text-white truncate">{p.name}</div>
              </div>
              <div
                className="text-xs font-mono-tech font-bold shrink-0"
                style={{ color: "var(--accent)" }}
              >
                {formatINR(p.price)}
              </div>
            </Link>
          ))}
        </div>
      )}

      <Link
        href={browseHref}
        onClick={() => setActiveDropdown(null)}
        className="px-4 py-3 min-h-[40px] border-t border-white/10 bg-black/40 flex items-center justify-between text-xs font-mono-tech font-semibold text-white hover:bg-white/[0.06] transition-colors"
      >
        <span>
          {query.trim()
            ? `Search all SKUs for "${query.trim()}"`
            : "Browse full 1,314+ SKU catalog"}
        </span>
        <span style={{ color: "var(--accent)" }}>→</span>
      </Link>
    </div>
  );

  return (
    <>
      {storeSettings?.announcementEnabled && storeSettings.announcementText && (
        <div
          className="relative z-40 border-b px-4 py-1.5 text-center text-[11px] font-medium text-white"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          {storeSettings.announcementHref ? (
            <Link
              href={storeSettings.announcementHref}
              className="hover:underline"
            >
              {storeSettings.announcementText}
            </Link>
          ) : (
            <span>{storeSettings.announcementText}</span>
          )}
        </div>
      )}
      <header
        ref={mobileMenuRef}
        className={
          isHome
            ? "relative z-30 w-full bg-transparent text-white"
            : "sticky top-0 z-40 w-full border-b bg-[var(--bg-page)]/95 text-white backdrop-blur-xl"
        }
        style={isHome ? undefined : { borderColor: "var(--border-subtle)" }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-10 h-20 flex items-center justify-between gap-3 xl:gap-5">
          {/* Brand Monogram matching F/X | FuturisticIOx HARDWARE LAB */}
          <Link href="/" className="flex items-center gap-2.5 text-left group shrink-0">
            <span
              className="text-xl sm:text-2xl font-black tracking-tighter transition-colors"
              style={{ color: "var(--accent)" }}
            >
              F/X
            </span>
            <span className="hidden sm:inline-block h-4 w-px bg-white/15" />
            <span className="hidden sm:flex flex-col leading-none">
              <span className="text-xs font-bold tracking-wide text-white">
                FuturisticIOx
              </span>
              <span className="text-[9px] font-mono-tech tracking-[0.18em] text-zinc-400 mt-0.5">
                HARDWARE LAB
              </span>
            </span>
          </Link>

          {/* Compact Center Nav */}
          <nav
            className="hidden lg:flex items-center gap-4 xl:gap-6 text-[13px] font-medium text-zinc-400 shrink-0"
            aria-label="Primary navigation"
          >
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={
                    active
                      ? "text-white font-semibold transition-colors whitespace-nowrap"
                      : "hover:text-white transition-colors whitespace-nowrap"
                  }
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Always-Visible Inline Search + Instant Suggestions */}
          <div
            ref={desktopSearchRef}
            className="hidden md:block relative flex-1 max-w-xs lg:max-w-[260px] xl:max-w-xs"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setActiveDropdown(null);
              }
            }}
          >
            <form
              action="/shop"
              method="get"
              onSubmit={handleSearchSubmit}
              role="search"
              className="relative flex items-center"
            >
              <Search
                className="pointer-events-none w-3.5 h-3.5 absolute left-3.5 text-zinc-400"
                aria-hidden="true"
              />
              <input
                type="search"
                name="q"
                role="combobox"
                aria-autocomplete="list"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveDropdown("desktop");
                }}
                onFocus={() => setActiveDropdown("desktop")}
                enterKeyHint="search"
                autoComplete="off"
                placeholder="Search SKU, part, or board (ESP32, F01297)..."
                aria-label="Search SKU, part number, or board"
                aria-expanded={activeDropdown === "desktop"}
                aria-controls="navbar-search-suggestions"
                className="w-full h-10 pl-9 pr-8 rounded-full border border-white/15 bg-white/[0.06] text-xs text-white placeholder:text-zinc-400 outline-none transition focus:border-white/40 focus:bg-black/75"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveDropdown("desktop");
                  }}
                  aria-label="Clear search query"
                  className="absolute right-1.5 flex h-7 w-7 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </form>

            {activeDropdown === "desktop" &&
              renderSuggestionsPopover(
                "navbar-search-suggestions",
                "right-0 lg:left-0 lg:right-auto w-[380px] xl:w-[420px]"
              )}
          </div>

          {/* Right: Phone (2xl) + Cart + Theme Dots + Mobile Menu */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={handleCopyPhone}
              className="hidden 2xl:inline-flex items-center gap-1.5 min-h-[40px] px-2 text-xs font-mono-tech font-semibold tracking-wide transition-opacity hover:opacity-80"
              style={{ color: "var(--accent)" }}
              title="Copy Gurgaon engineering desk phone"
            >
              <span>{STORE_INFO.phoneDisplay}</span>
            </button>

            <button
              type="button"
              onClick={openDrawer}
              className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-full border border-white/15 bg-white/[0.04] hover:border-white/35 text-xs font-semibold text-white transition-all"
              aria-label={`Open cart (${totalItems} items)`}
            >
              <ShoppingBag
                className="w-3.5 h-3.5"
                style={{ color: "var(--accent)" }}
                aria-hidden="true"
              />
              <span aria-live="polite" className="font-mono-tech">
                {totalItems}
              </span>
            </button>

            {/* Compact Color Theme Dots */}
            <div
              className="hidden sm:inline-flex items-center gap-1 pl-2 border-l border-white/15"
              role="group"
              aria-label="Theme color"
            >
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTheme(t.id);
                    showToast(`Theme: ${t.label}`);
                  }}
                  aria-label={`Switch theme to ${t.label}`}
                  aria-pressed={theme === t.id}
                  title={t.label}
                  className="group inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/10 transition-colors"
                >
                  <span
                    className={`w-3 h-3 rounded-full transition-transform ${
                      theme === t.id ? "scale-125 ring-2 ring-white/85" : ""
                    }`}
                    style={{ backgroundColor: t.color }}
                  />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-zinc-200"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu Overlay (absolute so header height never expands over Hero) */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden absolute inset-x-4 top-[76px] z-50 p-3 rounded-2xl border border-white/15 bg-[#0e0e12]/98 backdrop-blur-xl shadow-2xl grid grid-cols-2 gap-2 text-xs font-medium text-zinc-200"
          >
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`min-h-[40px] flex items-center px-3 py-2 rounded-lg text-left ${
                    active ? "bg-white/10 text-white font-semibold" : "hover:bg-white/5"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <div className="col-span-2 flex items-center justify-between pt-2 mt-1 border-t border-white/10 px-2">
              <span className="text-[11px] font-mono-tech text-zinc-400">Studio Theme</span>
              <div className="flex items-center gap-1.5">
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTheme(t.id);
                      showToast(`Theme: ${t.label}`);
                    }}
                    aria-label={`Switch theme to ${t.label}`}
                    aria-pressed={theme === t.id}
                    title={t.label}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10"
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full transition-transform ${
                        theme === t.id ? "scale-125 ring-2 ring-white/85" : ""
                      }`}
                      style={{ backgroundColor: t.color }}
                    />
                  </button>
                ))}
              </div>
            </div>
          </nav>
        )}

        {/* Compact Visible Mobile Search Row (< md) */}
        <div
          ref={mobileSearchRef}
          className="md:hidden relative px-4 pb-2.5"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setActiveDropdown(null);
            }
          }}
        >
          <form
            action="/shop"
            method="get"
            onSubmit={handleSearchSubmit}
            role="search"
            className="relative flex items-center"
          >
            <Search
              className="pointer-events-none w-4 h-4 absolute left-3.5 text-zinc-400"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              role="combobox"
              aria-autocomplete="list"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveDropdown("mobile");
              }}
              onFocus={() => setActiveDropdown("mobile")}
              enterKeyHint="search"
              autoComplete="off"
              placeholder="Search ESP32, F01297, or part..."
              aria-label="Search hardware catalog"
              aria-expanded={activeDropdown === "mobile"}
              aria-controls="mobile-search-suggestions"
              className="w-full h-10 pl-10 pr-9 rounded-full border border-white/15 bg-white/[0.08] text-base text-white placeholder:text-zinc-400 outline-none focus:border-white/40 focus:bg-black/80"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveDropdown("mobile");
                }}
                aria-label="Clear search query"
                className="absolute right-1.5 flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </form>

          {activeDropdown === "mobile" &&
            renderSuggestionsPopover(
              "mobile-search-suggestions",
              "inset-x-4 w-auto"
            )}
        </div>

        {/* Horizontal Scrollable Category Strip */}
        <Suspense
          fallback={
            <div
              className="h-11 border-t bg-black/35"
              style={{ borderColor: "var(--border-subtle)" }}
            />
          }
        >
          <CategoryStrip categories={categories} />
        </Suspense>
      </header>
    </>
  );
}
