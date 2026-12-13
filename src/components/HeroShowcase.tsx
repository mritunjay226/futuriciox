"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Check, Copy, Play, X } from "lucide-react";
import { useCart } from "./CartContext";
import { formatINR } from "@/lib/format";

interface SpotlightProduct {
  sku: string;
  slug: string;
  shortTab: string;
  titleLines: [string, string, string];
  name: string;
  price: number;
  tag: string;
  stockLabel: string;
  desc: string;
  heroImage: string;
  specs: string[];
}

const SPOTLIGHT_PRODUCTS: SpotlightProduct[] = [
  {
    sku: "F01297",
    slug: "ai-hat-official-raspberry-pi-ai-hat-26-tops-f01297",
    shortTab: "01 AI HAT+ 26T",
    titleLines: ["AI HAT+", "26 TOPS", "HAILO-8"],
    name: "Official Raspberry Pi AI HAT+ 26 TOPS",
    price: 16940,
    tag: "26 TOPS · Hailo-8",
    stockLabel: "In Stock (5 units)",
    desc: "Plug-and-play 26 TOPS PCIe Gen 3 neural accelerator for Raspberry Pi 5 vision pipelines.",
    heroImage: "/images/hero/F01297.png",
    specs: [
      "Flagship Hailo-8 AI accelerator (26 TOPS INT8)",
      "Runs concurrent multi-stream vision & pose models",
      "Official HAT+ compliant with onboard EEPROM",
      "Direct fit for Raspberry Pi 5 active cooler stack",
    ],
  },
  {
    sku: "F01298",
    slug: "ai-hat-official-raspberry-pi-ai-hat-13-tops-f01298",
    shortTab: "02 AI HAT+ 13T",
    titleLines: ["AI HAT+", "13 TOPS", "HAILO-8L"],
    name: "Official Raspberry Pi AI HAT+ 13 TOPS",
    price: 10450,
    tag: "13 TOPS · Hailo-8L",
    stockLabel: "In Stock (5 units)",
    desc: "Compact 13 TOPS edge AI compute module with 16mm stacking header for Raspberry Pi 5.",
    heroImage: "/images/hero/F01298.png",
    specs: [
      "Hailo-8L neural network accelerator (13 TOPS INT8)",
      "Native PCIe Gen 3 interface for Raspberry Pi 5",
      "Includes 16mm stacking header, spacers & ribbon cable",
      "Full rpicam-apps & GStreamer AI pipeline integration",
    ],
  },
  {
    sku: "F01161",
    slug: "amplifier-30w-ahuja-dpa-370-pa-mixer-amplifier-dpa370-with-digital-mp3-player-b-f01161",
    shortTab: "03 Ahuja 30W",
    titleLines: ["AHUJA", "DPA-370", "30W PA"],
    name: "Ahuja DPA-370 30W PA Mixer Amplifier",
    price: 9360,
    tag: "30W RMS · Industrial",
    stockLabel: "In Stock (20 units)",
    desc: "Industrial 30W RMS PA mixer amplifier with Bluetooth/USB MP3 and 220V AC / 12V DC backup.",
    heroImage: "/images/hero/F01161.png",
    specs: [
      "30W RMS continuous output with Bluetooth & USB MP3 player",
      "2 Mic + 1 Aux inputs with independent tone & gain control",
      "Dual 220V AC / 12V DC operation for industrial backup",
      "4Ω / 8Ω / 16Ω & 100V line outputs for facility paging",
    ],
  },
  {
    sku: "F01098",
    slug: "antenna-868mhz-690mhz-2700mhz-5dbi-lora-antenna-4g-3g-2g-lpwa-magnetic-base-wa-f01098",
    shortTab: "04 LoRa 5dBi",
    titleLines: ["LORA RF", "5DBI", "868MHZ"],
    name: "5dBi 868MHz / 690–2700MHz LoRa Antenna",
    price: 450,
    tag: "5dBi · SMA Mag-Mount",
    stockLabel: "In Stock (20 units)",
    desc: "Wideband 690–2700MHz 5dBi omnidirectional LoRa antenna with SMA magnetic mount.",
    heroImage: "/images/hero/F01098.png",
    specs: [
      "Wideband 690–2700MHz coverage (ideal for IN865 / EU868 LoRa)",
      "5dBi omnidirectional gain with heavy-duty magnetic base",
      "Low-loss coaxial cable terminated with gold-plated SMA Male",
      "Compatible with SX1278, SX1262, 4G/LTE & LPWA gateways",
    ],
  },
];

export function HeroShowcase({
  totalProducts,
}: {
  totalProducts: number;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [inspectOpen, setInspectOpen] = useState(false);
  const modalRef = useRef<HTMLDialogElement>(null);

  const { addItem, showToast } = useCart();
  const active = SPOTLIGHT_PRODUCTS[activeIndex];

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

  return (
    <section
      aria-label="Flagship Hardware Showcase"
      className="-mt-[175px] pt-[175px] md:-mt-[125px] md:pt-[125px] relative min-h-[100svh] flex flex-col justify-between studio-noise overflow-hidden border-b"
      style={{ borderColor: "var(--border-subtle)" }}
    >
      {/* Diagonal Accent Wash on Right Half */}
      <div className="pointer-events-none absolute inset-y-0 right-0 w-[56%] sm:w-[49%] diagonal-energy-plane transition-all duration-500" />

      {/* Ambient Center Soft Glow */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full blur-[110px] opacity-30 transition-colors duration-500"
        style={{ background: "var(--accent)" }}
      />

      {/* Concentric Glowing Halo Rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[51%] left-[52%] -translate-x-1/2 -translate-y-1/2 z-[3] flex items-center justify-center"
      >
        <div
          className="w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] lg:w-[530px] lg:h-[530px] rounded-full border transition-colors duration-500"
          style={{ borderColor: "var(--accent-ring-outer)" }}
        />
        <div
          className="absolute w-[250px] h-[250px] sm:w-[340px] sm:h-[340px] lg:w-[395px] lg:h-[395px] rounded-full border-[18px] sm:border-[24px] transition-colors duration-500"
          style={{ borderColor: "var(--accent-ring-mid)" }}
        />
        <div
          className="absolute w-[180px] h-[180px] sm:w-[245px] sm:h-[245px] lg:w-[285px] lg:h-[285px] rounded-full transition-colors duration-500"
          style={{
            background:
              "radial-gradient(circle at 38% 35%, var(--accent) 0%, var(--accent-deep) 85%)",
            boxShadow: "0 0 65px -8px var(--accent-glow)",
          }}
        />
      </div>

      {/* Main Hero Composition */}
      <div className="relative z-20 flex-1 flex items-center">
        <div className="max-w-7xl mx-auto w-full px-5 sm:px-8 lg:px-12 py-8 lg:py-0">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
            {/* LEFT EDITORIAL BLOCK */}
            <div className="lg:col-span-4 relative z-20 space-y-5">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono-tech uppercase tracking-[0.16em] text-zinc-400">
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{
                    background: "var(--accent)",
                    boxShadow: "0 0 10px var(--accent)",
                  }}
                />
                <span>In Stock · Gurgaon</span>
              </div>

              <div className="space-y-2">
                <h1 className="text-[2.85rem] sm:text-[3.5rem] xl:text-[3.95rem] font-black tracking-[-0.03em] leading-[0.98] uppercase text-white">
                  {active.titleLines[0]}
                  <br />
                  {active.titleLines[1]}
                  <br />
                  <span className="text-white/95">{active.titleLines[2]}</span>
                </h1>
                <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-mono-tech">
                  <span
                    className="font-bold text-lg"
                    style={{ color: "var(--accent)" }}
                  >
                    {formatINR(active.price)}
                  </span>
                  <span className="text-zinc-600">/</span>
                  <span className="text-zinc-400 text-xs">
                    SKU {active.sku} · {active.stockLabel}
                  </span>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-zinc-400 max-w-sm">
                {active.desc}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => addItem(active.sku, 1, true)}
                  className="pill-btn-accent min-h-[42px] px-7 py-2.5 rounded-full text-[11px] font-bold uppercase tracking-[0.14em]"
                >
                  Buy Now
                </button>
                <button
                  type="button"
                  onClick={() => setInspectOpen(true)}
                  className="pill-btn-outline min-h-[42px] px-6 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-[0.14em]"
                >
                  Quick Specs
                </button>
              </div>
            </div>

            {/* CENTER FLOATING HARDWARE SHOWCASE */}
            <div className="lg:col-span-5 relative flex items-center justify-center min-h-[320px] sm:min-h-[440px] lg:min-h-[520px]">
              <button
                type="button"
                onClick={() => setInspectOpen(true)}
                aria-label={`Inspect ${active.name} specifications`}
                className="relative z-10 group focus-visible:outline-2 rounded-2xl"
                title="Click to inspect full hardware specifications"
              >
                <Image
                  key={active.sku}
                  src={active.heroImage}
                  alt={active.name}
                  width={520}
                  height={520}
                  preload
                  unoptimized
                  className="hero-float max-h-[320px] sm:max-h-[430px] lg:max-h-[490px] max-w-full w-auto object-contain select-none transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </button>
            </div>

            {/* RIGHT GUIDES CALLOUT */}
            <div className="lg:col-span-3 relative z-20 flex items-center lg:justify-end">
              <Link
                href="/guides"
                className="group inline-flex items-center gap-3.5 text-left rounded-full py-2 pr-3 focus-visible:outline-2"
              >
                <span className="play-node w-11 h-11 rounded-full flex items-center justify-center text-white shrink-0">
                  <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-xs font-semibold text-white group-hover:underline">
                    39 Pinout &amp; Code Guides
                  </span>
                  <span className="block text-[11px] font-mono-tech text-zinc-400 mt-0.5">
                    Wiring, SPI &amp; Hailo setup
                  </span>
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM SPOTLIGHT SWITCHER DOCK */}
      <div className="relative z-30 w-full border-t border-white/[0.08] bg-black/35 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto max-w-full py-0.5">
            {SPOTLIGHT_PRODUCTS.map((item, idx) => (
              <button
                key={item.sku}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-pressed={idx === activeIndex}
                className="switcher-tab min-h-[38px] px-3.5 py-1.5 rounded-full border border-white/10 text-[11px] font-mono-tech text-zinc-400 hover:text-white transition-all whitespace-nowrap"
              >
                {item.shortTab}
              </button>
            ))}
          </div>

          <Link
            href="/shop"
            className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono-tech text-zinc-300 hover:text-white transition-colors shrink-0 py-1.5"
          >
            <span>Browse All {totalProducts.toLocaleString("en-IN")} SKUs</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Quick-Inspect Native <dialog> Modal */}
      <dialog
        ref={modalRef}
        aria-labelledby="quick-inspect-title"
        {...({ closedby: "any" } as Record<string, string>)}
        className="studio-modal-dialog"
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="px-2.5 py-0.5 rounded-full text-[10px] font-mono-tech font-bold uppercase shrink-0"
              style={{
                background: "var(--accent-soft)",
                color: "var(--accent)",
              }}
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
            className="p-1.5 rounded-full border border-white/15 text-zinc-400 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
          <div className="sm:col-span-5 rounded-xl bg-white p-4 flex items-center justify-center h-52">
            <Image
              src={active.heroImage}
              alt={active.name}
              width={240}
              height={240}
              unoptimized
              className="max-h-full max-w-full object-contain"
            />
          </div>
          <div className="sm:col-span-7 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono-tech">
              <span style={{ color: "var(--accent)" }}>
                {active.sku} · {active.tag}
              </span>
              <span className="text-emerald-400">{active.stockLabel}</span>
            </div>
            <div className="text-2xl font-bold font-mono-tech text-white">
              {formatINR(active.price)}
            </div>
            <ul className="space-y-1.5 text-xs text-zinc-300">
              {active.specs.map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <Check
                    className="w-3.5 h-3.5 mt-0.5 shrink-0"
                    style={{ color: "var(--accent)" }}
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
                className="pill-btn-accent px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider"
              >
                Add to Cart
              </button>
              <Link
                href={`/product/${active.slug}`}
                onClick={() => setInspectOpen(false)}
                className="pill-btn-outline px-4 py-2 rounded-full text-xs font-semibold"
              >
                Full Datasheet Page →
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(active.sku);
                  showToast(`Copied SKU ${active.sku}`);
                }}
                className="pill-btn-outline px-3.5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Copy className="w-3 h-3" aria-hidden="true" />
                Copy SKU
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </section>
  );
}
