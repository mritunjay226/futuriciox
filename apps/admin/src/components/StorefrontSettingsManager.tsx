"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { Plus, Trash2 } from "lucide-react";
import { api } from "@convex/_generated/api";
import { STORE_INFO } from "@futuristiciox/shared/store-info";
import type {
  EcosystemPartnerItem,
  ReadyProjectItem,
  StoreSettings,
} from "@futuristiciox/shared/types";
import { useRevalidation } from "./RevalidationContext";

function StorefrontSettingsForm({ initial }: { initial: StoreSettings }) {
  const saveSettings = useMutation(api.admin.saveStoreSettings);
  const { markCatalogChanged, notify } = useRevalidation();

  const [announcementEnabled, setAnnouncementEnabled] = useState(
    initial.announcementEnabled
  );
  const [announcementText, setAnnouncementText] = useState(
    initial.announcementText
  );
  const [announcementHref, setAnnouncementHref] = useState(
    initial.announcementHref ?? ""
  );
  const [whatsappNumber, setWhatsappNumber] = useState(initial.whatsappNumber);
  const [phoneDisplay, setPhoneDisplay] = useState(initial.phoneDisplay);
  const [email, setEmail] = useState(initial.email);
  const [location, setLocation] = useState(initial.location);
  const [projects, setProjects] = useState<ReadyProjectItem[]>(
    initial.readyProjects
  );
  const [partners, setPartners] = useState<EcosystemPartnerItem[]>(
    initial.ecosystemPartners
  );
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings({
        announcementEnabled,
        announcementText,
        announcementHref: announcementHref.trim() || undefined,
        whatsappNumber,
        phoneDisplay,
        email,
        location,
        readyProjects: projects,
        ecosystemPartners: partners,
      });
      markCatalogChanged(
        "Storefront settings saved. Publish cache to apply on storefront."
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to save storefront settings.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Storefront Content &amp; Ecosystem
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Edit announcement bar, contact desk details, DIY project kits, and
            NCR fabrication partners.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#c81e4a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b1173f] disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Storefront Content"}
        </button>
      </div>

      {/* Announcement Bar */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-zinc-950">
              Top Announcement Banner
            </h2>
            <p className="text-xs text-zinc-500">
              Optional slim banner above the storefront navbar.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-zinc-800">
            <input
              type="checkbox"
              checked={announcementEnabled}
              onChange={(e) => setAnnouncementEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#c81e4a]"
            />
            <span>Enabled</span>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-zinc-800">
              Banner Text
            </label>
            <input
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              placeholder="Same-day Gurgaon dispatch & bulk university lab quotes available."
              className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-800">
              Optional Link Path
            </label>
            <input
              value={announcementHref}
              onChange={(e) => setAnnouncementHref(e.target.value)}
              placeholder="/shop"
              className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
            />
          </div>
        </div>
      </section>

      {/* Contact & Location */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <h2 className="text-sm font-bold text-zinc-950">
          Storefront Desk &amp; Contact Details
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-800">
              WhatsApp Number (digits)
            </label>
            <input
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-800">
              Display Phone
            </label>
            <input
              value={phoneDisplay}
              onChange={(e) => setPhoneDisplay(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-800">
              Support Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-800">
              Location Label
            </label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
            />
          </div>
        </div>
      </section>

      {/* Ready-Made Projects */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-950">
            Ready-Made Projects &amp; DIY Kits ({projects.length})
          </h2>
          <button
            type="button"
            onClick={() =>
              setProjects((prev) => [
                ...prev,
                {
                  sno: prev.length + 1,
                  title: "New DIY Kit",
                  description: "",
                  tags: ["ESP32", "IoT"],
                },
              ])
            }
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Project
          </button>
        </div>

        <div className="space-y-3">
          {projects.map((proj, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <input
                  value={proj.title}
                  onChange={(e) =>
                    setProjects((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, title: e.target.value } : p
                      )
                    )
                  }
                  placeholder="Project title"
                  className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-semibold"
                />
                <button
                  type="button"
                  aria-label={`Remove project ${proj.title}`}
                  onClick={() =>
                    setProjects((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="rounded-lg border border-zinc-200 bg-white p-2 text-zinc-500 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <input
                  value={proj.description}
                  onChange={(e) =>
                    setProjects((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, description: e.target.value } : p
                      )
                    )
                  }
                  placeholder="Short description"
                  className="md:col-span-2 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  value={proj.tags.join(", ")}
                  onChange={(e) =>
                    setProjects((prev) =>
                      prev.map((p, i) =>
                        i === idx
                          ? {
                              ...p,
                              tags: e.target.value
                                .split(",")
                                .map((t) => t.trim())
                                .filter(Boolean),
                            }
                          : p
                      )
                    )
                  }
                  placeholder="Tags (comma-separated)"
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-mono-tech text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* NCR Fabrication Partners */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-950">
            NCR Fabrication Partners ({partners.length})
          </h2>
          <button
            type="button"
            onClick={() =>
              setPartners((prev) => [
                ...prev,
                {
                  service: "New Fabrication Service",
                  partner: "",
                  location: "Gurgaon",
                  phone: "",
                  href: "tel:",
                  description: "",
                },
              ])
            }
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Partner
          </button>
        </div>

        <div className="space-y-3">
          {partners.map((partner, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-3"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <input
                  value={partner.service}
                  onChange={(e) =>
                    setPartners((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, service: e.target.value } : p
                      )
                    )
                  }
                  placeholder="Service"
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold"
                />
                <input
                  value={partner.partner}
                  onChange={(e) =>
                    setPartners((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, partner: e.target.value } : p
                      )
                    )
                  }
                  placeholder="Partner Name"
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  value={partner.location}
                  onChange={(e) =>
                    setPartners((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, location: e.target.value } : p
                      )
                    )
                  }
                  placeholder="City"
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs"
                />
                <div className="flex items-center gap-2">
                  <input
                    value={partner.phone}
                    onChange={(e) => {
                      const val = e.target.value;
                      const digits = val.replace(/[^\d+]/g, "");
                      setPartners((prev) =>
                        prev.map((p, i) =>
                          i === idx
                            ? { ...p, phone: val, href: `tel:${digits}` }
                            : p
                        )
                      );
                    }}
                    placeholder="+91 ..."
                    className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-mono-tech text-xs"
                  />
                  <button
                    type="button"
                    aria-label={`Remove partner ${partner.partner}`}
                    onClick={() =>
                      setPartners((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded-lg border border-zinc-200 bg-white p-2 text-zinc-500 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <input
                value={partner.description}
                onChange={(e) =>
                  setPartners((prev) =>
                    prev.map((p, i) =>
                      i === idx ? { ...p, description: e.target.value } : p
                    )
                  )
                }
                placeholder="Partner capability description"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      </section>
    </form>
  );
}

export function StorefrontSettingsManager() {
  const saved = useQuery(api.admin.getStoreSettingsAdmin, {});

  if (saved === undefined) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-zinc-200" />
        <div className="h-44 animate-pulse rounded-xl border border-zinc-200 bg-white" />
        <div className="h-64 animate-pulse rounded-xl border border-zinc-200 bg-white" />
      </div>
    );
  }

  const initial: StoreSettings = {
    announcementEnabled: saved?.announcementEnabled ?? false,
    announcementText: saved?.announcementText ?? "",
    announcementHref: saved?.announcementHref ?? "",
    whatsappNumber: saved?.whatsappNumber || STORE_INFO.whatsappNumber,
    phoneDisplay: saved?.phoneDisplay || STORE_INFO.phoneDisplay,
    email: saved?.email || STORE_INFO.email,
    location: saved?.location || STORE_INFO.location,
    readyProjects: saved?.readyProjects.length
      ? saved.readyProjects
      : STORE_INFO.readyProjects.map((p) => ({
          sno: p.sno,
          title: p.title,
          description: p.description,
          tags: [...p.tags],
        })),
    ecosystemPartners: saved?.ecosystemPartners.length
      ? saved.ecosystemPartners
      : STORE_INFO.ecosystemPartners.map((p) => ({ ...p })),
  };

  return (
    <StorefrontSettingsForm
      key={String(saved?.updatedAt ?? "default")}
      initial={initial}
    />
  );
}
