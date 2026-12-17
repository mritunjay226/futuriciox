import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  CheckCircle2,
  Code2,
  Factory,
  MessageCircle,
  Play,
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
import { HomeBomQuoterChamber } from "@/components/HomeBomQuoterChamber";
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
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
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

      {/* V2 Pinouts (with Video Thumbnails) & GrainShader BOM Split Section */}
      <section className="border-b border-[#18181b] bg-white text-[#111114]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-12">
          {/* Left Pinout & Firmware Archive (with Video Thumbnails) */}
          <div className="flex flex-col justify-between gap-8 bg-white px-5 py-12 sm:px-8 lg:col-span-7 lg:border-r lg:border-[#18181b] lg:py-16 lg:pl-10 lg:pr-12">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className="font-mono-tech text-[11px] font-semibold tracking-[0.1em]"
                  style={{ color: "var(--ink-accent)" }}
                >
                  {"02 // FUTURISTICIOX ENGINEERING ARCHIVE"}
                </span>
                <Link
                  href="/guides"
                  className="inline-flex items-center gap-1 font-mono-tech text-[11px] font-semibold tracking-[0.06em] hover:underline"
                  style={{ color: "var(--ink-accent)" }}
                >
                  READ ALL {allPosts.length} GUIDES
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h2 className="font-display text-[30px] sm:text-[38px] leading-[36px] sm:leading-[42px] font-extrabold tracking-[-0.03em] text-[#111114]">
                  {allPosts.length} GUIDES
                </h2>
                <span className="font-serif-italic text-[34px] sm:text-[46px] leading-[38px] sm:leading-[46px] text-[#111114]">
                  pinouts &amp; firmware.
                </span>
              </div>

              <p className="max-w-[580px] text-[15px] sm:text-[16px] leading-[24px] sm:leading-[26px] text-[#52525b]">
                Skip fried regulators and dead COM ports. Every board is paired with
                bench-tested schematics, Arduino/STM32 sketches, and YouTube lab
                walkthroughs.
              </p>
            </div>

            <div className="border-t border-[#18181b] divide-y divide-[#d6d3cb]">
              {recentGuides.map((post, idx) => {
                const indexNum = `[${String(idx + 1).padStart(2, "0")}]`;
                return (
                  <Link
                    key={post.slug}
                    href={`/guides/${post.slug}`}
                    className="group flex items-center justify-between gap-4 sm:gap-5 py-5 transition-colors hover:bg-[#f5f3ee]/70"
                  >
                    <div className="flex min-w-0 items-center gap-3.5 sm:gap-5">
                      <span
                        className="w-7 shrink-0 font-mono-tech text-[11px] sm:text-[12px] font-semibold"
                        style={{ color: "var(--ink-accent)" }}
                      >
                        {indexNum}
                      </span>

                      {/* Video / Guide Thumbnail Preserved */}
                      <div className="relative aspect-video w-[92px] sm:w-[116px] shrink-0 overflow-hidden border border-[#18181b]/20 bg-[#121216]">
                        {post.thumbnail ? (
                          <>
                            <Image
                              src={post.thumbnail}
                              alt={post.title}
                              width={240}
                              height={135}
                              unoptimized
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.05]"
                            />
                            {post.youtubeLinks.length > 0 && (
                              <span
                                className="absolute bottom-1 right-1 flex h-4 w-4 items-center justify-center bg-[#0c0c0e]/85 text-white"
                                aria-hidden="true"
                              >
                                <Play className="h-2.5 w-2.5 fill-current ml-0.5" />
                              </span>
                            )}
                          </>
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[#121216]">
                            <Code2
                              className="h-4 w-4"
                              style={{ color: "var(--accent)" }}
                              aria-hidden="true"
                            />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex flex-col gap-1">
                        <h3 className="line-clamp-1 sm:line-clamp-2 text-[14px] sm:text-[16px] leading-[20px] sm:leading-[22px] font-bold text-[#111114] group-hover:underline">
                          {post.title}
                        </h3>
                        <span className="truncate font-mono-tech text-[10px] sm:text-[11px] text-[#71717a] uppercase">
                          {post.topic} · {post.published}
                        </span>
                      </div>
                    </div>

                    <ArrowUpRight
                      className="h-4 w-4 sm:h-[18px] sm:w-[18px] shrink-0 text-[#111114] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right GrainGradient Live BOM Quoter Chamber */}
          <HomeBomQuoterChamber />
        </div>
      </section>
    </div>
  );
}
