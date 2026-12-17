"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { Menu, Search, X } from "lucide-react";
import { api } from "@convex/_generated/api";
import type { Category, StoreSettings } from "@/lib/types";
import { formatINR } from "@/lib/format";
import { STORE_INFO } from "@/lib/store-info";
import { useCart } from "./CartContext";
import { useHeroVariant } from "./ThemeContext";
import { Navbar as NavbarBackup } from "./Navbar.backup";
import { NavbarSettingsPopover } from "./NavbarSettingsPopover";
import { ProductImage } from "./ProductImage";
import { CategoryStrip } from "./CategoryStrip";

const SPLIT_NAV_LINKS = [
  { idx: "01", href: "/shop", label: "CATALOG", mobileOnly: false },
  { idx: "02", href: "/guides", label: "PINOUTS (39)", mobileOnly: false },
  { idx: "03", href: "/checkout", label: "BOM QUOTER", mobileOnly: false },
  { idx: "04", href: "/ecosystem", label: "PROJECTS", mobileOnly: false },
  { idx: "05", href: "/about", label: "ABOUT", mobileOnly: false, xlOnly: true },
  { idx: "06", href: "/contact", label: "CONTACT", mobileOnly: true },
] as const;

export function Navbar({
  categories,
  storeSettings,
}: {
  categories: Category[];
  storeSettings?: StoreSettings;
}) {
  const [heroVariant] = useHeroVariant();

  if (heroVariant === "v1") {
    return (
      <NavbarBackup categories={categories} storeSettings={storeSettings} />
    );
  }

  return <NavbarV2 categories={categories} storeSettings={storeSettings} />;
}

function NavbarV2({
  categories,
  storeSettings,
}: {
  categories: Category[];
  storeSettings?: StoreSettings;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { totalItems, openDrawer, showToast } = useCart();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<"desktop" | "mobile" | null>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLElement>(null);

  const isHome = pathname === "/";
  const totalSkus = categories.reduce((sum, c) => sum + c.count, 0);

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
      className={`absolute top-full mt-px border border-white/[0.22] bg-[#0c0c0e]/98 backdrop-blur-xl shadow-[0_24px_56px_rgba(0,0,0,0.85)] overflow-hidden z-50 ${widthClass}`}
    >
      <div className="px-4 py-2.5 border-b border-white/[0.12] flex items-center justify-between text-[10px] font-mono-tech uppercase tracking-[0.08em] text-zinc-400">
        <span>{query.trim() ? "INSTANT CATALOG MATCHES" : "FLAGSHIP HARDWARE"}</span>
        <span className="font-semibold" style={{ color: "var(--accent)" }}>
          {isSearching ? "SEARCHING…" : `${suggestions.length} SHOWN`}
        </span>
      </div>

      {isSearching ? (
        <div className="p-4 font-mono-tech text-xs text-zinc-400">
          Searching catalog…
        </div>
      ) : suggestions.length === 0 ? (
        <div className="p-4 text-xs text-zinc-400">
          No direct match for{" "}
          <span className="text-white font-semibold">&ldquo;{query.trim()}&rdquo;</span>.
          Press Enter to search all parts.
        </div>
      ) : (
        <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.08]">
          {suggestions.map((p) => (
            <Link
              key={p.sku}
              href={`/product/${p.slug}`}
              onClick={() => setActiveDropdown(null)}
              className="px-3.5 py-2.5 min-h-[44px] flex items-center gap-3 hover:bg-white/[0.05] transition-colors"
            >
              <div className="w-10 h-10 border border-white/[0.14] bg-white p-1 flex items-center justify-center shrink-0">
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
        className="px-4 py-3 min-h-[40px] border-t border-white/[0.14] bg-[#121216] flex items-center justify-between text-[11px] font-mono-tech font-semibold uppercase tracking-[0.06em] text-white hover:bg-white/[0.08] transition-colors"
      >
        <span>
          {query.trim()
            ? `Search all SKUs for "${query.trim()}"`
            : `Browse full ${totalSkus.toLocaleString("en-IN")}+ SKU catalog`}
        </span>
        <span style={{ color: "var(--accent)" }}>↗</span>
      </Link>
    </div>
  );

  return (
    <div className="sticky top-0 z-40 w-full bg-[#0c0c0e]">
      {storeSettings?.announcementEnabled && storeSettings.announcementText && (
        <div className="border-b border-white/[0.12] bg-[#121216] px-4 py-1.5 text-center font-mono-tech text-[11px] text-white">
          {storeSettings.announcementHref ? (
            <Link href={storeSettings.announcementHref} className="hover:underline">
              {storeSettings.announcementText}
            </Link>
          ) : (
            <span>{storeSettings.announcementText}</span>
          )}
        </div>
      )}

      {/* Telemetry Top Strip (Desktop 36px, compact on tablet md) */}
      <div className="hidden md:block border-b border-white/[0.12] bg-[#0c0c0e]/[0.86] backdrop-blur-md">
        <div className="mx-auto flex h-9 max-w-[1440px] items-center justify-between gap-4 px-5 lg:px-10">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="h-1.5 w-1.5 shrink-0 transition-colors duration-300"
              style={{ backgroundColor: "var(--accent)" }}
              aria-hidden="true"
            />
            <span className="truncate font-mono-tech text-[10px] font-medium tracking-[0.1em] text-[#d4d4d8]">
              FUTURISTICIOX LAB
              <span className="hidden xl:inline">{" // 28.4744° N, 77.0266° E"}</span> · GURUGRAM
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-4 lg:gap-7 font-mono-tech text-[10px] font-medium tracking-[0.08em]">
            <span className="text-[#a1a1aa]">
              STOCK: <span className="text-white">{totalSkus.toLocaleString("en-IN")} SKUS</span>
            </span>
            <span className="hidden lg:inline text-[#a1a1aa]">
              CATEGORIES: <span className="text-white">{categories.length} LAB LINES</span>
            </span>
            <button
              type="button"
              onClick={handleCopyPhone}
              className="font-semibold transition-opacity hover:opacity-80 whitespace-nowrap"
              style={{ color: "var(--accent)" }}
              title="Copy Gurgaon engineering desk phone"
            >
              WHATSAPP DESK · {STORE_INFO.phoneDisplay}
            </button>
          </div>
        </div>
      </div>

      {/* Architectural Split Nav (68px desktop / 56px mobile) */}
      <header
        ref={mobileMenuRef}
        className="relative w-full border-b border-white/[0.14] bg-[#0c0c0e]/[0.82] text-white backdrop-blur-md"
      >
        <div className="mx-auto flex h-[56px] lg:h-[68px] max-w-[1440px] items-stretch justify-between">
          {/* Brand Cell */}
          <Link
            href="/"
            className="flex items-center gap-2.5 lg:gap-3.5 px-4 sm:px-5 lg:px-7 xl:px-10 md:border-r md:border-white/[0.14] shrink-0 group"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 26 26"
              xmlns="http://www.w3.org/2000/svg"
              className="h-[22px] w-[22px] lg:h-[26px] lg:w-[26px] shrink-0"
              aria-hidden="true"
            >
              <rect
                x="1"
                y="1"
                width="24"
                height="24"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="1.5"
              />
              <path
                d="M5 13H9.5L11.5 7.5L14.5 18.5L16.5 13H21"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinecap="square"
              />
            </svg>
            <span className="font-display text-[13px] lg:text-[15px] xl:text-[16px] font-bold tracking-[-0.02em] text-white">
              FUTURISTICIOX
            </span>
          </Link>

          {/* Desktop Numbered Nav Cells */}
          <nav
            className="hidden lg:flex flex-1 items-stretch justify-center min-w-0"
            aria-label="Primary navigation"
          >
            {SPLIT_NAV_LINKS.filter((l) => !l.mobileOnly).map((link) => {
              const active = pathname.startsWith(link.href);
              const xlOnly = "xlOnly" in link && link.xlOnly;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`${
                    xlOnly ? "hidden xl:flex" : "flex"
                  } items-center gap-1.5 xl:gap-2 border-r border-white/[0.10] px-3 xl:px-5 2xl:px-6 font-mono-tech transition-colors hover:bg-white/[0.04]`}
                >
                  <span
                    className={`text-[10px] leading-none ${
                      active ? "font-semibold" : "text-[#71717a]"
                    }`}
                    style={active ? { color: "var(--accent)" } : undefined}
                  >
                    {link.idx}
                  </span>
                  <span
                    className={`text-[11px] xl:text-[12px] tracking-[0.05em] xl:tracking-[0.06em] whitespace-nowrap ${
                      active ? "text-white font-medium" : "text-[#d4d4d8]"
                    }`}
                  >
                    {link.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Desktop / Tablet Always-Visible Inline Search Cell */}
          <div
            ref={desktopSearchRef}
            className="hidden md:flex md:flex-1 lg:flex-none relative items-stretch lg:border-l lg:border-white/[0.14]"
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
              className="relative flex w-full items-center"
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
                placeholder="SEARCH SKU / PART..."
                aria-label="Search SKU, part number, or board"
                aria-expanded={activeDropdown === "desktop"}
                aria-controls="navbar-search-suggestions"
                className="w-full lg:w-[165px] xl:w-[210px] 2xl:w-[235px] h-full pl-9 pr-8 bg-transparent font-mono-tech text-[11px] tracking-[0.04em] text-white placeholder:text-zinc-500 outline-none transition focus:bg-white/[0.04]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveDropdown("desktop");
                  }}
                  aria-label="Clear search query"
                  className="absolute right-2 flex h-6 w-6 items-center justify-center text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </form>

            {activeDropdown === "desktop" &&
              renderSuggestionsPopover(
                "navbar-search-suggestions",
                "right-0 w-[min(90vw,380px)] xl:w-[420px]"
              )}
          </div>

          {/* Right Action Cells: Mobile Menu + Display Settings + BOM Cart */}
          <div className="flex items-stretch shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden flex w-[46px] items-center justify-center border-l border-white/[0.14] text-zinc-200 hover:bg-white/[0.05]"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <NavbarSettingsPopover variant="v2" />

            <button
              type="button"
              onClick={openDrawer}
              className="flex items-center gap-2 lg:gap-3 px-[18px] lg:px-8 transition-opacity hover:opacity-90 shrink-0"
              style={{ backgroundColor: "var(--accent)" }}
              aria-label={`Open BOM cart (${totalItems} items)`}
            >
              <span className="sm:hidden font-mono-tech text-[11px] font-semibold tracking-[0.06em] text-[#0c0c0e]">
                BOM
              </span>
              <span className="hidden sm:inline font-mono-tech text-[12px] font-semibold tracking-[0.08em] text-[#0c0c0e]">
                BOM CART
              </span>
              <span
                aria-live="polite"
                className="bg-[#0c0c0e] text-white px-1.5 lg:px-2 py-0.5 lg:py-[3px] font-mono-tech text-[10px] lg:text-[11px] font-semibold leading-none"
              >
                {String(totalItems).padStart(2, "0")}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Menu Overlay */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden absolute inset-x-0 top-full z-50 border-b border-white/[0.2] bg-[#0c0c0e]/[0.98] backdrop-blur-xl shadow-[0_24px_48px_rgba(0,0,0,0.85)] grid grid-cols-2 divide-x divide-y divide-white/[0.10]"
          >
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              aria-current={isHome ? "page" : undefined}
              className={`min-h-[46px] flex items-center gap-2 px-4 py-3 font-mono-tech text-xs ${
                isHome ? "bg-white/[0.08] text-white font-semibold" : "text-zinc-300 hover:bg-white/[0.04]"
              }`}
            >
              <span className="text-[10px]" style={{ color: "var(--accent)" }}>
                00
              </span>
              <span>HOME</span>
            </Link>
            {SPLIT_NAV_LINKS.map((link) => {
              const active = pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`min-h-[46px] flex items-center gap-2 px-4 py-3 font-mono-tech text-xs ${
                    active ? "bg-white/[0.08] text-white font-semibold" : "text-zinc-300 hover:bg-white/[0.04]"
                  }`}
                >
                  <span className="text-[10px]" style={{ color: "var(--accent)" }}>
                    {link.idx}
                  </span>
                  <span>{link.label}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => {
                handleCopyPhone();
                setMobileMenuOpen(false);
              }}
              className="col-span-2 flex items-center justify-between px-4 py-3 font-mono-tech text-[11px] bg-[#121216] hover:bg-white/[0.05]"
              style={{ color: "var(--accent)" }}
            >
              <span>WHATSAPP DESK · {STORE_INFO.phoneDisplay}</span>
              <span className="text-zinc-400">COPY ↗</span>
            </button>
          </nav>
        )}

        {/* Compact Visible Mobile Search Row (< md) */}
        <div
          ref={mobileSearchRef}
          className="md:hidden relative border-t border-white/[0.12] bg-[#0c0c0e] px-4 py-2"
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
              className="pointer-events-none w-3.5 h-3.5 absolute left-3 text-zinc-400"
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
              placeholder="SEARCH ESP32, F01297, OR PART..."
              aria-label="Search hardware catalog"
              aria-expanded={activeDropdown === "mobile"}
              aria-controls="mobile-search-suggestions"
              className="w-full h-9 pl-9 pr-8 border border-white/[0.18] bg-[#121216] font-mono-tech text-xs text-white placeholder:text-zinc-500 outline-none focus:border-white/50"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveDropdown("mobile");
                }}
                aria-label="Clear search query"
                className="absolute right-1.5 flex h-7 w-7 items-center justify-center text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </form>

          {activeDropdown === "mobile" &&
            renderSuggestionsPopover(
              "mobile-search-suggestions",
              "inset-x-4 w-auto"
            )}
        </div>
      </header>

      {/* Horizontal Scrollable Category Strip on inner pages */}
      {!isHome && (
        <Suspense
          fallback={
            <div className="h-10 border-b border-white/[0.14] bg-[#0c0c0e]" />
          }
        >
          <CategoryStrip categories={categories} />
        </Suspense>
      )}
    </div>
  );
}
