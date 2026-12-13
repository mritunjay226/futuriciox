import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Briefcase,
  Code2,
  Cpu,
  ExternalLink,
  Factory,
  MapPin,
  MessageCircle,
  Radio,
  Wrench,
} from "lucide-react";
import { STORE_INFO } from "@/lib/store-info";

export const metadata: Metadata = {
  title: "About FuturisticIOx & Founder Govind Singh Rathore",
  description:
    "Founded in Gurgaon-122001 by Govind Singh Rathore (9+ years in Industrial Automation at Maruti Suzuki Manesar & IoT Systems).",
};

const CAPABILITIES = [
  {
    icon: Cpu,
    title: "Embedded Firmware & MCUs",
    detail: "Arduino, ESP32, ESP8266 NodeMCU & STM32 Firmware (C/C++, Arduino IDE)",
  },
  {
    icon: Code2,
    title: "Edge AI & Linux SBCs",
    detail: "Raspberry Pi Linux Systems, CSI Cameras, Hailo AI, Python & Computer Vision",
  },
  {
    icon: Factory,
    title: "Industrial PLC & Robotics",
    detail: "Mitsubishi PLC, GOT-HMI, CC-Link & Yaskawa Industrial Automation Systems",
  },
  {
    icon: Radio,
    title: "Long-Range RF & Telemetry",
    detail: "LoRa SX1278, 4G LTE / GSM, RF 433/868MHz & UHF Rain RFID Gateways",
  },
  {
    icon: Briefcase,
    title: "Cloud & Local IoT Control",
    detail: "Smart Home & Industrial IoT Controllers (AWS, Firebase, Google Sheets, Local WiFi)",
  },
  {
    icon: Wrench,
    title: "CAD, Simulation & PCB",
    detail: "Proteus & Tinkercad Simulation, Fritzing Schematics & Custom PCB Prototyping",
  },
];

export default function AboutPage() {
  const { founder } = STORE_INFO;

  return (
    <div className="bg-[#f6f7f9] text-zinc-950">
      {/* Clean Editorial Header */}
      <section className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-xs text-zinc-500">
            <Link href="/" className="hover:text-zinc-900 transition">
              Home
            </Link>
            <span>/</span>
            <span className="font-medium text-zinc-900">About</span>
          </nav>

          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono-tech font-medium text-zinc-500">
                <MapPin className="h-3.5 w-3.5" style={{ color: "var(--ink-accent)" }} aria-hidden="true" />
                {STORE_INFO.location} · From {founder.hometown}
              </span>
              <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl">
                {founder.name}
              </h1>
              <p className="text-sm font-mono-tech font-semibold" style={{ color: "var(--ink-accent)" }}>
                {founder.role} · FuturisticIOx ({STORE_INFO.shortBrand})
              </p>
              <p className="text-sm leading-relaxed text-zinc-600">
                {founder.education}. Over 9 years of practical work spanning automotive plant
                automation, PLC/HMI systems, robotics, and embedded IoT engineering.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <a
                href={STORE_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn-accent inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Consult on WhatsApp
              </a>
              <a
                href={founder.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn-light inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold"
              >
                <ExternalLink className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                LinkedIn
              </a>
              <a
                href={founder.github}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn-light inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold"
              >
                <Code2 className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                GitHub
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        {/* Experience Cards */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-7 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Factory className="h-5 w-5" style={{ color: "var(--ink-accent)" }} aria-hidden="true" />
                <h2 className="text-base font-bold text-zinc-950">Industrial Automation Background</h2>
              </div>
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-zinc-600">
                6 YEARS
              </span>
            </div>
            <p className="text-xs font-mono-tech font-semibold uppercase tracking-wider text-zinc-500">
              Maruti Suzuki India Ltd · Manesar
            </p>
            <p className="text-sm leading-relaxed text-zinc-600">
              {founder.previousRole}. Worked on preventive and corrective breakdown maintenance,
              industrial control wiring, and plant production reliability.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-7 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Cpu className="h-5 w-5" style={{ color: "var(--ink-accent)" }} aria-hidden="true" />
                <h2 className="text-base font-bold text-zinc-950">FuturisticIOx Hardware &amp; IoT</h2>
              </div>
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-zinc-600">
                3+ YEARS
              </span>
            </div>
            <p className="text-xs font-mono-tech font-semibold uppercase tracking-wider text-zinc-500">
              Gurgaon - 122001, Haryana
            </p>
            <p className="text-sm leading-relaxed text-zinc-600">
              {founder.currentRole}. Supplying stocked components and building custom IoT controllers
              and automation test rigs.
            </p>
          </div>
        </section>

        {/* Capabilities Grid */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5" style={{ color: "var(--ink-accent)" }} aria-hidden="true" />
              <h2 className="text-lg font-extrabold text-zinc-950">
                Technical Capabilities &amp; Stack
              </h2>
            </div>
            <Link
              href="/ecosystem"
              className="inline-flex items-center gap-1 font-mono-tech text-xs font-semibold hover:underline"
              style={{ color: "var(--ink-accent)" }}
            >
              Projects &amp; Maker Network
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <Icon
                      className="h-4 w-4 shrink-0"
                      style={{ color: "var(--ink-accent)" }}
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-bold text-zinc-950">{cap.title}</h3>
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-600">{cap.detail}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-6">
            <p className="text-xs sm:text-sm text-zinc-600">
              Available for component procurement, industrial IoT consulting, and academic lab setup.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/shop"
                className="pill-btn-light rounded-full px-5 py-2.5 text-xs font-semibold"
              >
                Browse Catalog
              </Link>
              <Link
                href="/contact"
                className="pill-btn-accent rounded-full px-5 py-2.5 text-xs font-bold"
              >
                Get in Touch →
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
