"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { X } from "lucide-react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import type { Category, Product } from "@futuristiciox/shared/types";
import { useRevalidation } from "./RevalidationContext";
import { StorageImageUploader } from "./StorageImageUploader";

function extractDriveId(input: string): string {
  const match =
    input.match(/\/d\/([A-Za-z0-9_-]{15,})/) ??
    input.match(/[?&]id=([A-Za-z0-9_-]{15,})/);
  return match?.[1] ?? "";
}

function ProductDrawerForm({
  product,
  categories,
  onClose,
}: {
  product: Product | null;
  categories: Category[];
  onClose: () => void;
}) {
  const upsertProduct = useMutation(api.admin.upsertProduct);
  const { markCatalogChanged, notify } = useRevalidation();

  const [sku, setSku] = useState(product?.sku ?? "");
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [categorySlug, setCategorySlug] = useState(
    product?.categorySlug ?? categories[0]?.slug ?? "microcontrollers-sbcs"
  );
  const [price, setPrice] = useState(String(product?.price ?? 0));
  const [stock, setStock] = useState(String(product?.stock ?? 10));
  const [imageId, setImageId] = useState(product?.imageId ?? "");
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? "");
  const [thumbUrl, setThumbUrl] = useState(product?.thumbUrl ?? "");
  const [storageId, setStorageId] = useState<Id<"_storage"> | undefined>(
    product?.storageId as Id<"_storage"> | undefined
  );
  const [specsText, setSpecsText] = useState(
    product ? product.specs.join(", ") : ""
  );
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function handleImageInputChange(value: string) {
    setImageUrl(value);
    const id = extractDriveId(value);
    if (id) {
      setImageId(id);
      setImageUrl(`https://lh3.googleusercontent.com/d/${id}=w900-h900`);
      setThumbUrl(`https://lh3.googleusercontent.com/d/${id}=w450-h450`);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const parsedPrice = Number(price);
      const parsedStock = Number(stock);
      const specs = specsText
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await upsertProduct({
        originalSku: product?.sku,
        sku: sku.trim().toUpperCase(),
        slug: slug.trim() || undefined,
        name: name.trim(),
        categorySlug,
        price: parsedPrice,
        stock: parsedStock,
        imageId: imageId.trim() || undefined,
        imageUrl: imageUrl.trim(),
        thumbUrl: thumbUrl.trim() || undefined,
        storageId,
        specs,
        featured,
      });

      markCatalogChanged(
        res.mode === "created"
          ? `Created SKU ${res.sku}.`
          : `Updated SKU ${res.sku}.`
      );
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to save product.";
      setError(msg);
      notify(msg, "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-drawer-title"
    >
      <div className="fixed inset-0 bg-zinc-950/40" onClick={onClose} />
      <div className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div>
            <h2
              id="product-drawer-title"
              className="text-base font-bold text-zinc-950"
            >
              {product ? `Edit ${product.sku}` : "Create Product SKU"}
            </h2>
            <p className="text-xs text-zinc-500">
              Updates Convex catalog and category counts immediately.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close drawer"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-y-auto p-6"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="prod-sku"
                  className="block text-xs font-semibold text-zinc-800"
                >
                  SKU Code *
                </label>
                <input
                  id="prod-sku"
                  type="text"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value.toUpperCase())}
                  placeholder="F01320"
                  className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-sm text-zinc-950 focus:border-[#c81e4a] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="prod-cat"
                  className="block text-xs font-semibold text-zinc-800"
                >
                  Category *
                </label>
                <select
                  id="prod-cat"
                  value={categorySlug}
                  onChange={(e) => setCategorySlug(e.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-[#c81e4a] focus:outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="prod-name"
                className="block text-xs font-semibold text-zinc-800"
              >
                Product Title *
              </label>
              <input
                id="prod-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ESP32-S3 DevKitC-1 Dual USB-C N16R8"
                className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-[#c81e4a] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="prod-price"
                  className="block text-xs font-semibold text-zinc-800"
                >
                  Unit Price (INR) *
                </label>
                <input
                  id="prod-price"
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-sm text-zinc-950 focus:border-[#c81e4a] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="prod-stock"
                  className="block text-xs font-semibold text-zinc-800"
                >
                  Stock Units *
                </label>
                <input
                  id="prod-stock"
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-sm text-zinc-950 focus:border-[#c81e4a] focus:outline-none"
                />
              </div>
            </div>

            <StorageImageUploader
              currentUrl={thumbUrl || imageUrl}
              onUploaded={({ storageId: nextId, url }) => {
                setStorageId(nextId);
                setImageUrl(url);
                setThumbUrl(url);
                setImageId("");
              }}
            />

            <div>
              <label
                htmlFor="prod-image"
                className="block text-xs font-semibold text-zinc-800"
              >
                Image URL or Google Drive Share Link
              </label>
              <input
                id="prod-image"
                type="text"
                value={imageUrl}
                onChange={(e) => {
                  setStorageId(undefined);
                  handleImageInputChange(e.target.value);
                }}
                placeholder="https://lh3.googleusercontent.com/d/...=w900-h900"
                className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs text-zinc-950 focus:border-[#c81e4a] focus:outline-none"
              />
              {imageId && (
                <p className="mt-1 font-mono-tech text-[11px] text-zinc-500">
                  Drive ID: {imageId}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="prod-slug"
                className="block text-xs font-semibold text-zinc-800"
              >
                URL Slug (auto-generated if blank)
              </label>
              <input
                id="prod-slug"
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="esp32-s3-devkitc-1-f01320"
                className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs text-zinc-950 focus:border-[#c81e4a] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prod-specs"
                className="block text-xs font-semibold text-zinc-800"
              >
                Spec Badges (comma-separated)
              </label>
              <input
                id="prod-specs"
                type="text"
                value={specsText}
                onChange={(e) => setSpecsText(e.target.value)}
                placeholder="5V, 3.3V, WiFi, BLE, USB-C"
                className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-[#c81e4a] focus:outline-none"
              />
            </div>

            <label className="flex items-center gap-2.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-3 text-sm font-medium text-zinc-900">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 accent-[#c81e4a]"
              />
              <span>Feature on Storefront Flagship Row</span>
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-900"
              >
                {error}
              </p>
            )}
          </div>

          <div className="mt-auto flex items-center justify-end gap-2.5 border-t border-zinc-200 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#c81e4a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b1173f] disabled:opacity-60"
            >
              {saving ? "Saving..." : product ? "Save Changes" : "Create SKU"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ProductDrawer({
  open,
  product,
  categories,
  onClose,
}: {
  open: boolean;
  product: Product | null;
  categories: Category[];
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <ProductDrawerForm
      key={product?.sku ?? "__new__"}
      product={product}
      categories={categories}
      onClose={onClose}
    />
  );
}
