"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  ShoppingCart,
} from "lucide-react";
import type { Product } from "@/lib/types";
import { getProductDisplayMeta } from "@/lib/product-meta";
import { useCart } from "./CartContext";
import { ProductImage } from "./ProductImage";

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

const QTY_OPTIONS = [1, 2, 5, 10] as const;

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const { addItem, getItemQty, toggleFavorite, isFavorite } = useCart();
  const [selectedQty, setSelectedQty] = useState<number>(1);
  const [slideIdx, setSlideIdx] = useState<number>(0);

  const inCartQty = getItemQty(product.sku);
  const favorited = isFavorite(product.sku);
  const meta = getProductDisplayMeta(product);

  const slides = [meta.imageSrc, product.imageUrl];
  const currentImg = slides[slideIdx % slides.length] || meta.imageSrc;
  const isZoomedSlide = slideIdx % 2 === 1;

  const formattedPrice = `₹ ${product.price.toLocaleString("en-IN")}`;
  const pillLabel = product.category.split("&")[0].trim();

  return (
    <article className="product-card-cv group relative flex flex-col rounded-2xl border border-zinc-200/85 bg-white p-3.5 text-zinc-950 shadow-[0_6px_20px_rgba(15,23,42,0.05)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.1)]">
      {/* Top Inset White Photo Stage */}
      <div className="relative mb-3 flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border border-zinc-100 bg-white p-3 shadow-[0_4px_14px_rgba(0,0,0,0.04)]">
        <button
          type="button"
          onClick={() => setSlideIdx((s) => (s === 0 ? 1 : 0))}
          aria-label="Previous product view"
          className="absolute left-1 top-1/2 z-10 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-800"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <Link
          href={`/product/${product.slug}`}
          className="flex h-full w-full items-center justify-center px-6"
        >
          <ProductImage
            src={currentImg}
            alt={product.name}
            width={280}
            height={210}
            priority={priority}
            className={`max-h-36 w-auto object-contain transition duration-300 ${
              isZoomedSlide ? "scale-115" : "group-hover:scale-105"
            }`}
          />
        </Link>

        <button
          type="button"
          onClick={() => setSlideIdx((s) => (s + 1) % 2)}
          aria-label="Next product view"
          className="absolute right-1 top-1/2 z-10 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-800"
        >
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => toggleFavorite(product.sku)}
          aria-label={
            favorited
              ? `Remove ${product.name} from favorites`
              : `Add ${product.name} to favorites`
          }
          aria-pressed={favorited}
          className="absolute right-1 top-1 z-10 flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-800"
        >
          <Heart
            className={`h-3.5 w-3.5 transition ${favorited ? "fill-current" : ""}`}
            style={favorited ? { color: "var(--ink-accent)" } : undefined}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Category Pill + Live Stock Status Row */}
      <div className="flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide truncate max-w-[140px]"
          style={{
            backgroundColor: "var(--accent)",
            color: "var(--accent-fg)",
          }}
        >
          {pillLabel}
        </span>

        <span className="font-mono-tech text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 rounded-full px-2 py-0.5 shrink-0">
          {product.stock} in stock
        </span>
      </div>

      {/* Product Title */}
      <Link
        href={`/product/${product.slug}`}
        className="mt-2 line-clamp-2 text-[13px] font-bold leading-snug text-zinc-950 hover:underline min-h-[2.25rem]"
      >
        {product.name}
      </Link>

      {/* Price + SKU */}
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <p className="font-mono-tech text-lg font-extrabold tracking-tight text-zinc-950">
          {formattedPrice}
        </p>
        <span className="font-mono-tech text-[10px] text-zinc-400">
          {product.sku}
        </span>
      </div>

      {/* Quantity Selector Pills */}
      <div className="mt-2.5">
        <p className="text-[10px] font-medium text-zinc-500">Select quantity :</p>
        <div className="mt-1 flex items-center gap-1.5">
          {QTY_OPTIONS.map((q) => {
            const active = selectedQty === q;
            return (
              <button
                key={q}
                type="button"
                onClick={() => setSelectedQty(q)}
                aria-pressed={active}
                className={`flex h-9 min-w-[36px] items-center justify-center rounded-md border px-2 font-mono-tech text-xs font-bold transition ${
                  active
                    ? ""
                    : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-500"
                }`}
                style={
                  active
                    ? {
                        backgroundColor: "var(--btn-accent)",
                        borderColor: "var(--btn-accent)",
                        color: "var(--btn-accent-fg)",
                      }
                    : undefined
                }
              >
                {q}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Action Row: Buy Now + Cart Icon Button */}
      <div className="mt-auto pt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => addItem(product.sku, selectedQty, true)}
          className="flex-1 min-h-[40px] rounded-xl text-xs font-bold transition hover:opacity-90 shadow-sm"
          style={{
            backgroundColor: "var(--btn-accent)",
            color: "var(--btn-accent-fg)",
          }}
        >
          Buy Now
        </button>

        <button
          type="button"
          onClick={() => addItem(product.sku, selectedQty, false)}
          aria-label={`Add ${selectedQty} of ${product.name} to cart`}
          className="relative flex min-h-[40px] w-11 shrink-0 items-center justify-center rounded-xl transition hover:opacity-90 shadow-sm"
          style={{
            backgroundColor: "var(--btn-accent)",
            color: "var(--btn-accent-fg)",
          }}
        >
          <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
          {inCartQty > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-zinc-950 px-1 font-mono-tech text-[9px] font-bold text-white">
              {inCartQty}
            </span>
          )}
        </button>
      </div>
    </article>
  );
}
