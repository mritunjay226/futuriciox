import type { Metadata } from "next";
import Link from "next/link";
import {
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import { STORE_INFO } from "@/lib/store-info";
import { ContactFormClient } from "@/components/ContactFormClient";

export const metadata: Metadata = {
  title: "Contact FuturisticIOx Gurgaon",
  description:
    "Reach FuturisticIOx Gurgaon-122001 by phone (+91 88600 55120), WhatsApp, email, Telegram, or Google Maps.",
};

export default function ContactPage() {
  return (
    <div className="bg-[#f6f7f9] text-zinc-950">
      <section className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-2.5 flex items-center gap-2 text-xs text-zinc-500">
            <Link href="/" className="hover:text-zinc-900 transition">
              Home
            </Link>
            <span>/</span>
            <span className="font-medium text-zinc-900">Contact</span>
          </nav>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl">
            Contact FuturisticIOx ({STORE_INFO.shortBrand})
          </h1>
          <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-zinc-600">
            Located in {STORE_INFO.location}. Reach out for immediate stock checks, local workshop
            pickup, institutional BOM quotes, or custom automation builds.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-5 shadow-xs">
              <div className="flex items-start gap-3.5">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-100"
                  style={{ color: "var(--ink-accent)" }}
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-mono-tech uppercase text-zinc-500">Phone</p>
                  <a
                    href={STORE_INFO.phoneHref}
                    className="font-mono-tech text-base font-bold text-zinc-950 hover:underline"
                  >
                    {STORE_INFO.phoneDisplay}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-100"
                  style={{ color: "var(--ink-accent)" }}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-mono-tech uppercase text-zinc-500">WhatsApp Orders</p>
                  <a
                    href={STORE_INFO.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-semibold hover:underline"
                    style={{ color: "var(--ink-accent)" }}
                  >
                    Chat on WhatsApp ({STORE_INFO.phoneDisplay})
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-100"
                  style={{ color: "var(--ink-accent)" }}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-mono-tech uppercase text-zinc-500">Email</p>
                  <a
                    href={`mailto:${STORE_INFO.email}`}
                    className="text-sm font-semibold text-zinc-900 hover:underline"
                  >
                    {STORE_INFO.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-100"
                  style={{ color: "var(--ink-accent)" }}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-mono-tech uppercase text-zinc-500">Telegram</p>
                  <div className="flex flex-wrap gap-3 text-sm font-semibold text-zinc-800">
                    <a
                      href={STORE_INFO.telegramDirect}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      Direct Message
                    </a>
                    <span className="text-zinc-300">·</span>
                    <a
                      href={STORE_INFO.telegramGroup}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      Telegram Group
                    </a>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-100"
                  style={{ color: "var(--ink-accent)" }}
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-mono-tech uppercase text-zinc-500">
                    Workshop Location
                  </p>
                  <p className="text-sm font-semibold text-zinc-900">{STORE_INFO.location}</p>
                  <a
                    href={STORE_INFO.googleMaps}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                    style={{ color: "var(--ink-accent)" }}
                  >
                    Open in Google Maps
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
              <h2 className="text-[11px] font-mono-tech font-bold uppercase tracking-widest text-zinc-500">
                Official Channels
              </h2>
              <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {STORE_INFO.socials.map((s) => (
                  <li key={s.label}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-800 hover:border-zinc-300 hover:bg-zinc-100 transition"
                    >
                      <span>{s.label}</span>
                      <ExternalLink className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-7">
            <ContactFormClient />
          </div>
        </div>
      </div>
    </div>
  );
}
