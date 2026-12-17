"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";

interface CategoryCarouselProps {
  title: string;
  description?: string;
  categorySlug: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  totalInCategory?: number;
  products: Product[];
  priorityFirst?: boolean;
}

export function CategoryCarousel({
  title,
  description,
  categorySlug,
  viewAllHref,
  viewAllLabel = "Browse all",
  totalInCategory,
  products,
  priorityFirst = false,
}: CategoryCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  if (!products.length) return null;

  const scrollTrack = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(280, Math.floor(el.clientWidth * 0.78));
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  return (
    <div className="space-y-3.5">
      {/* Carousel Header */}
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-zinc-950">
              {title}
            </h2>
            {typeof totalInCategory === "number" && (
              <span className="rounded-full bg-zinc-200/80 px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold text-zinc-700">
                {totalInCategory} SKUs
              </span>
            )}
          </div>
          {description && (
            <p className="mt-0.5 text-xs text-zinc-500">{description}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={viewAllHref ?? `/shop?category=${categorySlug}`}
            className="inline-flex min-h-[40px] items-center gap-1 px-1 sm:mr-1 sm:px-2 font-mono-tech text-xs font-semibold whitespace-nowrap hover:underline"
            style={{ color: "var(--ink-accent)" }}
          >
            {viewAllLabel}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => scrollTrack(-1)}
            aria-label={`Scroll ${title} left`}
            className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 shadow-sm transition hover:border-zinc-400 hover:text-zinc-950"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollTrack(1)}
            aria-label={`Scroll ${title} right`}
            className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 shadow-sm transition hover:border-zinc-400 hover:text-zinc-950"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Horizontal Scroll-Snap Track with Hidden Scrollbar */}
      <div
        ref={trackRef}
        className="no-scrollbar flex gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory touch-pan-y pb-2"
      >
        {products.map((product, idx) => (
          <div
            key={product.sku}
            className="w-[248px] sm:w-[268px] shrink-0 snap-start"
          >
            <ProductCard
              product={product}
              priority={priorityFirst && idx < 2}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
