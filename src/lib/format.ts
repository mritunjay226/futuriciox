import type { CartItem, Product } from "./types";
import { STORE_INFO } from "./store-info";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  return inrFormatter.format(amount);
}

export interface HydratedCartLine {
  product: Product;
  qty: number;
  lineTotal: number;
}

export function encodeCartShareParam(items: CartItem[]): string {
  const payload = items.map((i) => ({ key: i.sku, qty: i.qty }));
  const json = JSON.stringify(payload);
  if (typeof window !== "undefined") {
    return window.btoa(json);
  }
  return Buffer.from(json, "utf-8").toString("base64");
}

export function decodeCartShareParam(encoded: string): CartItem[] {
  try {
    const json =
      typeof window !== "undefined"
        ? window.atob(encoded)
        : Buffer.from(encoded, "base64").toString("utf-8");
    const parsed = JSON.parse(json) as Array<{ key?: string; sku?: string; qty?: number }>;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => ({
        sku: String(item.key || item.sku || "").trim().toUpperCase(),
        qty: Math.max(1, Math.min(999, Number(item.qty) || 1)),
      }))
      .filter((item) => Boolean(item.sku));
  } catch {
    return [];
  }
}

export function buildCartShareUrl(items: CartItem[], origin?: string): string {
  if (!items.length) return "";
  const encoded = encodeCartShareParam(items);
  const base =
    origin ||
    (typeof window !== "undefined" ? window.location.origin : "https://futuristiciox.com");
  return `${base}/shop?cartdata=${encodeURIComponent(encoded)}`;
}

export function buildWhatsAppOrderText(
  lines: HydratedCartLine[],
  shareUrl?: string,
  customerNote?: string
): string {
  let grandTotal = 0;
  const itemBlocks = lines.map((line, idx) => {
    grandTotal += line.lineTotal;
    return [
      `${idx + 1}. ${line.product.name} [${line.product.sku}]`,
      `   Qty: ${line.qty} × ${formatINR(line.product.price)} = ${formatINR(line.lineTotal)}`,
    ].join("\n");
  });

  const parts = [
    `*${STORE_INFO.brand} (${STORE_INFO.shortBrand}) — Order / Quote Request*`,
    "",
    ...itemBlocks,
    "",
    `-------------------------`,
    `*GRAND TOTAL: ${formatINR(grandTotal)}*`,
    `-------------------------`,
  ];

  if (customerNote) {
    parts.push("", customerNote);
  }
  if (shareUrl) {
    parts.push("", `Editable Cart Link: ${shareUrl}`);
  }
  return parts.join("\n");
}

export function buildWhatsAppOrderUrl(text: string): string {
  return `https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

export function buildQuotationTSV(
  lines: HydratedCartLine[],
  shareUrl?: string
): string {
  const now = new Date().toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  let grandTotal = 0;
  const rows: string[] = [
    "QUOTATION",
    `Quotation Date:\t${now}`,
    `${STORE_INFO.brand} (${STORE_INFO.shortBrand}) — ${STORE_INFO.location}`,
    STORE_INFO.tagline,
    `Contact:\t${STORE_INFO.phoneDisplay}\tEmail:\t${STORE_INFO.email}`,
  ];
  if (shareUrl) {
    rows.push(`Editable Cart Link:\t${shareUrl}`);
  }
  rows.push("");
  rows.push("SNo\tSKU\tImage\tImage Link\tItem Name & Specs\tUnit Price (INR)\tQty\tTotal (INR)");

  lines.forEach((line, idx) => {
    grandTotal += line.lineTotal;
    const imgFormula = line.product.imageUrl
      ? `=IMAGE("${line.product.imageUrl}", 2)`
      : "";
    rows.push(
      `${idx + 1}\t${line.product.sku}\t${imgFormula}\t${line.product.imageUrl}\t${line.product.name}\t${line.product.price.toFixed(2)}\t${line.qty}\t${line.lineTotal.toFixed(2)}`
    );
  });

  rows.push(`\t\t\t\t\t\tGRAND TOTAL:\t${grandTotal.toFixed(2)}`);
  return rows.join("\r\n");
}
