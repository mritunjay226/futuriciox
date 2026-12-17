import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock, Code2, ExternalLink, PlayCircle } from "lucide-react";
import {
  getAllPostSummaries,
  getMatchingProductsForPost,
  getPostBySlug,
} from "@/lib/catalog";
import { CategoryCarousel } from "@/components/CategoryCarousel";

export async function generateStaticParams() {
  const posts = await getAllPostSummaries();
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return { title: "Guide Not Found" };
  return {
    title: post.title,
    description: post.excerpt,
  };
}

function sanitizeBloggerHtml(raw: string): string {
  return raw
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/\son\w+\s*=\s*"[^"]*"/gi, "")
    .replace(/\son\w+\s*=\s*'[^']*'/gi, "");
}

function estimateReadMinutes(html: string): number {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const words = text ? text.split(" ").length : 0;
  return Math.max(2, Math.ceil(words / 180));
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();

  const cleanHtml = sanitizeBloggerHtml(post.contentHtml);
  const readMins = estimateReadMinutes(cleanHtml);
  const matchingProducts = await getMatchingProductsForPost(post, 8);
  const leadCategorySlug = matchingProducts[0]?.categorySlug ?? "";

  return (
    <div className="bg-[#f6f7f9] text-zinc-950">
      <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/guides"
          className="inline-flex items-center gap-1.5 text-xs font-mono-tech font-semibold text-zinc-600 hover:text-zinc-950 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Guides
        </Link>

        <header className="mt-4 space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tech">
            <span className="rounded-full bg-zinc-100 px-3 py-1 font-semibold text-zinc-800">
              {post.topic}
            </span>
            <span className="text-zinc-500">Published {post.published}</span>
            <span className="inline-flex items-center gap-1 text-zinc-500">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {readMins} min read
            </span>
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl leading-snug">
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="text-sm leading-relaxed text-zinc-600">{post.excerpt}</p>
          )}

          {(post.githubLinks.length > 0 || post.youtubeLinks.length > 0) && (
            <div className="flex flex-wrap gap-2.5 pt-1">
              {post.githubLinks.map((url) => (
                <a
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pill-btn-light inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                >
                  <Code2 className="h-3.5 w-3.5" style={{ color: "var(--ink-accent)" }} aria-hidden="true" />
                  GitHub Code
                  <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
                </a>
              ))}
              {post.youtubeLinks.map((url) => (
                <a
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pill-btn-accent inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
                >
                  <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Watch Demo Video
                  <ExternalLink className="h-3 w-3 opacity-80" aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
        </header>

        {post.thumbnail && (
          <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
            <Image
              src={post.thumbnail}
              alt={post.title}
              width={960}
              height={540}
              unoptimized
              preload
              className="max-h-96 w-full object-cover"
            />
          </div>
        )}

        <div
          className="guide-prose mt-6 rounded-2xl border border-zinc-200 bg-white p-6 sm:p-10 overflow-x-auto shadow-xs"
          dangerouslySetInnerHTML={{ __html: cleanHtml }}
        />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-6">
          <div>
            <h2 className="text-base font-bold text-zinc-950">Need hardware for this build?</h2>
            <p className="text-xs text-zinc-500">
              Browse stocked microcontrollers, sensors, and cables from our Gurgaon catalog.
            </p>
          </div>
          <Link
            href="/shop"
            className="pill-btn-accent inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold"
          >
            Shop Components
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </article>

      {/* Related Compatible Hardware Carousel */}
      {matchingProducts.length > 0 && (
        <section className="border-t border-zinc-200 bg-white py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <CategoryCarousel
              title="Hardware & Modules Matching This Guide"
              description="Ready-stock components you can add straight to your BOM."
              categorySlug={leadCategorySlug}
              products={matchingProducts}
            />
          </div>
        </section>
      )}
    </div>
  );
}
