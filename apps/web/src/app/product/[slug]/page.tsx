import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  MapPin,
  PackageCheck,
  ShieldAlert,
  Truck,
} from "lucide-react";
import {
  getAllProductSlugs,
  getMatchingGuidesForProduct,
  getProductDetailBySlug,
} from "@/lib/catalog";
import { formatINR } from "@/lib/format";
import { getProductDisplayMeta } from "@/lib/product-meta";
import { STORE_INFO } from "@/lib/store-info";
import { ProductDetailActions } from "@/components/ProductDetailActions";
import { ProductImage } from "@/components/ProductImage";
import { CategoryCarousel } from "@/components/CategoryCarousel";

export async function generateStaticParams() {
  const items = await getAllProductSlugs();
  return items.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getProductDetailBySlug(slug);
  if (!detail) {
    return { title: "Product Not Found" };
  }
  const { product } = detail;
  return {
    title: `${product.name} (${product.sku})`,
    description: `Buy ${product.name} [${product.sku}] at ${formatINR(product.price)} from FuturisticIOx Gurgaon. ${product.stock} units in stock. Category: ${product.category}.`,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = await getProductDetailBySlug(slug);
  if (!detail) notFound();

  const { product, related } = detail;
  const matchingGuides = await getMatchingGuidesForProduct(product, 3);
  const meta = getProductDisplayMeta(product);

  return (
    <div className="bg-[#f6f7f9] text-zinc-950">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <Link href="/" className="hover:text-zinc-950 transition">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-zinc-950 transition">
            Catalog
          </Link>
          <span>/</span>
          <Link
            href={`/shop?category=${product.categorySlug}`}
            className="hover:text-zinc-950 transition"
          >
            {product.category}
          </Link>
          <span>/</span>
          <span className="font-mono-tech font-semibold text-zinc-900">{product.sku}</span>
        </nav>

        {/* Clean White Product Showcase */}
        <div className="grid grid-cols-1 gap-8 lg:gap-10 rounded-3xl border border-zinc-200 bg-white p-5 sm:p-8 lg:grid-cols-12 lg:p-10 shadow-sm">
          {/* Gallery Box */}
          <div className="lg:col-span-6">
            <div className="relative group aspect-square overflow-hidden rounded-2xl border border-zinc-200/80 bg-zinc-50/50 p-8 flex items-center justify-center">
              <span
                className="absolute top-4 left-4 rounded-full px-3 py-1 font-mono-tech text-[10px] font-bold uppercase tracking-wider shadow-sm"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--accent-fg)",
                }}
              >
                {product.category.split("&")[0].trim()}
              </span>
              <span className="absolute top-4 right-4 rounded-full bg-white border border-zinc-200 px-3 py-1 font-mono-tech text-[11px] font-bold text-zinc-700">
                SKU {product.sku}
              </span>

              <ProductImage
                src={meta.imageSrc}
                alt={product.name}
                width={720}
                height={720}
                priority
                className="max-h-full max-w-full object-contain transition duration-300 group-hover:scale-105"
              />
            </div>
            <p className="mt-3 text-center text-[11px] text-zinc-500">
              Product images are illustrative; minor silk-screen or PCB revisions may vary.
            </p>
          </div>

          {/* Product Details & Purchase Actions */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/shop?category=${product.categorySlug}`}
                  className="rounded-full bg-zinc-100 px-3 py-1 font-mono-tech text-[11px] font-semibold text-zinc-700 hover:bg-zinc-200 transition"
                >
                  {product.category}
                </Link>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-mono-tech text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {product.stock} Units in Stock
                </span>
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl leading-snug">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-baseline justify-between gap-3 border-y border-zinc-200 py-4">
                <div className="flex items-baseline gap-2.5">
                  <span
                    className="font-mono-tech text-3xl font-extrabold"
                    style={{ color: "var(--ink-accent)" }}
                  >
                    {formatINR(product.price)}
                  </span>
                  <span className="text-xs text-zinc-500">per unit</span>
                </div>
                <span className="text-xs text-zinc-500">
                  Institutional &amp; bulk pricing on WhatsApp
                </span>
              </div>

              {product.specs.length > 0 && (
                <div>
                  <h2 className="text-[11px] font-mono-tech font-bold uppercase tracking-wider text-zinc-500">
                    Specifications
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {product.specs.map((spec) => (
                      <span
                        key={spec}
                        className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono-tech text-xs font-medium text-zinc-800"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <ProductDetailActions product={product} />
            </div>

            {/* Fulfillment Notes */}
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <MapPin
                  className="h-4 w-4 mt-0.5 shrink-0"
                  style={{ color: "var(--ink-accent)" }}
                  aria-hidden="true"
                />
                <div className="text-xs">
                  <p className="font-semibold text-zinc-900">Gurgaon-122001 Pickup</p>
                  <p className="text-zinc-500">Same-day pickup upon confirmation.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Truck
                  className="h-4 w-4 mt-0.5 shrink-0"
                  style={{ color: "var(--ink-accent)" }}
                  aria-hidden="true"
                />
                <div className="text-xs">
                  <p className="font-semibold text-zinc-900">Pan-India Courier</p>
                  <p className="text-zinc-500">Shipping &amp; packaging billed transparently.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <PackageCheck
                  className="h-4 w-4 mt-0.5 shrink-0"
                  style={{ color: "var(--ink-accent)" }}
                  aria-hidden="true"
                />
                <div className="text-xs">
                  <p className="font-semibold text-zinc-900">15-Day Defect Exchange</p>
                  <p className="text-zinc-500">Covers wrong items &amp; factory defects.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" aria-hidden="true" />
                <div className="text-xs">
                  <p className="font-semibold text-zinc-900">DIY Electronics Notice</p>
                  <p className="text-zinc-500">
                    <Link href="/return-policy" className="underline hover:text-zinc-900">
                      Read Return Policy
                    </Link>{" "}
                    before soldering.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Matching Tutorials */}
        {matchingGuides.length > 0 && (
          <section className="mt-10">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-zinc-950">
                  Related Wiring Guides &amp; Code
                </h2>
              </div>
              <Link
                href="/guides"
                className="inline-flex items-center gap-1 text-xs font-mono-tech font-semibold hover:underline"
                style={{ color: "var(--ink-accent)" }}
              >
                All guides
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              {matchingGuides.map((g) => (
                <Link
                  key={g.slug}
                  href={`/guides/${g.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-mono-tech text-zinc-500">
                      <span
                        className="inline-flex items-center gap-1.5 font-semibold"
                        style={{ color: "var(--ink-accent)" }}
                      >
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        {g.topic}
                      </span>
                      <span className="text-[11px]">{g.published}</span>
                    </div>
                    <h3 className="mt-2 line-clamp-2 text-sm font-bold text-zinc-950 group-hover:underline">
                      {g.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs text-zinc-600 leading-relaxed">
                      {g.excerpt}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-xs font-mono-tech font-semibold text-zinc-600 hover:text-zinc-950 transition"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Full Catalog ({STORE_INFO.shortBrand})
          </Link>
          <Link
            href={`/shop?category=${product.categorySlug}`}
            className="inline-flex items-center gap-1.5 text-xs font-mono-tech font-semibold hover:underline"
            style={{ color: "var(--ink-accent)" }}
          >
            Explore all {product.category}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Related Category Products Carousel */}
      {related.length > 0 && (
        <section className="border-t border-zinc-200 bg-white py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <CategoryCarousel
              title={`More in ${product.category}`}
              categorySlug={product.categorySlug}
              products={related}
            />
          </div>
        </section>
      )}
    </div>
  );
}
