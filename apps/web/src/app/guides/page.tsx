import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Code2, PlayCircle } from "lucide-react";
import { getAllPostSummaries } from "@/lib/catalog";
import { GuidesExplorer } from "@/components/GuidesExplorer";

export const metadata: Metadata = {
  title: "Engineering Guides, Pinouts & Source Code",
  description:
    "Practical electronics, Raspberry Pi, STM32, ESP32, LoRa, OLED, and industrial sensor troubleshooting tutorials from FuturisticIOx.",
};

export default async function GuidesPage() {
  const posts = await getAllPostSummaries();
  const codeCount = posts.filter((p) => p.githubLinks.length > 0).length;
  const videoCount = posts.filter((p) => p.youtubeLinks.length > 0).length;

  return (
    <div className="bg-[#f6f7f9] text-zinc-950">
      {/* Clean White Header */}
      <section className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-2">
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-zinc-500">
                <Link href="/" className="hover:text-zinc-900 transition">
                  Home
                </Link>
                <span>/</span>
                <span className="font-medium text-zinc-900">Guides &amp; Code</span>
              </nav>

              <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl">
                Wiring Guides, Pinouts &amp; Firmware Notes
              </h1>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                Step-by-step schematics, Arduino/MicroPython code links, and troubleshooting notes
                published by the FuturisticIOx engineering desk.
              </p>

              <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-mono-tech text-zinc-700">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1">
                  <BookOpen className="h-3.5 w-3.5" style={{ color: "var(--ink-accent)" }} aria-hidden="true" />
                  {posts.length} Articles
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1">
                  <Code2 className="h-3.5 w-3.5" style={{ color: "var(--ink-accent)" }} aria-hidden="true" />
                  {codeCount} GitHub Repos
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1">
                  <PlayCircle className="h-3.5 w-3.5" style={{ color: "var(--ink-accent)" }} aria-hidden="true" />
                  {videoCount} Video Walkthroughs
                </span>
              </div>
            </div>

            <Link
              href="/shop"
              className="pill-btn-accent inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
            >
              Shop Lab Hardware
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <GuidesExplorer posts={posts} />
      </div>
    </div>
  );
}
