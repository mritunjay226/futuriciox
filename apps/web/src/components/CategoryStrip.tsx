"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, LayoutGrid } from "lucide-react";
import type { Category } from "@/lib/types";
import { getCategoryIcon } from "@/lib/category-icons";

export function CategoryStrip({ categories }: { categories: Category[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const isShop = pathname.startsWith("/shop");
  const activeCategory = isShop ? searchParams.get("category") || "all" : null;

  const scrollByAmount = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 280, behavior: "smooth" });
  };

  return (
    <div className="relative border-b border-white/[0.14] bg-[#0c0c0e]">
      <div className="relative mx-auto max-w-[1440px]">
        {/* Left Scroll Chevron (Desktop) */}
        <button
          type="button"
          onClick={() => scrollByAmount(-1)}
          aria-label="Scroll categories left"
          className="hidden md:flex absolute left-0 top-0 bottom-0 z-10 w-8 items-center justify-center border-r border-white/[0.14] bg-[#0c0c0e]/95 text-zinc-400 transition hover:bg-white/[0.06] hover:text-white"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {/* Scrollable Strip with Hidden Scrollbar */}
        <div
          ref={scrollRef}
          role="navigation"
          aria-label="Hardware categories"
          className="no-scrollbar flex h-10 items-stretch overflow-x-auto scroll-smooth md:px-8 divide-x divide-white/[0.08]"
        >
          <Link
            href="/shop"
            className={`inline-flex shrink-0 items-center gap-2 px-4 font-mono-tech text-[11px] font-medium uppercase tracking-[0.06em] whitespace-nowrap transition ${
              activeCategory === "all"
                ? "text-white border-b-2"
                : "text-zinc-300 hover:bg-white/[0.05] hover:text-white"
            }`}
            style={
              activeCategory === "all"
                ? {
                    backgroundColor: "var(--accent-soft)",
                    borderBottomColor: "var(--accent)",
                  }
                : undefined
            }
          >
            <LayoutGrid
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: "var(--accent)" }}
              aria-hidden="true"
            />
            <span>ALL HARDWARE</span>
          </Link>

          {categories.map((cat) => {
            const Icon = getCategoryIcon(cat.slug);
            const isActive = activeCategory === cat.slug;
            return (
              <Link
                key={cat.slug}
                href={`/shop?category=${cat.slug}`}
                className={`inline-flex shrink-0 items-center gap-2 px-4 font-mono-tech text-[11px] uppercase tracking-[0.05em] whitespace-nowrap transition ${
                  isActive
                    ? "text-white font-semibold border-b-2"
                    : "text-zinc-400 hover:bg-white/[0.05] hover:text-white"
                }`}
                style={
                  isActive
                    ? {
                        backgroundColor: "var(--accent-soft)",
                        borderBottomColor: "var(--accent)",
                      }
                    : undefined
                }
              >
                <Icon
                  className="h-3.5 w-3.5 shrink-0 opacity-80"
                  aria-hidden="true"
                />
                <span>{cat.name}</span>
                <span className="text-[10px] text-zinc-500">
                  {cat.count}
                </span>
              </Link>
            );
          })}
        </div>

        {/* Right Scroll Chevron (Desktop) */}
        <button
          type="button"
          onClick={() => scrollByAmount(1)}
          aria-label="Scroll categories right"
          className="hidden md:flex absolute right-0 top-0 bottom-0 z-10 w-8 items-center justify-center border-l border-white/[0.14] bg-[#0c0c0e]/95 text-zinc-400 transition hover:bg-white/[0.06] hover:text-white"
        >
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
