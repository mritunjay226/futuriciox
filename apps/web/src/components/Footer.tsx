import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { STORE_INFO } from "@/lib/store-info";

export function Footer() {
  return (
    <footer
      className="mt-auto border-t text-zinc-400"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 py-12 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span
                className="text-xl font-black tracking-tighter"
                style={{ color: "var(--accent)" }}
              >
                F/X
              </span>
              <span className="h-4 w-px bg-white/15" />
              <span className="flex flex-col leading-none">
                <span className="text-sm font-bold text-white">FuturisticIOx</span>
                <span className="text-[9px] font-mono-tech tracking-[0.18em] text-zinc-500 mt-0.5">
                  HARDWARE LAB
                </span>
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-zinc-400">
              {STORE_INFO.tagline}. Built for engineers, R&amp;D labs, universities, and industrial automation builders across India.
            </p>
            <div className="space-y-2 text-xs">
              <p className="flex items-start gap-2 text-zinc-300">
                <MapPin
                  className="h-4 w-4 mt-0.5 shrink-0"
                  style={{ color: "var(--accent)" }}
                  aria-hidden="true"
                />
                <span>{STORE_INFO.location}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone
                  className="h-4 w-4 shrink-0"
                  style={{ color: "var(--accent)" }}
                  aria-hidden="true"
                />
                <a href={STORE_INFO.phoneHref} className="hover:text-white transition">
                  {STORE_INFO.phoneDisplay}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <Mail
                  className="h-4 w-4 shrink-0"
                  style={{ color: "var(--accent)" }}
                  aria-hidden="true"
                />
                <a href={`mailto:${STORE_INFO.email}`} className="hover:text-white transition">
                  {STORE_INFO.email}
                </a>
              </p>
            </div>
          </div>

          <div>
            <h2 className="text-xs font-mono-tech font-bold uppercase tracking-widest text-white">
              Catalog Categories
            </h2>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li>
                <Link href="/shop?category=microcontrollers-sbcs" className="hover:text-white transition">
                  Microcontrollers &amp; SBCs
                </Link>
              </li>
              <li>
                <Link href="/shop?category=sensors-modules" className="hover:text-white transition">
                  Sensors &amp; Modules
                </Link>
              </li>
              <li>
                <Link href="/shop?category=industrial-plc" className="hover:text-white transition">
                  Industrial Automation &amp; PLC
                </Link>
              </li>
              <li>
                <Link href="/shop?category=wireless-iot-rfid" className="hover:text-white transition">
                  Wireless, IoT &amp; RFID
                </Link>
              </li>
              <li>
                <Link href="/shop?category=motors-robotics" className="hover:text-white transition">
                  Motors, Drivers &amp; Robotics
                </Link>
              </li>
              <li>
                <Link href="/shop?category=power-batteries" className="hover:text-white transition">
                  Power Supply &amp; Batteries
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-mono-tech font-bold uppercase tracking-widest text-white">
              Engineering &amp; Support
            </h2>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li>
                <Link href="/shop" className="hover:text-white transition">
                  Full 1,314+ SKU Catalog
                </Link>
              </li>
              <li>
                <Link href="/guides" className="hover:text-white transition">
                  Tutorials, Pinouts &amp; Code
                </Link>
              </li>
              <li>
                <Link href="/ecosystem" className="hover:text-white transition">
                  Ready Projects &amp; Maker Network
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-white transition">
                  BOM Checkout &amp; Quotation
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition">
                  About Govind Singh Rathore
                </Link>
              </li>
              <li>
                <Link href="/return-policy" className="hover:text-white transition">
                  Return &amp; Warranty Policy
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-xs font-mono-tech font-bold uppercase tracking-widest text-white">
              Direct Engineering Desk
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Need help matching a sensor, PLC module, or college lab BOM? Message us directly for same-day stock confirmation.
            </p>
            <div className="flex flex-col gap-2.5">
              <a
                href={STORE_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn-accent inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                WhatsApp +91 88600 55120
              </a>
              <a
                href={STORE_INFO.googleMaps}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn-outline inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                Gurgaon Store on Google Maps
              </a>
            </div>
          </div>
        </div>

        <div
          className="mt-10 flex flex-col items-center justify-between gap-4 border-t pt-6 text-xs text-zinc-500 sm:flex-row"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <p className="font-mono-tech">
            © 2026 FuturisticIOx (Fiox) · Gurgaon-122001. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {STORE_INFO.socials.slice(0, 4).map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition"
              >
                {s.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
