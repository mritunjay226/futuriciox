import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Factory,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import {
  getAllPostSummaries,
  getHomeData,
} from "@/lib/catalog";
import { getCategoryIcon } from "@/lib/category-icons";
import { getProductDisplayMeta } from "@/lib/product-meta";
import { STORE_INFO } from "@/lib/store-info";
import { DEPARTMENT_SLUGS } from "@futuristiciox/shared/constants";
import { HeroShowcase } from "@/components/HeroShowcase";
import { CatalogExplorer } from "@/components/CatalogExplorer";
import { ProductImage } from "@/components/ProductImage";

const SUPPORTED_PLATFORMS = [
  { label: "Arduino", query: "Arduino" },
  { label: "Raspberry Pi", query: "Raspberry Pi" },
  { label: "ESP32", query: "ESP32" },
  { label: "STM32", query: "STM32" },
  { label: "LoRa / RF", query: "LoRa" },
  { label: "Industrial PLC", query: "PLC" },
] as const;

export default async function HomePage() {
  const [homeData, allPosts] = await Promise.all([
    getHomeData(),
    getAllPostSummaries(),
  ]);
  const { totalProducts, categories, departmentSamples, spotlights } = homeData;
  const recentGuides = allPosts.slice(0, 4);

  const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));
  const sampleBySlug = new Map(departmentSamples.map((s) => [s.slug, s.sampleProduct]));
  const departments = DEPARTMENT_SLUGS.map((slug) => {
    const cat = categoryBySlug.get(slug);
    if (!cat) return null;
    const sample = sampleBySlug.get(slug) ?? null;
    const thumb = sample ? getProductDisplayMeta(sample).imageSrc : "";
    return { cat, thumb, sampleName: sample?.name ?? cat.name };
  }).filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <div>
      {/* Dark Studio Flagship Hardware Hero */}
      <HeroShowcase totalProducts={totalProducts} spotlights={spotlights} />

      {/* Light Trust & Fulfillment Strip (verified STORE_INFO facts, zero stat duplication) */}
      <section
        aria-label="Store trust and fulfillment guarantees"
        className="border-b border-zinc-200 bg-white"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-5 py-7 sm:grid-cols-2 lg:grid-cols-4 sm:px-8 lg:px-12">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="h-5 w-5 shrink-0 mt-0.5"
              style={{ color: "var(--ink-accent)" }}
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-semibold text-zinc-950">Verified Gurgaon Stock</h2>
              <p className="text-xs text-zinc-600">
                Real inventory across {categories.length} hardware categories at {STORE_INFO.location}.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="h-5 w-5 shrink-0 mt-0.5"
              style={{ color: "var(--ink-accent)" }}
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-semibold text-zinc-950">
                Engineering-Led Curation
              </h2>
              <p className="text-xs text-zinc-600">
                Curated by {STORE_INFO.founder.name}, ex-Maruti Suzuki PLC &amp; embedded engineer.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Factory
              className="h-5 w-5 shrink-0 mt-0.5"
              style={{ color: "var(--ink-accent)" }}
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-semibold text-zinc-950">
                Instant BOM &amp; TSV Quotes
              </h2>
              <p className="text-xs text-zinc-600">
                Shareable cart links, Excel TSV export &amp; printable GST-ready quotes.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MessageCircle
              className="h-5 w-5 shrink-0 mt-0.5"
              style={{ color: "var(--ink-accent)" }}
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-semibold text-zinc-950">
                Pickup &amp; Pan-India Courier
              </h2>
              <p className="text-xs text-zinc-600">
                Same-day local collection in Gurgaon or tracked courier delivery nationwide.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Visual "Shop by Department" Category Grid */}
      <section
        aria-labelledby="departments-heading"
        className="border-b border-zinc-200 bg-white py-12"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p
                className="text-xs font-mono-tech font-semibold uppercase tracking-wider"
                style={{ color: "var(--ink-accent)" }}
              >
                Hardware Departments
              </p>
              <h2
                id="departments-heading"
                className="mt-1 text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl"
              >
                Shop by Department
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-mono-tech font-semibold transition hover:underline"
              style={{ color: "var(--ink-accent)" }}
            >
              View all {categories.length} categories
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3.5 sm:gap-4 md:grid-cols-4">
            {departments.map(({ cat, thumb, sampleName }) => {
              const Icon = getCategoryIcon(cat.slug);
              return (
                <Link
                  key={cat.slug}
                  href={`/shop?category=${cat.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-[#fafafa] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:bg-white hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200/80 bg-white p-1.5">
                      <ProductImage
                        src={thumb}
                        alt={sampleName}
                        width={56}
                        height={56}
                        className="max-h-full max-w-full object-contain transition duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700">
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span className="rounded-full bg-zinc-200/75 px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-zinc-700">
                        {cat.count} SKUs
                      </span>
                    </div>
                  </div>

                  <div className="mt-4">
                    <h3 className="text-sm font-bold leading-snug text-zinc-950 group-hover:underline">
                      {cat.name}
                    </h3>
                    <p className="mt-1 line-clamp-1 text-xs text-zinc-600">
                      {cat.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Curated Storefront Rows (3 clean carousels, full filter toolbar stays on /shop) */}
      <Suspense
        fallback={
          <section className="bg-[#f6f7f9] py-12">
            <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-80 animate-pulse rounded-2xl bg-white" />
              ))}
            </div>
          </section>
        }
      >
        <CatalogExplorer
          previewMode
          categories={categories}
          totalProducts={totalProducts}
          curatedHome={{
            flagship: homeData.flagship,
            mcusAndSensors: homeData.mcusAndSensors,
            industrialAndRobotics: homeData.industrialAndRobotics,
          }}
        />
      </Suspense>

      {/* Subtle Supported Platforms / Ecosystem Strip */}
      <section
        aria-label="Supported hardware platforms"
        className="border-b border-zinc-200 bg-white py-5"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: "var(--ink-accent)" }}
              aria-hidden="true"
            />
            <span className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-500">
              Supported Platforms
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {SUPPORTED_PLATFORMS.map((platform) => (
              <Link
                key={platform.label}
                href={`/shop?q=${encodeURIComponent(platform.query)}`}
                className="inline-flex min-h-[40px] items-center rounded-full border border-zinc-200 bg-zinc-50 px-4 py-1.5 font-mono-tech text-xs font-semibold text-zinc-700 transition hover:border-zinc-400 hover:bg-white hover:text-zinc-950"
              >
                {platform.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Clean Light Technical Guides & Pinout Library */}
      <section className="bg-white py-14">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p
                className="text-xs font-mono-tech font-semibold uppercase tracking-wider"
                style={{ color: "var(--ink-accent)" }}
              >
                Wiring Notes &amp; Code
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl">
                Latest Wiring Guides &amp; Troubleshooting
              </h2>
            </div>
            <Link
              href="/guides"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-mono-tech font-semibold transition hover:underline"
              style={{ color: "var(--ink-accent)" }}
            >
              Read all {allPosts.length} tutorials
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {recentGuides.map((post) => (
              <Link
                key={post.slug}
                href={`/guides/${post.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md"
              >
                <div className="aspect-video w-full overflow-hidden bg-zinc-100">
                  {post.thumbnail ? (
                    <Image
                      src={post.thumbnail}
                      alt={post.title}
                      width={480}
                      height={270}
                      unoptimized
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full items-center justify-center bg-zinc-100"
                      style={{ color: "var(--ink-accent)" }}
                    >
                      <BookOpen className="h-8 w-8" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between text-[11px] font-mono-tech text-zinc-500">
                    <span className="rounded bg-zinc-100 px-2 py-0.5 font-semibold text-zinc-800">
                      {post.topic}
                    </span>
                    <span>{post.published}</span>
                  </div>
                  <h3 className="mt-2.5 line-clamp-2 text-sm font-bold text-zinc-950 group-hover:underline">
                    {post.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-zinc-600">
                    {post.excerpt}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Dark Anchor Band before Footer for Light/Dark Visual Balance */}
      <section className="bg-white pb-8 sm:pb-14 px-5 sm:px-8 lg:px-12">
        <div
          className="mx-auto max-w-7xl relative overflow-hidden rounded-3xl border border-white/10 px-6 py-8 sm:py-10 sm:px-10 lg:flex lg:items-center lg:justify-between lg:gap-10 studio-noise text-white"
        >
          <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 diagonal-energy-plane opacity-55" />
          <div className="relative max-w-2xl space-y-2.5">
            <p
              className="font-mono-tech text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--accent)" }}
            >
              Gurgaon &amp; NCR Fabrication Partners
            </p>
            <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              Custom PCB Fabrication, 3D Enclosures &amp; Ready DIY Kits
            </h2>
            <p className="text-sm leading-relaxed text-zinc-300">
              Need single/multi-layer PCBs, PLA/ABS 3D prints, SMD soldering, or assembled college
              &amp; industrial automation builds? Connect directly with our NCR maker network.
            </p>
          </div>
          <div className="relative mt-6 flex flex-wrap gap-3 lg:mt-0 lg:shrink-0">
            <Link
              href="/ecosystem"
              className="pill-btn-accent inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-wider"
            >
              Explore Projects &amp; Partners
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/about"
              className="pill-btn-outline inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-wider"
            >
              About Founder
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
