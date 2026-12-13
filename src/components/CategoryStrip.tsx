"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
} from "lucide-react";
import categoriesData from "@/data/categories.json";
import type { Category } from "@/lib/types";
import { getCategoryIcon } from "@/lib/category-icons";

const categories = categoriesData as Category[];

export function CategoryStrip() {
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
    <div
      className="relative border-t bg-black/35 backdrop-blur-md"
      style={{ borderColor: "var(--border-subtle)" }}
    >
      <div className="relative mx-auto max-w-7xl px-2 sm:px-6 lg:px-10">
        {/* Left Scroll Chevron (Desktop) */}
        <button
          type="button"
          onClick={() => scrollByAmount(-1)}
          aria-label="Scroll categories left"
          className="hidden md:flex absolute left-1 top-1/2 z-10 h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/80 text-zinc-300 shadow-md backdrop-blur transition hover:border-white/40 hover:text-white"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {/* Scrollable Strip with Hidden Scrollbar */}
        <div
          ref={scrollRef}
          role="navigation"
          aria-label="Hardware categories"
          className="no-scrollbar flex h-11 items-center gap-1.5 overflow-x-auto scroll-smooth px-2 md:px-7"
        >
          <Link
            href="/shop"
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-medium whitespace-nowrap transition ${
              activeCategory === "all"
                ? "text-white font-semibold border"
                : "text-zinc-300 hover:bg-white/[0.08] hover:text-white border border-transparent"
            }`}
            style={
              activeCategory === "all"
                ? {
                    backgroundColor: "var(--accent-soft)",
                    borderColor: "var(--accent-border)",
                  }
                : undefined
            }
          >
            <LayoutGrid
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: "var(--accent)" }}
              aria-hidden="true"
            />
            <span>All Hardware</span>
          </Link>

          {categories.map((cat) => {
            const Icon = getCategoryIcon(cat.slug);
            const isActive = activeCategory === cat.slug;
            return (
              <Link
                key={cat.slug}
                href={`/shop?category=${cat.slug}`}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-medium whitespace-nowrap transition ${
                  isActive
                    ? "text-white font-semibold border"
                    : "text-zinc-300 hover:bg-white/[0.08] hover:text-white border border-transparent"
                }`}
                style={
                  isActive
                    ? {
                        backgroundColor: "var(--accent-soft)",
                        borderColor: "var(--accent-border)",
                      }
                    : undefined
                }
              >
                <Icon
                  className="h-3.5 w-3.5 shrink-0 opacity-85"
                  aria-hidden="true"
                />
                <span>{cat.name}</span>
                <span className="font-mono-tech text-[10px] text-zinc-500">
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
          className="hidden md:flex absolute right-1 top-1/2 z-10 h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/80 text-zinc-300 shadow-md backdrop-blur transition hover:border-white/40 hover:text-white"
        >
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
