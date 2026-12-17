"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  AlertCircle,
  BookOpen,
  ClipboardList,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Store,
  X,
} from "lucide-react";
import { api } from "@convex/_generated/api";
import type { AdminUserProfile } from "@futuristiciox/shared/types";
import { useRevalidation } from "./RevalidationContext";
import { CommandPalette } from "./CommandPalette";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/orders", label: "Orders & Quotes", icon: ClipboardList },
  { href: "/products", label: "Products & Stock", icon: Package },
  { href: "/categories", label: "Categories & Hero", icon: FolderTree },
  { href: "/guides", label: "Guides & Posts", icon: BookOpen },
  { href: "/storefront", label: "Storefront Content", icon: Store },
  { href: "/settings", label: "Team & Security", icon: Settings },
] as const;

export function AdminShell({
  me,
  storefrontUrl,
  children,
}: {
  me: AdminUserProfile;
  storefrontUrl: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { signOut } = useAuthActions();
  const { pendingEdits, isRevalidating, revalidateStorefront } =
    useRevalidation();
  const badges = useQuery(api.admin.getNavBadges, {});

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  function renderBadge(href: string, active: boolean) {
    if (!badges) return null;
    if (href === "/orders" && badges.pendingOrders > 0) {
      return (
        <span
          className={`ml-auto rounded-full px-2 py-0.5 font-mono-tech text-[10px] font-bold ${
            active ? "bg-white/20 text-white" : "bg-[#c81e4a]/10 text-[#9f1239]"
          }`}
        >
          {badges.pendingOrders}
        </span>
      );
    }
    if (href === "/products" && badges.lowStock > 0) {
      return (
        <span
          className={`ml-auto rounded-full px-2 py-0.5 font-mono-tech text-[10px] font-bold ${
            active ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800"
          }`}
        >
          {badges.lowStock}
        </span>
      );
    }
    return null;
  }

  const navContent = (
    <nav aria-label="Admin sections" className="flex flex-1 flex-col gap-1 p-3">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileNavOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-zinc-900 text-white"
                : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
            {renderBadge(item.href, active)}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#f6f7f9] text-zinc-950">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-200 bg-white lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-zinc-200 px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="text-lg font-black tracking-tight text-[#c81e4a]">
              F/X
            </span>
            <span className="h-4 w-px bg-zinc-200" />
            <span className="flex flex-col leading-none">
              <span className="text-sm font-bold text-zinc-950">
                FuturisticIOx
              </span>
              <span className="mt-0.5 font-mono-tech text-[10px] tracking-[0.14em] text-zinc-500">
                ADMIN CONSOLE
              </span>
            </span>
          </Link>
        </div>

        {navContent}

        <div className="border-t border-zinc-200 p-4">
          <div className="flex items-center gap-2.5 rounded-lg bg-zinc-50 px-3 py-2.5">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-[#c81e4a]"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-zinc-950">
                {me.displayName}
              </p>
              <p className="font-mono-tech text-[11px] uppercase text-zinc-500">
                {me.role} · @{me.username ?? "staff"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-950 disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-zinc-200 px-5">
              <span className="text-sm font-bold text-zinc-950">
                FuturisticIOx Admin
              </span>
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {navContent}
            <div className="border-t border-zinc-200 p-4">
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-700"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg border border-zinc-200 p-2 text-zinc-700 hover:bg-zinc-50 lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex w-full max-w-sm items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-500 transition hover:border-zinc-300 hover:bg-white hover:text-zinc-800"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  Jump to SKU, order, or section...
                </span>
              </span>
              <kbd className="hidden rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold text-zinc-500 sm:inline">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href={storefrontUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950"
            >
              <span className="hidden sm:inline">View Storefront</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => revalidateStorefront()}
              disabled={isRevalidating}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                pendingEdits > 0
                  ? "bg-[#c81e4a] text-white hover:bg-[#b1173f]"
                  : "border border-zinc-200 bg-zinc-900 text-white hover:bg-zinc-800"
              }`}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRevalidating ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>
                {isRevalidating
                  ? "Publishing..."
                  : pendingEdits > 0
                    ? `Publish (${pendingEdits})`
                    : "Publish Cache"}
              </span>
            </button>
          </div>
        </header>

        {pendingEdits > 0 && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-950 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-medium">
                <AlertCircle className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                {pendingEdits} unpublished catalog/content edit
                {pendingEdits === 1 ? "" : "s"} in Convex. Revalidate storefront
                cache to push changes live.
              </span>
              <button
                type="button"
                disabled={isRevalidating}
                onClick={() => revalidateStorefront()}
                className="font-semibold text-[#9f1239] underline hover:no-underline"
              >
                Publish now
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
      />
    </div>
  );
}
