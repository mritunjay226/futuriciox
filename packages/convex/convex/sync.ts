import { ConvexError } from "convex/values";
import { api, internal } from "./_generated/api";
import { action } from "./_generated/server";

const SHEET_ID = "1IWu4HazThnUGoZti_hHFPu5QKc28GVAaXFOLiTHYnSo";
const GID = "390986437";
const SHEET_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&gid=${GID}`;

function extractDriveImageId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^[A-Za-z0-9_-]{20,}$/.test(trimmed)) return trimmed;
  const match =
    trimmed.match(/\/d\/([A-Za-z0-9_-]{15,})/) ??
    trimmed.match(/[?&]id=([A-Za-z0-9_-]{15,})/);
  return match?.[1] ?? "";
}

function parseSheetRow(cells: unknown[]) {
  const strings = cells.map((c) => (c === null || c === undefined ? "" : String(c).trim()));
  const skuCell = strings.find((val) => /^F\d{4,}$/i.test(val));
  if (!skuCell) return null;

  const sku = skuCell.toUpperCase();
  const skuIdx = strings.indexOf(skuCell);

  // Typical Google Sheet row structure: [SNo/blank, Image/Link, Name, Price, Stock, SKU]
  // Handle both fixed positions and flexible column detection safely.
  const numbers = cells
    .map((c, idx) => ({ idx, val: typeof c === "number" ? c : Number(String(c ?? "").replace(/[^\d.]/g, "")) }))
    .filter((entry) => Number.isFinite(entry.val) && entry.idx !== skuIdx);

  let name = "";
  for (let i = 0; i < strings.length; i++) {
    const s = strings[i];
    if (
      i !== skuIdx &&
      s.length > 4 &&
      !/^https?:\/\//i.test(s) &&
      !/^\d+(\.\d+)?$/.test(s) &&
      s.length > name.length
    ) {
      name = s;
    }
  }
  if (!name) return null;

  const cleanName = name.replace(new RegExp(`\\s*${sku}\\s*$`, "i"), "").trim() || name;

  // Prefer numeric columns after name or reasonable price/stock values
  const price = numbers.length >= 1 ? Math.round(numbers[0].val) : -1;
  const stock = numbers.length >= 2 ? Math.floor(numbers[1].val) : -1;

  const imageCell = strings.find((s) => /drive\.google|googleusercontent/i.test(s)) ?? "";
  const imageId = extractDriveImageId(imageCell);
  const imageUrl = imageId
    ? `https://lh3.googleusercontent.com/d/${imageId}=w900-h900`
    : imageCell;
  const thumbUrl = imageId
    ? `https://lh3.googleusercontent.com/d/${imageId}=w450-h450`
    : imageCell;

  return {
    sku,
    name: cleanName,
    price,
    stock,
    imageId,
    imageUrl,
    thumbUrl,
  };
}

export interface SheetSyncResult {
  fetchedRows: number;
  parsedRows: number;
  inserted: number;
  updated: number;
  totalProducts: number;
}

export const syncLiveGoogleSheet = action({
  args: {},
  handler: async (ctx): Promise<SheetSyncResult> => {
    const actor = await ctx.runQuery(api.admin.me, {});
    if (!actor) {
      throw new ConvexError("Administrator authentication required.");
    }

    const res = await fetch(SHEET_URL);
    if (!res.ok) {
      throw new ConvexError(`Google Sheets HTTP ${res.status}`);
    }

    const text = await res.text();
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end <= start) {
      throw new ConvexError("Unexpected Google Sheets gviz response format.");
    }

    const parsed = JSON.parse(text.slice(start, end + 1)) as {
      table?: { rows?: Array<{ c?: Array<{ v?: unknown } | null> }> };
    };
    const rawRows = (parsed.table?.rows ?? []).map((r) =>
      (r.c ?? []).map((cell) => (cell ? cell.v : ""))
    );

    const parsedItems = rawRows
      .map(parseSheetRow)
      .filter((item): item is NonNullable<typeof item> => item !== null);

    let inserted = 0;
    let updated = 0;
    const BATCH = 100;

    for (let i = 0; i < parsedItems.length; i += BATCH) {
      const batch = parsedItems.slice(i, i + BATCH);
      const batchRes: { inserted: number; updated: number } =
        await ctx.runMutation(internal.admin.applySheetSyncBatch, {
          rows: batch,
        });
      inserted += batchRes.inserted;
      updated += batchRes.updated;
    }

    const summary = `Synced ${parsedItems.length} sheet rows (${inserted} inserted, ${updated} updated)`;
    const counts: { totalProducts: number; categoriesUpdated: number } =
      await ctx.runMutation(internal.admin.finalizeSheetSync, {
        actorId: actor.id,
        summary,
      });

    return {
      fetchedRows: rawRows.length,
      parsedRows: parsedItems.length,
      inserted,
      updated,
      totalProducts: counts.totalProducts,
    };
  },
});
