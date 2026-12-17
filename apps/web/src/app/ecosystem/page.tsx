import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Box,
  Cpu,
  ExternalLink,
  GraduationCap,
  Layers,
  MessageCircle,
  Phone,
  PlayCircle,
  Wrench,
} from "lucide-react";
import { getStoreSettings } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Projects, DIY Kits & Maker Ecosystem",
  description:
    "Explore ready-made IoT & robotics projects, STEAM training resources, and the FuturisticIOx Supportive Maker Network for PCB printing, 3D printing, and soldering.",
};

const TAG_CATEGORY_MAP: Record<string, string> = {
  "ESP32 / ESP8266": "microcontrollers-sbcs",
  "Local WiFi": "wireless-iot-rfid",
  "Relay + Dimmer": "relays-switching",
  Arduino: "microcontrollers-sbcs",
  "HC-05": "wireless-iot-rfid",
  Robotics: "motors-robotics",
  ESP32: "microcontrollers-sbcs",
  SIM800L: "wireless-iot-rfid",
  "PIR Sensor": "sensors-modules",
  ESP8266: "microcontrollers-sbcs",
  Automation: "relays-switching",
  IoT: "wireless-iot-rfid",
  "Raspberry Pi": "microcontrollers-sbcs",
  "LoRa SX1278": "wireless-iot-rfid",
  Telemetry: "wireless-iot-rfid",
  Wearable: "components-audio-leds",
  OLED: "displays-indicators",
};

export default async function EcosystemPage() {
  const settings = await getStoreSettings();
  const whatsappUrl = `https://wa.me/${settings.whatsappNumber}`;

  return (
    <div className="bg-[#f6f7f9] text-zinc-950">
      {/* Light Editorial Header */}
      <section className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-2">
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-zinc-500">
                <Link href="/" className="hover:text-zinc-900 transition">
                  Home
                </Link>
                <span>/</span>
                <span className="font-medium text-zinc-900">Projects &amp; Maker Network</span>
              </nav>
              <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl">
                Ready-Made Projects, DIY Kits &amp; Fabrication Partners
              </h1>
              <p className="text-xs sm:text-sm leading-relaxed text-zinc-600">
                Custom IoT and robotics builds, educational DIY kits, and local NCR partner
                contacts for PCB manufacturing, 3D printing, SMD soldering, and CAD modeling.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn-accent inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Request Custom Quote
              </a>
              <Link
                href="/shop"
                className="pill-btn-light inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold"
              >
                Browse Parts
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-12">
        {/* Ready-Made Projects */}
        <section>
          <div className="mb-5">
            <h2 className="text-xl font-extrabold text-zinc-950">
              Featured Ready-Made Projects &amp; DIY Kits
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-zinc-500">
              Available as assembled demonstration systems or DIY component bundles with circuit notes.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {settings.readyProjects.map((proj) => {
              const waHref = `${whatsappUrl}?text=${encodeURIComponent(
                `Hi FuturisticIOx, I am interested in the project/DIY kit: ${proj.title}`
              )}`;
              const matchedCat =
                proj.tags.map((t) => TAG_CATEGORY_MAP[t]).find(Boolean) || "microcontrollers-sbcs";

              return (
                <div
                  key={proj.sno}
                  className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-6 transition hover:border-zinc-300 hover:shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100"
                        style={{ color: "var(--ink-accent)" }}
                      >
                        <Cpu className="h-4.5 w-4.5" aria-hidden="true" />
                      </span>
                      <span className="font-mono-tech text-[11px] font-semibold text-zinc-400">
                        PRJ-{String(proj.sno).padStart(2, "0")}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-bold text-zinc-950 leading-snug">
                      {proj.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                      {proj.description}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {proj.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono-tech text-[11px] text-zinc-700"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex items-center gap-2">
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pill-btn-accent flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Inquire Kit
                    </a>
                    <Link
                      href={`/shop?category=${matchedCat}`}
                      className="pill-btn-light inline-flex items-center justify-center gap-1 rounded-full px-3.5 py-2.5 text-xs font-semibold"
                      title="Browse related parts in catalog"
                    >
                      Parts
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Supportive Maker Partners */}
        <section>
          <div className="mb-5">
            <h2 className="text-xl font-extrabold text-zinc-950">
              Gurgaon &amp; NCR Fabrication Network
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-zinc-500">
              Vetted local contacts for PCB manufacturing, 3D printing, SMD soldering, and CAD modeling.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {settings.ecosystemPartners.map((partner, i) => {
              const icons = [Layers, Box, Wrench, Cpu];
              const Icon = icons[i % icons.length];
              return (
                <div
                  key={partner.service}
                  className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100"
                        style={{ color: "var(--ink-accent)" }}
                      >
                        <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                      </span>
                      <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-zinc-600">
                        {partner.location}
                      </span>
                    </div>
                    <h3 className="mt-4 text-sm font-bold text-zinc-950">{partner.service}</h3>
                    <p
                      className="mt-0.5 text-xs font-semibold"
                      style={{ color: "var(--ink-accent)" }}
                    >
                      {partner.partner}
                    </p>
                    <p className="mt-2 text-xs text-zinc-600 leading-relaxed">
                      {partner.description}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-zinc-100 pt-3">
                    <a
                      href={partner.href}
                      className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-bold text-zinc-900 hover:underline"
                    >
                      <Phone
                        className="h-3.5 w-3.5"
                        style={{ color: "var(--ink-accent)" }}
                        aria-hidden="true"
                      />
                      {partner.phone}
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Grounded Dark Contrast Anchor Band for YouTube / Trainings */}
        <section className="relative overflow-hidden rounded-3xl border border-white/10 p-8 studio-noise text-white">
          <div className="pointer-events-none absolute inset-y-0 right-0 w-1/3 diagonal-energy-plane opacity-40" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-2">
              <span
                className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-bold uppercase tracking-wider"
                style={{ color: "var(--accent)" }}
              >
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                FuturisticIOx Video Walkthroughs
              </span>
              <h2 className="text-2xl font-bold text-white">
                Learn Through Projects, Video Trainings &amp; Circuit Guides
              </h2>
              <p className="text-sm text-zinc-300">
                Watch hands-on tutorials, Proteus/Tinkercad simulations, and build demos across our
                two YouTube channels or read the written wiring notes.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="https://youtube.com/channel/UCEe36ha5cQOP0FS48C0igkg"
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn-accent inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
              >
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                Projects Channel
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              <a
                href="https://youtube.com/@FuturisticIOx_Trainings"
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn-outline inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
              >
                <PlayCircle className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden="true" />
                Trainings Channel
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              <Link
                href="/guides"
                className="pill-btn-outline inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
              >
                Read Written Guides
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
