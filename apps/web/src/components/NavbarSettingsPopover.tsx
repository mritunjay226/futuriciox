"use client";

import { useEffect, useRef, useState } from "react";
import { Check, SlidersHorizontal } from "lucide-react";
import { useCart } from "./CartContext";
import {
  useHeroVariant,
  useStudioTheme,
  type HeroVariant,
  type StudioTheme,
} from "./ThemeContext";

const STUDIO_THEMES: { id: StudioTheme; label: string; color: string }[] = [
  { id: "crimson", label: "Noir Pink", color: "#f42b5b" },
  { id: "vermilion", label: "Vermilion", color: "#FF3B00" },
  { id: "emerald", label: "PCB Emerald", color: "#00E58B" },
  { id: "cyan", label: "Oscilloscope Cyan", color: "#06B6D4" },
];

const HERO_MODES: { id: HeroVariant; label: string; sub: string }[] = [
  { id: "v2", label: "Flagship V2", sub: "Shaders + Split Grid" },
  { id: "v1", label: "Classic V1", sub: "Original Halo Hero" },
];

export function NavbarSettingsPopover({
  variant = "v2",
}: {
  variant?: "v2" | "v1";
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { theme, setTheme } = useStudioTheme();
  const [heroVariant, setHeroVariant] = useHeroVariant();
  const { showToast } = useCart();

  const activeColor =
    STUDIO_THEMES.find((t) => t.id === theme)?.color ?? "#FF3B00";

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const isV1 = variant === "v1";

  return (
    <div ref={containerRef} className="relative flex items-stretch">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Open theme and hero layout settings"
        title="Theme & Hero Layout"
        className={
          isV1
            ? "inline-flex items-center gap-2 min-h-[40px] px-3 py-1.5 rounded-full border border-white/15 bg-white/[0.04] hover:border-white/35 text-xs font-semibold text-white transition-all"
            : "flex items-center gap-2 border-l border-white/[0.14] px-3 sm:px-4 text-zinc-300 transition-colors hover:bg-white/[0.05] hover:text-white"
        }
      >
        <span
          className={`h-2.5 w-2.5 shrink-0 ${isV1 ? "rounded-full" : ""}`}
          style={{ backgroundColor: activeColor }}
          aria-hidden="true"
        />
        <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden xl:inline font-mono-tech text-[10px] font-medium tracking-[0.08em]">
          {heroVariant === "v2" ? "V2" : "V1"}
        </span>
      </button>

      {open && (
        <div
          role="region"
          aria-label="Display and hero settings"
          className={`absolute right-0 top-full z-50 w-[268px] border border-white/[0.22] bg-[#0c0c0e]/[0.98] p-4 text-white backdrop-blur-xl shadow-[0_24px_56px_rgba(0,0,0,0.85)] ${
            isV1 ? "mt-2 rounded-2xl" : "mt-px"
          }`}
        >
          {/* Theme Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between font-mono-tech text-[10px] tracking-[0.1em] text-[#71717a]">
              <span>STUDIO THEME</span>
              <span style={{ color: activeColor }}>
                {STUDIO_THEMES.find((t) => t.id === theme)?.label.toUpperCase()}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {STUDIO_THEMES.map((t) => {
                const active = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTheme(t.id);
                      showToast(`Theme: ${t.label}`);
                    }}
                    aria-pressed={active}
                    className={`flex items-center justify-between border px-3 py-2 text-left transition-colors ${
                      isV1 ? "rounded-lg" : ""
                    } ${
                      active
                        ? "border-white/40 bg-white/[0.08] text-white"
                        : "border-white/[0.12] bg-[#121216] text-zinc-300 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`h-3 w-3 shrink-0 ${
                          isV1 ? "rounded-full" : ""
                        }`}
                        style={{ backgroundColor: t.color }}
                      />
                      <span className="font-mono-tech text-[11px] font-medium">
                        {t.label}
                      </span>
                    </span>
                    {active && (
                      <Check
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: t.color }}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="my-3.5 border-t border-white/[0.12]" />

          {/* Hero & Navbar Variant Switch */}
          <div className="space-y-2">
            <div className="flex items-center justify-between font-mono-tech text-[10px] tracking-[0.1em] text-[#71717a]">
              <span>HERO &amp; NAV MODE</span>
              <span className="text-zinc-300">
                {heroVariant.toUpperCase()}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {HERO_MODES.map((m) => {
                const active = heroVariant === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setHeroVariant(m.id);
                      setOpen(false);
                      showToast(
                        m.id === "v1"
                          ? "Switched to Classic V1 Layout"
                          : "Switched to Flagship V2 Layout"
                      );
                    }}
                    aria-pressed={active}
                    className={`flex flex-col gap-0.5 border px-2.5 py-2 text-left transition-colors ${
                      isV1 ? "rounded-lg" : ""
                    } ${
                      active
                        ? "text-[#0c0c0e]"
                        : "border-white/[0.14] bg-[#121216] text-zinc-300 hover:border-white/35 hover:text-white"
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: activeColor,
                            borderColor: activeColor,
                          }
                        : undefined
                    }
                  >
                    <span className="font-mono-tech text-[11px] font-bold leading-tight">
                      {m.label}
                    </span>
                    <span
                      className={`font-mono-tech text-[9px] leading-tight ${
                        active ? "text-[#0c0c0e]/80" : "text-[#71717a]"
                      }`}
                    >
                      {m.sub}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
