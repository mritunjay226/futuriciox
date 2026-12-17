"use client";

import Link from "next/link";
import { GrainGradient } from "@paper-design/shaders-react";
import { useCart } from "./CartContext";
import { useStudioTheme, type StudioTheme } from "./ThemeContext";
import {
  buildCartShareUrl,
  buildWhatsAppOrderText,
  buildWhatsAppOrderUrl,
  formatINR,
} from "@/lib/format";
import { STORE_INFO } from "@/lib/store-info";

const GRAIN_PALETTES: Record<StudioTheme, [string, string, string]> = {
  crimson: ["#F42B5B", "#9F1239", "#18181B"],
  vermilion: ["#FF3B00", "#B91C1C", "#18181B"],
  emerald: ["#00E58B", "#047857", "#18181B"],
  cyan: ["#06B6D4", "#0E7490", "#18181B"],
};

export function HomeBomQuoterChamber() {
  const { items, hydratedLines, subtotal, totalItems, openDrawer } = useCart();
  const { theme } = useStudioTheme();

  const colors = GRAIN_PALETTES[theme] ?? GRAIN_PALETTES.crimson;
  const accentColor = colors[0];
  const shareUrl = buildCartShareUrl(items);
  const waHref =
    hydratedLines.length > 0
      ? buildWhatsAppOrderUrl(buildWhatsAppOrderText(hydratedLines, shareUrl))
      : STORE_INFO.whatsappUrl;

  const visibleLines = hydratedLines.slice(0, 3);
  const extraCount = Math.max(0, hydratedLines.length - visibleLines.length);

  return (
    <div className="relative flex flex-col justify-between gap-8 overflow-hidden bg-[#0c0c0e] px-6 py-12 sm:px-9 lg:col-span-5 lg:px-11 lg:py-14">
      <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        <GrainGradient
          speed={0.4}
          scale={1}
          rotation={0}
          offsetX={0}
          offsetY={0}
          softness={0.45}
          intensity={0.75}
          noise={0.55}
          shape="wave"
          colors={colors}
          colorBack="#0C0C0E"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "#0C0C0E",
          }}
        />
      </div>

      {/* Top Copy */}
      <div className="relative z-10 flex flex-col gap-3.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 shrink-0 bg-[#10b981]" aria-hidden="true" />
          <span className="font-mono-tech text-[11px] font-semibold tracking-[0.1em] text-white">
            {`WHATSAPP DESK // ${STORE_INFO.phoneDisplay}`}
          </span>
        </div>

        <h3 className="font-display text-[26px] sm:text-[30px] leading-[32px] sm:leading-[36px] font-extrabold tracking-[-0.03em] text-white">
          15-MINUTE
          <br />
          <span className="font-serif-italic text-[36px] sm:text-[42px] font-normal tracking-[-0.02em]">
            BOM quotation.
          </span>
        </h3>

        <p className="text-[14px] sm:text-[15px] leading-[22px] sm:leading-[23px] text-white/85">
          Built for B.Tech capstones, university robotics labs, and hardware
          startups. Export Excel TSV or send your parts list directly on
          WhatsApp.
        </p>
      </div>

      {/* Live Obsidian BOM Receipt */}
      <div className="relative z-10 flex flex-col gap-3 border border-white/[0.22] bg-[#0c0c0e]/[0.90] p-5 backdrop-blur-xs">
        <div className="flex items-center justify-between border-b border-white/[0.12] pb-2 font-mono-tech text-[10px]">
          <span className="tracking-[0.1em] text-[#a1a1aa]">
            {`ACTIVE BOM // ${String(hydratedLines.length).padStart(2, "0")} LINE ITEMS`}
          </span>
          {hydratedLines.length > 0 ? (
            <button
              type="button"
              onClick={openDrawer}
              className="font-semibold hover:underline"
              style={{ color: accentColor }}
            >
              EDIT BOM ({totalItems})
            </button>
          ) : (
            <Link
              href="/checkout"
              className="font-semibold hover:underline"
              style={{ color: accentColor }}
            >
              GST READY
            </Link>
          )}
        </div>

        {hydratedLines.length === 0 ? (
          <p className="py-2 font-mono-tech text-xs leading-relaxed text-zinc-400">
            No items in BOM yet — add parts from the catalog or message us
            directly for same-day Gurgaon stock confirmation.
          </p>
        ) : (
          <div className="space-y-2">
            {visibleLines.map(({ product, qty, lineTotal }) => (
              <div
                key={product.sku}
                className="flex items-center justify-between gap-3 font-mono-tech text-xs"
              >
                <span className="truncate text-[#e4e4e7]">
                  {qty}× {product.name} ({product.sku})
                </span>
                <span className="shrink-0 font-semibold text-white">
                  {formatINR(lineTotal)}
                </span>
              </div>
            ))}
            {extraCount > 0 && (
              <p className="font-mono-tech text-[10px] text-zinc-400">
                +{extraCount} more SKU{extraCount > 1 ? "s" : ""} in cart
              </p>
            )}
          </div>
        )}

        <div className="flex items-baseline justify-between border-t border-white/[0.18] pt-3">
          <span className="font-mono-tech text-[11px] tracking-[0.08em] text-[#a1a1aa]">
            EST. TOTAL
          </span>
          <span className="font-display text-[22px] leading-[28px] font-bold text-white">
            {formatINR(subtotal)}
          </span>
        </div>
      </div>

      {/* Single Primary Sharp CTA */}
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        className="v2-btn-white relative z-10 flex w-full items-center justify-between px-6 py-4 font-mono-tech text-[12px] font-semibold tracking-[0.08em]"
      >
        <span>
          {hydratedLines.length > 0
            ? "DISPATCH BOM TO WHATSAPP"
            : "MESSAGE WHATSAPP DESK"}
        </span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        >
          <path
            d="M7 17L17 7M17 7H8M17 7V16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="square"
          />
        </svg>
      </a>
    </div>
  );
}
