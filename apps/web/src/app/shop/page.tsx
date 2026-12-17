import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { FileSpreadsheet, MessageCircle } from "lucide-react";
import { getCategories } from "@/lib/catalog";
import { STORE_INFO } from "@/lib/store-info";
import { CatalogExplorer } from "@/components/CatalogExplorer";

export const metadata: Metadata = {
  title: "Shop All 1,314+ Electronic & Automation Components",
  description:
    "Browse and filter FuturisticIOx inventory by category, voltage, price, or SKU. Build a BOM, export Excel TSV quotations, or order via WhatsApp.",
};

export default async function ShopPage() {
  const categories = await getCategories();
  const totalProducts = categories.reduce((sum, c) => sum + c.count, 0);
  const totalCategories = categories.length;

  return (
    <div>
      {/* Clean Light Retail Header */}
      <section className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-zinc-500">
                <Link href="/" className="hover:text-zinc-900 transition">
                  Home
                </Link>
                <span>/</span>
                <span className="font-medium text-zinc-900">Hardware Catalog</span>
              </nav>
              <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl">
                Electronics &amp; Automation Catalog
              </h1>
              <p className="text-xs sm:text-sm text-zinc-600 max-w-2xl">
                {totalProducts.toLocaleString("en-IN")} stocked parts across {totalCategories}{" "}
                categories in Gurgaon-122001. Export BOM quotations or dispatch directly via WhatsApp.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/checkout"
                className="pill-btn-accent inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                BOM Checkout &amp; Invoice
              </Link>
              <a
                href={STORE_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn-light inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold"
              >
                <MessageCircle
                  className="h-3.5 w-3.5"
                  style={{ color: "var(--ink-accent)" }}
                  aria-hidden="true"
                />
                Bulk Quote
              </a>
            </div>
          </div>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="bg-[#f6f7f9] py-12">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-80 animate-pulse rounded-2xl bg-white" />
              ))}
            </div>
          </div>
        }
      >
        <CatalogExplorer categories={categories} totalProducts={totalProducts} />
      </Suspense>
    </div>
  );
}
