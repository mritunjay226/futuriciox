"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Dithering, DotGrid } from "@paper-design/shaders-react";
import { Check, Copy, X } from "lucide-react";
import { useCart } from "./CartContext";
import {
  useHeroVariant,
  useStudioTheme,
  type StudioTheme,
} from "./ThemeContext";
import { HeroShowcase as HeroShowcaseBackup } from "./HeroShowcase.backup";
import { formatINR } from "@/lib/format";
import type { SpotlightProduct } from "@/lib/types";

const STUDIO_THEMES: { id: StudioTheme; label: string; color: string }[] = [
  { id: "crimson", label: "Noir Pink", color: "#f42b5b" },
  { id: "vermilion", label: "Vermilion", color: "#FF3B00" },
  { id: "emerald", label: "PCB Emerald", color: "#00E58B" },
  { id: "cyan", label: "Oscilloscope Cyan", color: "#06B6D4" },
];

export function HeroShowcase({
  totalProducts,
  spotlights,
}: {
  totalProducts: number;
  spotlights: SpotlightProduct[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [inspectOpen, setInspectOpen] = useState(false);
  const modalRef = useRef<HTMLDialogElement>(null);

  const { addItem, showToast } = useCart();
  const { theme } = useStudioTheme();
  const [heroMode] = useHeroVariant();

  const safeIndex = spotlights.length > 0 ? activeIndex % spotlights.length : 0;
  const active = spotlights[safeIndex];
  const accentHex =
    STUDIO_THEMES.find((t) => t.id === theme)?.color ?? "#FF3B00";

  // Native <dialog> sync for Quick-Inspect Modal
  useEffect(() => {
    const dialog = modalRef.current;
    if (!dialog) return;
    if (inspectOpen && !dialog.open) {
      dialog.showModal();
    } else if (!inspectOpen && dialog.open) {
      dialog.close();
    }
  }, [inspectOpen]);

  useEffect(() => {
    const dialog = modalRef.current;
    if (!dialog) return;
    const onClose = () => setInspectOpen(false);
    dialog.addEventListener("close", onClose);
    return () => dialog.removeEventListener("close", onClose);
  }, []);

  if (!active) return null;

  if (heroMode === "v1") {
    return (
      <HeroShowcaseBackup
        totalProducts={totalProducts}
        spotlights={spotlights}
      />
    );
  }

  const figLabel = `FIG ${String(safeIndex + 1).padStart(2, "0")} // SKU ${active.sku}`;
  const counterLabel = `+ ${String(safeIndex + 1).padStart(2, "0")} / ${String(
    spotlights.length
  ).padStart(2, "0")} FLAGSHIPS`;

  return (
    <section
      aria-label="Flagship Hardware Showcase"
      className="relative flex flex-col justify-between overflow-hidden border-b border-white/[0.14] bg-[#0c0c0e] text-white lg:min-h-[max(640px,calc(100svh-104px))] 2xl:min-h-[816px]"
    >
      {/* Full-bleed DotGrid Background Shader */}
      <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        <DotGrid
          size={1.5}
          gapX={28}
          gapY={28}
          strokeWidth={0}
          sizeRange={0}
          opacityRange={0}
          shape="circle"
          rotation={0}
          colorFill="#2A2A32"
          colorStroke="#FFAA00"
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

      {/* Hero Split Canvas (1440px Desktop / 390px Mobile) */}
      <div className="relative z-[2] mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 lg:grid-cols-12">
        {/* LEFT TYPOGRAPHY CHAMBER */}
        <div className="flex flex-col justify-between gap-6 px-5 py-7 sm:px-8 lg:col-span-7 lg:border-r lg:border-white/[0.14] lg:pb-11 lg:pl-10 lg:pr-12 lg:pt-10">
          {/* Chamber Top Metadata + Theme/Hero Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <div className="flex items-center gap-2">
              <span
                className="font-mono-tech text-[10px] sm:text-[11px] font-semibold tracking-[0.1em]"
                style={{ color: accentHex }}
              >
                [00]
              </span>
              <span className="font-mono-tech text-[10px] sm:text-[11px] font-medium tracking-[0.08em] sm:tracking-[0.1em] text-[#a1a1aa]">
                <span className="sm:hidden">GURUGRAM LAB</span>
                <span className="hidden sm:inline">
                  BENCH-TESTED ELECTRONICS · GURUGRAM LAB
                </span>
              </span>
            </div>

            <span className="font-mono-tech text-[10px] sm:text-[11px] font-medium tracking-[0.08em] text-[#a1a1aa] sm:text-[#71717a]">
              <span className="sm:hidden">
                {totalProducts.toLocaleString("en-IN")} SKUS · READY STOCK
              </span>
              <span className="hidden sm:inline">ISSUE 12 // 2026</span>
            </span>
          </div>

          {/* Monumental Editorial Headline (fluid clamp down to 320px) */}
          <div className="flex flex-col gap-0.5 sm:gap-1">
            <h1 className="flex flex-col">
              <span className="font-display text-[clamp(2rem,10.2vw,2.625rem)] leading-[1.05] sm:text-[58px] sm:leading-[60px] lg:text-[62px] lg:leading-[64px] xl:text-[84px] xl:leading-[84px] font-extrabold tracking-[-0.04em] text-white">
                SILICON
              </span>
              <span className="font-display text-[clamp(2rem,10.2vw,2.625rem)] leading-[1.05] sm:text-[58px] sm:leading-[60px] lg:text-[62px] lg:leading-[64px] xl:text-[84px] xl:leading-[84px] font-extrabold tracking-[-0.04em] text-white">
                FOR THE
              </span>
              <span
                className="font-serif-italic text-[clamp(3.15rem,16vw,4rem)] leading-[0.92] sm:text-[84px] sm:leading-[76px] lg:text-[90px] lg:leading-[80px] xl:text-[120px] xl:leading-[104px] tracking-[-0.02em] transition-colors duration-300"
                style={{ color: accentHex }}
              >
                fearless.
              </span>
            </h1>
          </div>

          {/* MOBILE & TABLET SHADER CHAMBER (< lg): Image hovers directly on the 4x4 dithered sphere */}
          <div className="flex flex-col gap-3 lg:hidden">
            <div className="relative flex h-[270px] sm:h-[340px] md:h-[390px] w-full items-center justify-center overflow-hidden">
              <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
                <Dithering
                  speed={0.4}
                  shape="sphere"
                  type="4x4"
                  size={2.8}
                  scale={0.95}
                  rotation={0}
                  offsetX={0}
                  offsetY={0}
                  colorBack="#0C0C0E"
                  colorFront={accentHex}
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    backgroundColor: "#0C0C0E",
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => setInspectOpen(true)}
                aria-label={`Inspect ${active.name} specifications`}
                className="group relative z-10 flex h-full w-full items-center justify-center p-3"
              >
                <Image
                  key={`mobile-${active.sku}`}
                  src={active.heroImage}
                  alt={active.name}
                  width={380}
                  height={300}
                  preload
                  unoptimized
                  className="hero-float max-h-[210px] sm:max-h-[265px] md:max-h-[305px] w-auto object-contain select-none transition-transform duration-300 group-hover:scale-[1.06]"
                />
              </button>
            </div>

            <div className="flex flex-col gap-2.5 border-y border-white/[0.14] py-3">
              <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px]">
                <span className="font-semibold" style={{ color: accentHex }}>
                  {`SKU ${active.sku} // ${active.tag}`}
                </span>
                <span className="text-[#10b981] shrink-0">● {active.stockLabel}</span>
              </div>
              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0 flex flex-col gap-0.5">
                  <span className="truncate text-[17px] leading-[22px] font-bold text-white">
                    {active.name}
                  </span>
                  <span className="truncate font-mono-tech text-[10px] leading-[12px] text-[#a1a1aa]">
                    {active.specs.slice(0, 3).join(" · ")}
                  </span>
                </div>
                <span
                  className="shrink-0 font-display text-[18px] leading-[22px] font-bold"
                  style={{ color: accentHex }}
                >
                  {formatINR(active.price)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => addItem(active.sku, 1, true)}
                  className="v2-btn-vermilion py-2 font-mono-tech text-[10px] font-semibold tracking-[0.06em]"
                >
                  BUY NOW +
                </button>
                <button
                  type="button"
                  onClick={() => setInspectOpen(true)}
                  className="border border-white/[0.24] bg-white/[0.04] py-2 font-mono-tech text-[10px] font-medium tracking-[0.06em] text-white"
                >
                  QUICK SPECS
                </button>
              </div>
            </div>
          </div>

          {/* Description + Sharp Primary Actions */}
          <div className="flex flex-col gap-5 sm:gap-7">
            <p className="max-w-[580px] text-[15px] sm:text-[18px] leading-[24px] sm:leading-[28px] text-[#a1a1aa]">
              {active.desc}
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3.5">
              <Link
                href="/shop"
                className="v2-btn-white flex items-center justify-between sm:justify-start gap-3 px-5 py-3.5 sm:px-7 sm:py-4 font-mono-tech text-[12px] font-semibold tracking-[0.08em]"
              >
                <span>EXPLORE {totalProducts.toLocaleString("en-IN")} SKUS</span>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-3.5 w-3.5 shrink-0"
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
              </Link>

              <Link
                href="/checkout"
                className="v2-btn-obsidian-outline flex items-center justify-center gap-2.5 px-5 py-3.5 sm:px-[26px] sm:py-4 font-mono-tech text-[11px] sm:text-[12px] font-medium tracking-[0.08em]"
              >
                <span className="h-[7px] w-[7px] shrink-0 bg-[#10b981]" aria-hidden="true" />
                <span>WHATSAPP BOM QUOTER</span>
              </Link>
            </div>
          </div>
        </div>

        {/* DESKTOP RIGHT SHADER CHAMBER: Real hero image hovering directly on 4x4 Bayer Dithered Sphere */}
        <div className="relative hidden lg:flex lg:col-span-5 flex-col justify-between min-w-0 overflow-hidden px-9 py-7">
          <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
            <Dithering
              speed={0.4}
              shape="sphere"
              type="4x4"
              size={3.2}
              scale={0.86}
              rotation={0}
              offsetX={0}
              offsetY={0}
              colorBack="#0C0C0E"
              colorFront={accentHex}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                backgroundColor: "#0C0C0E",
              }}
            />
          </div>

          {/* Chamber Top Telemetry */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="inline-block border border-white/20 bg-[#0c0c0e]/90 px-2.5 py-[5px] font-mono-tech text-[11px] font-semibold tracking-[0.1em] text-white">
              {figLabel}
            </span>
            <span className="font-mono-tech text-[10px] font-medium tracking-[0.08em] text-[#10b981] uppercase">
              ● {active.stockLabel}
            </span>
          </div>

          {/* Bare Floating Real Hero Product Image directly over the Dithered Sphere */}
          <div className="relative z-10 flex flex-1 items-center justify-center py-4">
            <button
              type="button"
              onClick={() => setInspectOpen(true)}
              aria-label={`Inspect ${active.name} specifications`}
              title="Click to inspect full hardware specifications"
              className="group relative flex items-center justify-center cursor-pointer focus-visible:outline-2"
            >
              <Image
                key={active.sku}
                src={active.heroImage}
                alt={active.name}
                width={520}
                height={520}
                preload
                unoptimized
                className="hero-float max-h-[390px] xl:max-h-[440px] w-auto object-contain select-none transition-transform duration-300 group-hover:scale-[1.06]"
              />
            </button>
          </div>

          {/* Chamber Bottom Telemetry + Active Product Bar */}
          <div className="relative z-10 flex flex-col gap-3">
            <div className="flex items-end justify-between gap-3 border-t border-white/[0.16] pt-3.5">
              <div className="min-w-0 flex flex-col gap-0.5">
                <span
                  className="font-mono-tech text-[10px] font-semibold tracking-[0.1em] uppercase"
                  style={{ color: accentHex }}
                >
                  {active.tag}
                </span>
                <span className="truncate text-[17px] leading-[22px] font-bold text-white">
                  {active.name}
                </span>
                <span className="truncate font-mono-tech text-[11px] leading-[14px] text-[#a1a1aa]">
                  {active.specs.slice(0, 2).join(" · ")}
                </span>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <span
                  className="font-display text-[20px] leading-[24px] font-bold"
                  style={{ color: accentHex }}
                >
                  {formatINR(active.price)}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => addItem(active.sku, 1, true)}
                    className="v2-btn-vermilion px-3.5 py-1.5 font-mono-tech text-[10px] font-semibold tracking-[0.08em]"
                  >
                    BUY NOW +
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectOpen(true)}
                    className="v2-btn-obsidian-outline px-3 py-1.5 font-mono-tech text-[10px] font-medium tracking-[0.08em]"
                  >
                    SPECS
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between font-mono-tech text-[10px] tracking-[0.08em]">
              <span className="text-[#a1a1aa]">4×4 BAYER DITHER · LIVE SHADER</span>
              <span className="text-white">{counterLabel}</span>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM FLAGSHIP SWITCHER STRIP */}
      <div className="relative z-[3] w-full border-t border-white/[0.14] bg-[#0c0c0e]/[0.92]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-white/[0.14]">
          {spotlights.map((item, idx) => {
            const isActive = idx === safeIndex;
            const num = String(idx + 1).padStart(2, "0");
            return (
              <button
                key={item.sku}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-pressed={isActive}
                className="switcher-tab flex min-h-[72px] lg:min-h-[92px] flex-col lg:flex-row lg:items-center justify-between gap-1.5 lg:gap-3 px-3.5 py-3 sm:px-5 lg:px-7 lg:py-[18px] text-left transition-colors hover:bg-white/[0.03]"
              >
                <div className="flex w-full lg:w-auto items-center justify-between gap-2 lg:hidden">
                  <span
                    className={`font-mono-tech text-[10px] tracking-[0.08em] ${
                      isActive ? "font-semibold" : "font-medium text-[#71717a]"
                    }`}
                    style={isActive ? { color: accentHex } : undefined}
                  >
                    {`${num} // ${item.sku}`}
                  </span>
                  <span
                    className={`shrink-0 font-mono-tech text-[11px] ${
                      isActive ? "font-semibold text-white" : "font-medium text-[#a1a1aa]"
                    }`}
                  >
                    {formatINR(item.price)}
                  </span>
                </div>
                <div className="min-w-0 flex flex-col gap-1">
                  <span
                    className={`hidden lg:inline-block font-mono-tech text-[10px] tracking-[0.1em] ${
                      isActive ? "font-semibold" : "font-medium text-[#71717a]"
                    }`}
                    style={isActive ? { color: accentHex } : undefined}
                  >
                    {`${num} // ${item.sku}`}
                  </span>
                  <span
                    className={`truncate text-[13px] lg:text-[15px] leading-[18px] lg:leading-[20px] ${
                      isActive ? "font-semibold text-white" : "font-medium text-[#d4d4d8]"
                    }`}
                  >
                    {item.shortTab}
                  </span>
                </div>
                <span
                  className={`hidden lg:inline-block shrink-0 font-mono-tech text-[13px] ${
                    isActive ? "font-semibold text-white" : "font-medium text-[#a1a1aa]"
                  }`}
                >
                  {formatINR(item.price)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick-Inspect Native <dialog> Modal */}
      <dialog
        ref={modalRef}
        aria-labelledby="quick-inspect-title"
        {...({ closedby: "any" } as Record<string, string>)}
        className="studio-modal-dialog"
      >
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.14] bg-[#0c0c0e] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold uppercase tracking-[0.08em] text-[#0c0c0e] shrink-0"
              style={{ backgroundColor: accentHex }}
            >
              {active.sku}
            </span>
            <h2
              id="quick-inspect-title"
              className="text-sm font-bold text-white truncate"
            >
              {active.name}
            </h2>
          </div>
          <button
            type="button"
            autoFocus
            onClick={() => setInspectOpen(false)}
            aria-label="Close specification modal"
            className="flex h-8 w-8 items-center justify-center border border-white/[0.2] text-zinc-400 hover:border-white hover:text-white shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start overflow-y-auto p-5 bg-[#0c0c0e]">
          <div className="sm:col-span-5 flex h-52 items-center justify-center border border-white/[0.14] bg-[#141418] p-4">
            <Image
              src={active.heroImage}
              alt={active.name}
              width={240}
              height={240}
              unoptimized
              className="max-h-full max-w-full object-contain"
            />
          </div>
          <div className="sm:col-span-7 space-y-3.5">
            <div className="flex items-center justify-between font-mono-tech text-xs">
              <span className="font-semibold" style={{ color: accentHex }}>
                {active.sku} · {active.tag}
              </span>
              <span className="text-[#10b981]">{active.stockLabel}</span>
            </div>
            <div className="font-display text-2xl font-bold text-white">
              {formatINR(active.price)}
            </div>
            <ul className="space-y-1.5 text-xs text-zinc-300">
              {active.specs.map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <Check
                    className="w-3.5 h-3.5 mt-0.5 shrink-0"
                    style={{ color: accentHex }}
                    aria-hidden="true"
                  />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  addItem(active.sku, 1, true);
                  setInspectOpen(false);
                }}
                className="v2-btn-vermilion px-5 py-2.5 font-mono-tech text-xs font-semibold uppercase tracking-[0.08em]"
              >
                ADD TO BOM +
              </button>
              <Link
                href={`/product/${active.slug}`}
                onClick={() => setInspectOpen(false)}
                className="v2-btn-white px-4 py-2.5 font-mono-tech text-xs font-semibold uppercase tracking-[0.06em]"
              >
                FULL DATASHEET ↗
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(active.sku);
                  showToast(`Copied SKU ${active.sku}`);
                }}
                className="v2-btn-obsidian-outline px-3.5 py-2.5 font-mono-tech text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Copy className="w-3 h-3" aria-hidden="true" />
                COPY SKU
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </section>
  );
}
