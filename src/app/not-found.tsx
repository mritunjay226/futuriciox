import Link from "next/link";
import { ArrowLeft, Cpu, Search } from "lucide-react";

const QUICK_CATEGORIES = [
  { href: "/shop?category=microcontrollers-sbcs", label: "Microcontrollers & SBCs" },
  { href: "/shop?category=sensors-modules", label: "Sensors & Modules" },
  { href: "/shop?category=industrial-plc", label: "Industrial PLC" },
  { href: "/shop?category=wireless-iot-rfid", label: "Wireless & LoRa" },
  { href: "/guides", label: "Wiring Guides" },
];

export default function NotFound() {
  return (
    <div className="bg-[#f6f7f9] px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-xl flex flex-col items-center rounded-2xl border border-zinc-200 bg-white px-6 py-14 text-center shadow-xs">
        <div
          className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100"
          style={{ color: "var(--ink-accent)" }}
        >
          <Cpu className="h-7 w-7" aria-hidden="true" />
        </div>
        <p
          className="mt-4 font-mono-tech text-xs font-bold uppercase tracking-wider"
          style={{ color: "var(--ink-accent)" }}
        >
          404 · Page Not Found
        </p>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl">
          Component or Page Not Found
        </h1>
        <p className="mt-2 max-w-md text-sm text-zinc-600">
          The SKU or route you requested could not be located. Browse our Gurgaon hardware catalog or jump to a category below.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/shop"
            className="pill-btn-accent inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Browse Catalog
          </Link>
          <Link
            href="/"
            className="pill-btn-light inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Home
          </Link>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-2 border-t border-zinc-200 pt-6">
          {QUICK_CATEGORIES.map((cat) => (
            <Link
              key={cat.href}
              href={cat.href}
              className="rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1.5 font-mono-tech text-[11px] font-medium text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 transition"
            >
              {cat.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
