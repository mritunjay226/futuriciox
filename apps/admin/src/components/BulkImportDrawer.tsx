"use client";

import { useState, type ChangeEvent } from "react";
import { useMutation } from "convex/react";
import { FileSpreadsheet, Upload, X } from "lucide-react";
import { api } from "@convex/_generated/api";
import type { Category } from "@futuristiciox/shared/types";
import { useRevalidation } from "./RevalidationContext";

interface ParsedRow {
  sku: string;
  name: string;
  categorySlug: string;
  price: number;
  stock: number;
  imageUrl: string;
  specs: string[];
  featured: boolean;
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  if (delimiter === "\t") return line.split("\t").map((c) => c.trim());
  const out: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  out.push(current.trim());
  return out;
}

function parseDelimitedText(
  raw: string,
  defaultCategorySlug: string,
  validSlugs: Set<string>
): ParsedRow[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const delimiter = lines[0].includes("\t") ? "\t" : ",";
  const firstCols = splitDelimitedLine(lines[0], delimiter).map((c) =>
    c.toLowerCase()
  );
  const hasHeader =
    firstCols.includes("sku") ||
    firstCols.includes("name") ||
    firstCols.includes("price");

  const startIdx = hasHeader ? 1 : 0;
  const colIndex = {
    sku: hasHeader ? firstCols.indexOf("sku") : 0,
    name: hasHeader ? firstCols.indexOf("name") : 1,
    categorySlug: hasHeader
      ? Math.max(firstCols.indexOf("categoryslug"), firstCols.indexOf("category"))
      : 2,
    price: hasHeader ? firstCols.indexOf("price") : 3,
    stock: hasHeader ? firstCols.indexOf("stock") : 4,
    imageUrl: hasHeader
      ? Math.max(firstCols.indexOf("imageurl"), firstCols.indexOf("image"))
      : 5,
    specs: hasHeader ? firstCols.indexOf("specs") : 6,
    featured: hasHeader ? firstCols.indexOf("featured") : 7,
  };

  const rows: ParsedRow[] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const cols = splitDelimitedLine(lines[i], delimiter);
    const sku = (cols[colIndex.sku >= 0 ? colIndex.sku : 0] ?? "")
      .trim()
      .toUpperCase();
    const name = (cols[colIndex.name >= 0 ? colIndex.name : 1] ?? "").trim();
    if (!sku || !name) continue;

    const rawCat =
      colIndex.categorySlug >= 0 ? (cols[colIndex.categorySlug] ?? "").trim() : "";
    const categorySlug = validSlugs.has(rawCat) ? rawCat : defaultCategorySlug;
    const price = Number(cols[colIndex.price >= 0 ? colIndex.price : 3] ?? 0);
    const stock = Number(cols[colIndex.stock >= 0 ? colIndex.stock : 4] ?? 0);
    const imageUrl =
      colIndex.imageUrl >= 0 ? (cols[colIndex.imageUrl] ?? "").trim() : "";
    const specsRaw =
      colIndex.specs >= 0 ? (cols[colIndex.specs] ?? "").trim() : "";
    const featuredRaw =
      colIndex.featured >= 0
        ? (cols[colIndex.featured] ?? "").trim().toLowerCase()
        : "";

    rows.push({
      sku,
      name,
      categorySlug,
      price: Number.isFinite(price) ? Math.max(0, Math.round(price)) : 0,
      stock: Number.isFinite(stock) ? Math.max(0, Math.floor(stock)) : 0,
      imageUrl,
      specs: specsRaw
        ? specsRaw
            .split(/[|;]/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
      featured: featuredRaw === "true" || featuredRaw === "1" || featuredRaw === "yes",
    });
  }
  return rows;
}

export function BulkImportDrawer({
  open,
  categories,
  onClose,
}: {
  open: boolean;
  categories: Category[];
  onClose: () => void;
}) {
  const bulkUpsert = useMutation(api.admin.bulkUpsertProducts);
  const { markCatalogChanged, notify } = useRevalidation();

  const [rawText, setRawText] = useState(
    "sku,name,categorySlug,price,stock,imageUrl,specs,featured\n"
  );
  const [defaultCategory, setDefaultCategory] = useState(
    categories[0]?.slug ?? "microcontrollers-sbcs"
  );
  const [importing, setImporting] = useState(false);

  if (!open) return null;

  const validSlugs = new Set(categories.map((c) => c.slug));
  const parsed = parseDelimitedText(rawText, defaultCategory, validSlugs);

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawText(text);
  }

  async function handleImport() {
    if (parsed.length === 0) {
      notify("No valid SKU rows detected.", "error");
      return;
    }
    setImporting(true);
    try {
      const BATCH = 100;
      let inserted = 0;
      let updated = 0;
      for (let i = 0; i < parsed.length; i += BATCH) {
        const slice = parsed.slice(i, i + BATCH);
        const res = await bulkUpsert({
          products: slice,
          recalculateCounts: i + BATCH >= parsed.length,
        });
        inserted += res.inserted;
        updated += res.updated;
      }
      markCatalogChanged(
        `Bulk import finished: ${inserted} inserted, ${updated} updated.`
      );
      onClose();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Bulk import failed.",
        "error"
      );
    } finally {
      setImporting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-import-title"
    >
      <div className="fixed inset-0 bg-zinc-950/40" onClick={onClose} />
      <div className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet
              className="h-5 w-5 text-[#c81e4a]"
              aria-hidden="true"
            />
            <div>
              <h2
                id="bulk-import-title"
                className="text-base font-bold text-zinc-950"
              >
                Bulk CSV / TSV Import
              </h2>
              <p className="text-xs text-zinc-500">
                Upserts by SKU in batches of 100 and recalculates category
                counts.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close bulk import"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="bulk-file"
                className="block text-xs font-semibold text-zinc-800"
              >
                Upload CSV or TSV File
              </label>
              <label
                htmlFor="bulk-file"
                className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-3 py-2.5 text-xs font-semibold text-zinc-700 hover:border-zinc-400 hover:bg-zinc-100"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Choose .csv / .tsv file</span>
              </label>
              <input
                id="bulk-file"
                type="file"
                accept=".csv,.tsv,.txt"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </div>

            <div>
              <label
                htmlFor="bulk-default-cat"
                className="block text-xs font-semibold text-zinc-800"
              >
                Fallback Category
              </label>
              <select
                id="bulk-default-cat"
                value={defaultCategory}
                onChange={(e) => setDefaultCategory(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-xs text-zinc-950"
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
            <div className="flex items-center justify-between">
              <label
                htmlFor="bulk-textarea"
                className="text-xs font-semibold text-zinc-800"
              >
                CSV / TSV Content
              </label>
              <span className="font-mono-tech text-xs text-zinc-500">
                {parsed.length} valid row{parsed.length === 1 ? "" : "s"}
              </span>
            </div>
            <textarea
              id="bulk-textarea"
              rows={10}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-zinc-300 bg-zinc-50 p-3 font-mono-tech text-xs text-zinc-900 focus:border-[#c81e4a] focus:bg-white focus:outline-none"
            />
          </div>

          {parsed.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-zinc-200">
              <div className="border-b border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700">
                Preview (first {Math.min(5, parsed.length)} rows)
              </div>
              <div className="divide-y divide-zinc-100 text-xs">
                {parsed.slice(0, 5).map((r) => (
                  <div
                    key={r.sku}
                    className="flex items-center justify-between gap-3 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <span className="font-mono-tech font-semibold text-zinc-900">
                        {r.sku}
                      </span>{" "}
                      <span className="truncate text-zinc-700">{r.name}</span>
                    </div>
                    <div className="shrink-0 font-mono-tech text-zinc-600">
                      ₹{r.price} · {r.stock} qty
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-zinc-200 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={importing || parsed.length === 0}
            onClick={handleImport}
            className="rounded-lg bg-[#c81e4a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b1173f] disabled:opacity-50"
          >
            {importing
              ? "Importing..."
              : `Import ${parsed.length} Product${parsed.length === 1 ? "" : "s"}`}
          </button>
        </div>
      </div>
    </div>
  );
}
