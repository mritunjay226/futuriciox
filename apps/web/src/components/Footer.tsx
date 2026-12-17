import Link from "next/link";
import { STORE_INFO } from "@/lib/store-info";

export function Footer() {
  return (
    <footer className="mt-auto overflow-hidden bg-[#0c0c0e] text-white">
      {/* 4-Column Architectural Hairline Grid */}
      <div className="border-b border-white/[0.14]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_1fr] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.14]">
          {/* 01 // HEADQUARTERS */}
          <div className="flex flex-col gap-3.5 px-5 py-10 sm:px-8 lg:px-10 lg:py-12">
            <span
              className="font-mono-tech text-[10px] font-semibold tracking-[0.12em]"
              style={{ color: "var(--accent)" }}
            >
              {"01 // HEADQUARTERS"}
            </span>
            <p className="text-[16px] leading-[24px] font-medium text-white">
              {STORE_INFO.location}
            </p>
            <a
              href={STORE_INFO.googleMaps}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-tech text-[11px] text-[#71717a] transition-colors hover:text-white"
            >
              PICKUP &amp; PAN-INDIA COURIER · GOOGLE MAPS ↗
            </a>
          </div>

          {/* 02 // CATALOG */}
          <div className="flex flex-col gap-3 px-5 py-10 sm:px-8 lg:px-9 lg:py-12">
            <span className="font-mono-tech text-[10px] font-semibold tracking-[0.12em] text-[#71717a]">
              {"02 // CATALOG"}
            </span>
            <Link
              href="/shop?category=microcontrollers-sbcs"
              className="text-[15px] leading-[20px] text-[#e4e4e7] transition-colors hover:text-white hover:underline"
            >
              Raspberry Pi &amp; SBCs
            </Link>
            <Link
              href="/shop?category=sensors-modules"
              className="text-[15px] leading-[20px] text-[#e4e4e7] transition-colors hover:text-white hover:underline"
            >
              ESP32, Arduino &amp; Sensors
            </Link>
            <Link
              href="/shop?category=industrial-plc"
              className="text-[15px] leading-[20px] text-[#e4e4e7] transition-colors hover:text-white hover:underline"
            >
              Industrial PLC &amp; Robotics
            </Link>
          </div>

          {/* 03 // LAB & CHANNELS */}
          <div className="flex flex-col gap-3 px-5 py-10 sm:px-8 lg:px-9 lg:py-12">
            <span className="font-mono-tech text-[10px] font-semibold tracking-[0.12em] text-[#71717a]">
              {"03 // LAB & CHANNELS"}
            </span>
            <Link
              href="/guides"
              className="text-[15px] leading-[20px] text-[#e4e4e7] transition-colors hover:text-white hover:underline"
            >
              39 Pinout &amp; Code Guides
            </Link>
            <Link
              href="/ecosystem"
              className="text-[15px] leading-[20px] text-[#e4e4e7] transition-colors hover:text-white hover:underline"
            >
              Projects &amp; NCR Fabrication
            </Link>
            <a
              href={STORE_INFO.socials[0].href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[15px] leading-[20px] text-[#e4e4e7] transition-colors hover:text-white hover:underline"
            >
              YouTube ({STORE_INFO.socials[0].handle})
            </a>
          </div>

          {/* 04 // DIRECT DESK */}
          <div className="flex flex-col gap-3 px-5 py-10 sm:px-8 lg:px-9 lg:py-12">
            <span className="font-mono-tech text-[10px] font-semibold tracking-[0.12em] text-[#71717a]">
              {"04 // DIRECT DESK"}
            </span>
            <a
              href={STORE_INFO.phoneHref}
              className="font-mono-tech text-[16px] leading-[20px] font-semibold text-white transition-opacity hover:opacity-80"
            >
              {STORE_INFO.phoneDisplay}
            </a>
            <a
              href={`mailto:${STORE_INFO.email}`}
              className="font-mono-tech text-[12px] leading-[16px] text-[#d4d4d8] transition-colors hover:text-white"
            >
              {STORE_INFO.email}
            </a>
            <a
              href={STORE_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-tech text-[11px] font-semibold leading-[14px] hover:underline"
              style={{ color: "var(--accent)" }}
            >
              UPI · CASH · GST INVOICING ↗
            </a>
          </div>
        </div>
      </div>

      {/* Monumental Full-Width Wordmark + Copyright */}
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-5 pb-7 pt-8 sm:px-8 lg:px-10 lg:pt-9">
        <div
          className="font-display w-full select-none text-[clamp(2rem,8.4vw,6.375rem)] leading-[1.02] font-black tracking-[-0.03em] text-white"
          aria-hidden="true"
        >
          FUTURISTICIOX
        </div>

        <div className="flex flex-col justify-between gap-3 font-mono-tech text-[10px] sm:text-[11px] tracking-[0.08em] text-[#71717a] sm:flex-row sm:items-center">
          <p>© 2026 FUTURISTICIOX (FIOX) · GURGAON-122001</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <Link href="/about" className="hover:text-white transition-colors">
              ABOUT
            </Link>
            <Link href="/contact" className="hover:text-white transition-colors">
              CONTACT
            </Link>
            <Link href="/checkout" className="hover:text-white transition-colors">
              BOM QUOTER
            </Link>
            <Link href="/return-policy" className="hover:text-white transition-colors">
              WARRANTY
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
