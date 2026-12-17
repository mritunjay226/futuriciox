"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  ArrowDown,
  ArrowUp,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { formatINR } from "@futuristiciox/shared/format";
import { useRevalidation } from "./RevalidationContext";
import { StorageImageUploader } from "./StorageImageUploader";

interface SpotlightDoc {
  _id: Id<"heroSpotlights">;
  order: number;
  sku: string;
  slug: string;
  shortTab: string;
  titleLines: string[];
  name: string;
  price: number;
  tag: string;
  stockLabel: string;
  desc: string;
  heroImage: string;
  storageId?: Id<"_storage">;
  specs: string[];
}

interface CategoryDoc {
  _id: Id<"categories">;
  slug: string;
  name: string;
  short: string;
  description: string;
  count: number;
  liveCount: number;
  order: number;
}

export function CategoriesSpotlightsManager() {
  const spotlights = useQuery(api.admin.listSpotlightsAdmin, {});
  const categories = useQuery(api.admin.listCategoriesAdmin, {});

  const saveSpotlight = useMutation(api.admin.saveSpotlight);
  const reorderSpotlights = useMutation(api.admin.reorderSpotlights);
  const upsertCategory = useMutation(api.admin.upsertCategory);
  const recalcCounts = useMutation(api.admin.recalculateCategoryCounts);
  const { markCatalogChanged, notify } = useRevalidation();

  const [editingSpot, setEditingSpot] = useState<SpotlightDoc | null>(null);
  const [spotFormOpen, setSpotFormOpen] = useState(false);

  const [editingCat, setEditingCat] = useState<CategoryDoc | null>(null);
  const [catFormOpen, setCatFormOpen] = useState(false);

  const [recalculating, setRecalculating] = useState(false);

  // Spotlight form state
  const [sOrder, setSOrder] = useState("0");
  const [sSku, setSSku] = useState("");
  const [sSlug, setSSlug] = useState("");
  const [sTab, setSTab] = useState("");
  const [sLine1, setSLine1] = useState("");
  const [sLine2, setSLine2] = useState("");
  const [sLine3, setSLine3] = useState("");
  const [sName, setSName] = useState("");
  const [sPrice, setSPrice] = useState("0");
  const [sTag, setSTag] = useState("");
  const [sStockLabel, setSStockLabel] = useState("");
  const [sDesc, setSDesc] = useState("");
  const [sHeroImage, setSHeroImage] = useState("");
  const [sStorageId, setSStorageId] = useState<Id<"_storage"> | undefined>(
    undefined
  );
  const [sSpecs, setSSpecs] = useState("");
  const [savingSpot, setSavingSpot] = useState(false);

  // Category form state
  const [cSlug, setCSlug] = useState("");
  const [cName, setCName] = useState("");
  const [cShort, setCShort] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [cOrder, setCOrder] = useState("0");
  const [savingCat, setSavingCat] = useState(false);

  function openSpotlightEditor(spot: SpotlightDoc | null) {
    setEditingSpot(spot);
    if (spot) {
      setSOrder(String(spot.order));
      setSSku(spot.sku);
      setSSlug(spot.slug);
      setSTab(spot.shortTab);
      setSLine1(spot.titleLines[0] ?? "");
      setSLine2(spot.titleLines[1] ?? "");
      setSLine3(spot.titleLines[2] ?? "");
      setSName(spot.name);
      setSPrice(String(spot.price));
      setSTag(spot.tag);
      setSStockLabel(spot.stockLabel);
      setSDesc(spot.desc);
      setSHeroImage(spot.heroImage);
      setSStorageId(spot.storageId);
      setSSpecs(spot.specs.join("\n"));
    } else {
      setSOrder(String(spotlights?.length ?? 0));
      setSSku("");
      setSSlug("");
      setSTab("");
      setSLine1("");
      setSLine2("");
      setSLine3("");
      setSName("");
      setSPrice("0");
      setSTag("");
      setSStockLabel("In Stock (10 units)");
      setSDesc("");
      setSHeroImage("/images/hero/");
      setSStorageId(undefined);
      setSSpecs("");
    }
    setSpotFormOpen(true);
  }

  function openCategoryEditor(cat: CategoryDoc | null) {
    setEditingCat(cat);
    if (cat) {
      setCSlug(cat.slug);
      setCName(cat.name);
      setCShort(cat.short);
      setCDesc(cat.description);
      setCOrder(String(cat.order));
    } else {
      setCSlug("");
      setCName("");
      setCShort("");
      setCDesc("");
      setCOrder(String(categories?.length ?? 0));
    }
    setCatFormOpen(true);
  }

  async function handleMoveSpotlight(index: number, direction: -1 | 1) {
    if (!spotlights) return;
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= spotlights.length) return;
    const copy = [...spotlights];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    try {
      await reorderSpotlights({ orderedIds: copy.map((s) => s._id) });
      markCatalogChanged("Reordered hero spotlights.");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to reorder spotlights.",
        "error"
      );
    }
  }

  async function handleSaveSpotlight(e: FormEvent) {
    e.preventDefault();
    setSavingSpot(true);
    try {
      await saveSpotlight({
        id: editingSpot?._id,
        order: Number(sOrder) || 0,
        sku: sSku.trim().toUpperCase(),
        slug: sSlug.trim(),
        shortTab: sTab.trim(),
        titleLines: [sLine1, sLine2, sLine3],
        name: sName.trim(),
        price: Number(sPrice) || 0,
        tag: sTag.trim(),
        stockLabel: sStockLabel.trim(),
        desc: sDesc.trim(),
        heroImage: sHeroImage.trim(),
        storageId: sStorageId,
        specs: sSpecs
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean),
      });
      markCatalogChanged(`Saved spotlight ${sTab.trim()}.`);
      setSpotFormOpen(false);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to save spotlight.",
        "error"
      );
    } finally {
      setSavingSpot(false);
    }
  }

  async function handleSaveCategory(e: FormEvent) {
    e.preventDefault();
    setSavingCat(true);
    try {
      await upsertCategory({
        id: editingCat?._id,
        slug: cSlug.trim(),
        name: cName.trim(),
        short: cShort.trim(),
        description: cDesc.trim(),
        order: Number(cOrder) || 0,
      });
      markCatalogChanged(`Saved category "${cName.trim()}".`);
      setCatFormOpen(false);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to save category.",
        "error"
      );
    } finally {
      setSavingCat(false);
    }
  }

  async function handleRecalculate() {
    setRecalculating(true);
    try {
      const res = await recalcCounts({});
      markCatalogChanged(
        `Recalculated counts across ${res.totalProducts} SKUs (${res.categoriesUpdated} updated).`
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Recalculation failed.",
        "error"
      );
    } finally {
      setRecalculating(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
          Categories &amp; Hero Spotlights
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Manage the 4 storefront hero showcase slots and category navigation
          metadata.
        </p>
      </div>

      {/* Hero Spotlights Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#c81e4a]" aria-hidden="true" />
            <h2 className="text-base font-bold text-zinc-950">
              Storefront Hero Spotlights ({spotlights?.length ?? 0})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => openSpotlightEditor(null)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Spotlight</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {spotlights === undefined ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-xl border border-zinc-200 bg-white"
              />
            ))
          ) : (
            spotlights.map((spot, idx) => (
              <div
                key={spot._id}
                className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-zinc-900 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-white">
                        {spot.shortTab}
                      </span>
                      <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-zinc-700">
                        {spot.sku}
                      </span>
                      <span className="font-mono-tech text-xs font-semibold text-[#9f1239]">
                        {formatINR(spot.price)}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-zinc-950">
                      {spot.name}
                    </h3>
                    <p className="mt-1 text-xs text-zinc-600">{spot.desc}</p>
                  </div>

                  <div className="flex shrink-0 flex-col gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      aria-label={`Move ${spot.shortTab} up`}
                      onClick={() => handleMoveSpotlight(idx, -1)}
                      className="rounded border border-zinc-200 p-1 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === spotlights.length - 1}
                      aria-label={`Move ${spot.shortTab} down`}
                      onClick={() => handleMoveSpotlight(idx, 1)}
                      className="rounded border border-zinc-200 p-1 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs">
                  <span className="font-mono-tech text-zinc-500">
                    {spot.titleLines.filter(Boolean).join(" / ")} · {spot.tag}
                  </span>
                  <button
                    type="button"
                    onClick={() => openSpotlightEditor(spot)}
                    className="inline-flex items-center gap-1 font-semibold text-[#c81e4a] hover:underline"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    Edit
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Categories Table Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-zinc-950">
            Hardware Categories ({categories?.length ?? 0})
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRecalculate}
              disabled={recalculating}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${recalculating ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Recalculate SKU Counts</span>
            </button>
            <button
              type="button"
              onClick={() => openCategoryEditor(null)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#c81e4a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#b1173f]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Category</span>
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Short Label</th>
                  <th className="px-4 py-3">SKU Count</th>
                  <th className="px-4 py-3 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {categories?.map((cat) => {
                  const drift = cat.count !== cat.liveCount;
                  return (
                    <tr key={cat._id} className="hover:bg-zinc-50/70">
                      <td className="px-4 py-3 font-mono-tech text-xs text-zinc-500">
                        {cat.order}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-zinc-950">
                          {cat.name}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {cat.description}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono-tech text-xs text-zinc-700">
                        {cat.short}
                      </td>
                      <td className="px-4 py-3 font-mono-tech text-xs">
                        <span className="font-semibold text-zinc-900">
                          {cat.liveCount}
                        </span>
                        {drift && (
                          <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            stored: {cat.count}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openCategoryEditor(cat)}
                          aria-label={`Edit category ${cat.name}`}
                          className="rounded-md border border-zinc-200 bg-white p-1.5 text-zinc-700 hover:bg-zinc-100"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Spotlight Drawer */}
      {spotFormOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="spotlight-drawer-title"
        >
          <div
            className="fixed inset-0 bg-zinc-950/40"
            onClick={() => setSpotFormOpen(false)}
          />
          <div className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
              <h2
                id="spotlight-drawer-title"
                className="text-base font-bold text-zinc-950"
              >
                {editingSpot
                  ? `Edit Spotlight (${editingSpot.sku})`
                  : "Create Hero Spotlight"}
              </h2>
              <button
                type="button"
                aria-label="Close spotlight editor"
                onClick={() => setSpotFormOpen(false)}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleSaveSpotlight}
              className="flex-1 space-y-4 overflow-y-auto p-6 text-sm"
            >
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Tab Label *
                  </label>
                  <input
                    required
                    value={sTab}
                    onChange={(e) => setSTab(e.target.value)}
                    placeholder="01 AI HAT+ 26T"
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    SKU *
                  </label>
                  <input
                    required
                    value={sSku}
                    onChange={(e) => setSSku(e.target.value.toUpperCase())}
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Order
                  </label>
                  <input
                    type="number"
                    value={sOrder}
                    onChange={(e) => setSOrder(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Headline Line 1
                  </label>
                  <input
                    value={sLine1}
                    onChange={(e) => setSLine1(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Headline Line 2
                  </label>
                  <input
                    value={sLine2}
                    onChange={(e) => setSLine2(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Headline Line 3
                  </label>
                  <input
                    value={sLine3}
                    onChange={(e) => setSLine3(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-800">
                  Display Name *
                </label>
                <input
                  required
                  value={sName}
                  onChange={(e) => setSName(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Price (INR)
                  </label>
                  <input
                    type="number"
                    value={sPrice}
                    onChange={(e) => setSPrice(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Badge Tag
                  </label>
                  <input
                    value={sTag}
                    onChange={(e) => setSTag(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Stock Label
                  </label>
                  <input
                    value={sStockLabel}
                    onChange={(e) => setSStockLabel(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-800">
                  Product Route Slug *
                </label>
                <input
                  required
                  value={sSlug}
                  onChange={(e) => setSSlug(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                />
              </div>

              <StorageImageUploader
                currentUrl={sHeroImage}
                onUploaded={({ storageId, url }) => {
                  setSStorageId(storageId);
                  setSHeroImage(url);
                }}
              />

              <div>
                <label className="block text-xs font-semibold text-zinc-800">
                  Hero Cutout Image Path / URL *
                </label>
                <input
                  required
                  value={sHeroImage}
                  onChange={(e) => {
                    setSStorageId(undefined);
                    setSHeroImage(e.target.value);
                  }}
                  className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-800">
                  Hero Summary *
                </label>
                <textarea
                  required
                  rows={2}
                  value={sDesc}
                  onChange={(e) => setSDesc(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-800">
                  Quick-Inspect Specs (one bullet per line)
                </label>
                <textarea
                  rows={4}
                  value={sSpecs}
                  onChange={(e) => setSSpecs(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4">
                <button
                  type="button"
                  onClick={() => setSpotFormOpen(false)}
                  className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSpot}
                  className="rounded-lg bg-[#c81e4a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b1173f] disabled:opacity-60"
                >
                  {savingSpot ? "Saving..." : "Save Spotlight"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Drawer */}
      {catFormOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="category-drawer-title"
        >
          <div
            className="fixed inset-0 bg-zinc-950/40"
            onClick={() => setCatFormOpen(false)}
          />
          <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
              <h2
                id="category-drawer-title"
                className="text-base font-bold text-zinc-950"
              >
                {editingCat
                  ? `Edit ${editingCat.name}`
                  : "Create Hardware Category"}
              </h2>
              <button
                type="button"
                aria-label="Close category editor"
                onClick={() => setCatFormOpen(false)}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleSaveCategory}
              className="flex-1 space-y-4 overflow-y-auto p-6"
            >
              <div>
                <label className="block text-xs font-semibold text-zinc-800">
                  Category Slug *
                </label>
                <input
                  required
                  value={cSlug}
                  onChange={(e) => setCSlug(e.target.value)}
                  placeholder="microcontrollers-sbcs"
                  className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-800">
                  Display Name *
                </label>
                <input
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="Microcontrollers & SBCs"
                  className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Short Nav Label *
                  </label>
                  <input
                    required
                    value={cShort}
                    onChange={(e) => setCShort(e.target.value)}
                    placeholder="MCUs & Boards"
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={cOrder}
                    onChange={(e) => setCOrder(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-800">
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={cDesc}
                  onChange={(e) => setCDesc(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4">
                <button
                  type="button"
                  onClick={() => setCatFormOpen(false)}
                  className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCat}
                  className="rounded-lg bg-[#c81e4a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b1173f] disabled:opacity-60"
                >
                  {savingCat ? "Saving..." : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
