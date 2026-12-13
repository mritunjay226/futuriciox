"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Copy,
  FileSpreadsheet,
  MessageCircle,
  Minus,
  PackageOpen,
  Plus,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { useCart } from "./CartContext";
import { ProductImage } from "./ProductImage";
import {
  buildCartShareUrl,
  buildQuotationTSV,
  buildWhatsAppOrderText,
  buildWhatsAppOrderUrl,
  formatINR,
} from "@/lib/format";

export function CartDrawer() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const {
    items,
    hydratedLines,
    totalItems,
    subtotal,
    isDrawerOpen,
    closeDrawer,
    setItemQty,
    removeItem,
    clearCart,
    showToast,
  } = useCart();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isDrawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isDrawerOpen && dialog.open) {
      dialog.close();
    }
  }, [isDrawerOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      if (isDrawerOpen) closeDrawer();
    };
    dialog.addEventListener("close", handleClose);

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    if (!("closedBy" in HTMLDialogElement.prototype)) {
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, [isDrawerOpen, closeDrawer]);

  const shareUrl = buildCartShareUrl(items);
  const waText = buildWhatsAppOrderText(hydratedLines, shareUrl);
  const waHref = buildWhatsAppOrderUrl(waText);

  const handleCopyShareLink = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    showToast("Editable cart share link copied!");
  };

  const handleCopyQuoteText = async () => {
    if (!hydratedLines.length) return;
    await navigator.clipboard.writeText(waText);
    showToast("Quotation text copied to clipboard!");
  };

  const handleDownloadTSV = () => {
    if (!hydratedLines.length) return;
    const tsv = buildQuotationTSV(hydratedLines, shareUrl);
    const blob = new Blob([tsv], { type: "text/tab-separated-values;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fiox_quotation_${new Date().toISOString().slice(0, 10)}.tsv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Excel TSV quotation downloaded!");
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cart-drawer-title"
      {...({ closedby: "any" } as Record<string, string>)}
      className="cart-drawer-dialog"
    >
      <div
        className="flex items-center justify-between border-b px-5 py-4"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <div>
          <h1
            id="cart-drawer-title"
            className="text-sm font-bold text-white uppercase tracking-wider"
          >
            Hardware Cart &amp; BOM ({totalItems})
          </h1>
          <p className="text-[11px] font-mono-tech text-zinc-400">
            Ready-stock Gurgaon-122001
          </p>
        </div>
        <button
          type="button"
          autoFocus
          onClick={closeDrawer}
          aria-label="Close cart drawer"
          className="p-2 rounded-full border border-white/15 text-zinc-400 hover:text-white transition"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {hydratedLines.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center space-y-3">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center border"
            style={{
              background: "var(--accent-soft)",
              borderColor: "var(--accent-border)",
            }}
          >
            <PackageOpen
              className="h-5 w-5"
              style={{ color: "var(--accent)" }}
              aria-hidden="true"
            />
          </div>
          <h2 className="text-sm font-semibold text-white">Your BOM Cart is empty</h2>
          <p className="max-w-xs text-xs text-zinc-400">
            Click Buy Now or browse the 1,314+ SKU catalog to build your Bill of Materials.
          </p>
          <Link
            href="/shop"
            onClick={closeDrawer}
            className="pill-btn-accent mt-2 inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider"
          >
            Browse Catalog
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {hydratedLines.map(({ product, qty, lineTotal }) => (
              <div
                key={product.sku}
                className="flex items-center gap-3 rounded-xl border border-white/10 p-3"
                style={{ background: "var(--bg-card)" }}
              >
                <Link
                  href={`/product/${product.slug}`}
                  onClick={closeDrawer}
                  className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white p-1.5 flex items-center justify-center"
                >
                  <ProductImage
                    src={product.thumbUrl}
                    alt={product.name}
                    width={56}
                    height={56}
                    className="max-h-full max-w-full object-contain"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[10px] font-mono-tech font-bold"
                      style={{ color: "var(--accent)" }}
                    >
                      {product.sku}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(product.sku)}
                      aria-label={`Remove ${product.name}`}
                      className="rounded p-1 text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <Link
                    href={`/product/${product.slug}`}
                    onClick={closeDrawer}
                    className="block truncate text-xs font-semibold text-white hover:underline"
                  >
                    {product.name}
                  </Link>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setItemQty(product.sku, qty - 1)}
                        aria-label={`Decrease quantity for ${product.sku}`}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 text-white hover:bg-white/10"
                      >
                        <Minus className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <span className="w-7 text-center font-mono-tech text-xs font-semibold text-white">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setItemQty(product.sku, qty + 1)}
                        aria-label={`Increase quantity for ${product.sku}`}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 text-white hover:bg-white/10"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                    <span className="font-mono-tech text-xs font-bold text-white">
                      {formatINR(lineTotal)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div
            className="border-t bg-black/45 p-5 space-y-3"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">Estimated Subtotal</span>
              <span
                className="font-mono-tech text-lg font-bold"
                style={{ color: "var(--accent)" }}
              >
                {formatINR(subtotal)}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <Link
                href="/checkout"
                onClick={closeDrawer}
                className="pill-btn-accent flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold uppercase tracking-wider"
              >
                Proceed to Checkout &amp; Invoice
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn-outline flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold"
              >
                <MessageCircle
                  className="h-3.5 w-3.5"
                  style={{ color: "var(--accent)" }}
                  aria-hidden="true"
                />
                Order Instantly via WhatsApp
              </a>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="pill-btn-outline inline-flex items-center justify-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium"
              >
                <Share2 className="h-3 w-3" aria-hidden="true" />
                Share
              </button>
              <button
                type="button"
                onClick={handleDownloadTSV}
                className="pill-btn-outline inline-flex items-center justify-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium"
              >
                <FileSpreadsheet className="h-3 w-3" aria-hidden="true" />
                TSV
              </button>
              <button
                type="button"
                onClick={handleCopyQuoteText}
                className="pill-btn-outline inline-flex items-center justify-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium"
              >
                <Copy className="h-3 w-3" aria-hidden="true" />
                Copy
              </button>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={clearCart}
                className="text-[11px] font-mono-tech text-zinc-500 hover:text-rose-400"
              >
                Clear Cart
              </button>
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}
