"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Copy,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShoppingCart,
} from "lucide-react";
import type { Product } from "@/lib/types";
import { buildWhatsAppOrderText, buildWhatsAppOrderUrl, formatINR } from "@/lib/format";
import { useCart } from "./CartContext";

const QTY_PRESETS = [1, 2, 5, 10];

export function ProductDetailActions({ product }: { product: Product }) {
  const router = useRouter();
  const { addItem, showToast, isFavorite, toggleFavorite } = useCart();
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);
  const favorited = isFavorite(product.sku);

  const waText = buildWhatsAppOrderText([
    { product, qty, lineTotal: product.price * qty },
  ]);
  const waHref = buildWhatsAppOrderUrl(waText);

  const handleCopySpec = async () => {
    const specText = `${product.name}\nSKU: ${product.sku}\nPrice: ${formatINR(product.price)}\nStock: ${product.stock}\nImage: ${product.imageUrl}`;
    await navigator.clipboard.writeText(specText);
    setCopied(true);
    showToast("SKU & product specs copied!");
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleBuyNow = () => {
    addItem(product.sku, qty, false);
    router.push("/checkout");
  };

  return (
    <div className="space-y-4">
      {/* Quantity Presets & Numeric Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-zinc-600">Select quantity:</span>
          <div className="flex items-center gap-1.5">
            {QTY_PRESETS.map((preset) => {
              const active = qty === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQty(preset)}
                  aria-pressed={active}
                  className="h-8 min-w-[2.25rem] rounded-lg border px-2.5 font-mono-tech text-xs font-bold transition"
                  style={
                    active
                      ? {
                          backgroundColor: "var(--btn-accent)",
                          borderColor: "var(--btn-accent)",
                          color: "var(--btn-accent-fg)",
                        }
                      : {
                          backgroundColor: "#ffffff",
                          borderColor: "#d4d4d8",
                          color: "#27272a",
                        }
                  }
                >
                  {preset}
                </button>
              );
            })}
          </div>
        </div>

        <div className="inline-flex items-center rounded-lg border border-zinc-300 bg-white">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label="Decrease quantity"
            className="flex h-9 w-9 items-center justify-center rounded-l-lg text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 transition"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <input
            type="number"
            min={1}
            max={999}
            value={qty}
            aria-label="Quantity"
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              if (!isNaN(v) && v >= 1) setQty(Math.min(999, v));
            }}
            className="h-9 w-12 bg-transparent text-center font-mono-tech text-xs font-bold text-zinc-950 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(999, q + 1))}
            aria-label="Increase quantity"
            className="flex h-9 w-9 items-center justify-center rounded-r-lg text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 transition"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Primary Action Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => addItem(product.sku, qty, true)}
          className="pill-btn-accent flex-1 min-w-[190px] inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-xs font-bold uppercase tracking-wider"
        >
          <ShoppingCart className="h-4 w-4" aria-hidden="true" />
          Add to Cart · {formatINR(product.price * qty)}
        </button>

        <button
          type="button"
          onClick={handleBuyNow}
          className="pill-btn-light inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-5 text-xs font-bold uppercase tracking-wider"
        >
          Buy Now
          <ArrowRight className="h-3.5 w-3.5" style={{ color: "var(--ink-accent)" }} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => toggleFavorite(product.sku)}
          aria-pressed={favorited}
          aria-label={favorited ? "Remove from Favorites" : "Save to Favorites"}
          title={favorited ? "Saved in Favorites" : "Save to Favorites"}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition"
          style={
            favorited
              ? {
                  backgroundColor: "var(--btn-accent)",
                  borderColor: "var(--btn-accent)",
                  color: "var(--btn-accent-fg)",
                }
              : {
                  backgroundColor: "#ffffff",
                  borderColor: "#d4d4d8",
                  color: "#52525b",
                }
          }
        >
          <Heart className={`h-4 w-4 ${favorited ? "fill-current" : ""}`} aria-hidden="true" />
        </button>
      </div>

      {/* Secondary Action Row */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="pill-btn-light inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-xs font-semibold"
        >
          <MessageCircle
            className="h-4 w-4"
            style={{ color: "var(--ink-accent)" }}
            aria-hidden="true"
          />
          WhatsApp Stock / Bulk Quote
        </a>
        <button
          type="button"
          onClick={handleCopySpec}
          className="pill-btn-light inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-xs font-semibold"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" style={{ color: "var(--ink-accent)" }} aria-hidden="true" />
              Copied SKU Details
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 text-zinc-500" aria-hidden="true" />
              Copy SKU &amp; Specs
            </>
          )}
        </button>
      </div>
    </div>
  );
}
