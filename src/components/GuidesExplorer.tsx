"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BookOpen, Code2, PlayCircle, RotateCcw, Search } from "lucide-react";
import type { PostSummary } from "@/lib/types";

export function GuidesExplorer({ posts }: { posts: PostSummary[] }) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("All");

  const topicCounts = useMemo(() => {
    const map = new Map<string, number>();
    map.set("All", posts.length);
    for (const p of posts) {
      map.set(p.topic, (map.get(p.topic) || 0) + 1);
    }
    return Array.from(map.entries());
  }, [posts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      if (topic !== "All" && p.topic !== topic) return false;
      if (q) {
        const hay = `${p.title} ${p.excerpt} ${p.topic}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, query, topic]);

  const hasFilters = topic !== "All" || query.trim().length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-lg">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search STM32, OLED I2C, LoRa, Raspberry Pi, ESP32…"
              aria-label="Search engineering guides"
              className="w-full rounded-full border border-zinc-300 bg-zinc-50 py-2.5 pl-10 pr-4 text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-3 text-xs font-mono-tech text-zinc-500">
            <span>
              Showing <strong className="text-zinc-950">{filtered.length}</strong> of{" "}
              {posts.length} guides
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setTopic("All");
                }}
                className="inline-flex items-center gap-1 rounded-full border border-zinc-300 bg-white px-3 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100 transition"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {topicCounts.map(([t, count]) => {
            const active = topic === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTopic(t)}
                aria-pressed={active}
                className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition"
                style={
                  active
                    ? {
                        backgroundColor: "var(--btn-accent)",
                        borderColor: "var(--btn-accent)",
                        color: "var(--btn-accent-fg)",
                      }
                    : {
                        backgroundColor: "#ffffff",
                        borderColor: "#d4d4d8",
                        color: "#3f3f46",
                      }
                }
              >
                <span>{t}</span>
                <span className="font-mono-tech text-[10px] opacity-75">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-14 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-zinc-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-zinc-950">
            No matching engineering guides
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Try clearing your search query or switching back to all topics.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setTopic("All");
            }}
            className="pill-btn-accent mt-5 inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Show All Guides
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((post) => (
            <article
              key={post.slug}
              className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md"
            >
              <Link
                href={`/guides/${post.slug}`}
                className="relative aspect-video w-full overflow-hidden bg-zinc-100"
              >
                {post.thumbnail ? (
                  <Image
                    src={post.thumbnail}
                    alt={post.title}
                    width={560}
                    height={315}
                    unoptimized
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div
                    className="flex h-full w-full items-center justify-center bg-zinc-100"
                    style={{ color: "var(--ink-accent)" }}
                  >
                    <BookOpen className="h-10 w-10" aria-hidden="true" />
                  </div>
                )}
              </Link>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between text-xs font-mono-tech">
                  <span className="rounded bg-zinc-100 px-2 py-0.5 font-semibold text-zinc-800">
                    {post.topic}
                  </span>
                  <span className="text-zinc-500">{post.published}</span>
                </div>

                <Link
                  href={`/guides/${post.slug}`}
                  className="mt-3 line-clamp-2 text-base font-bold text-zinc-950 group-hover:underline"
                >
                  {post.title}
                </Link>

                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-zinc-600">
                  {post.excerpt}
                </p>

                <div className="mt-auto pt-4 flex items-center justify-between border-t border-zinc-100 text-xs">
                  <div className="flex items-center gap-2">
                    {post.githubLinks.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono-tech text-[11px] text-zinc-700">
                        <Code2 className="h-3 w-3" aria-hidden="true" />
                        Code
                      </span>
                    )}
                    {post.youtubeLinks.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono-tech text-[11px] text-zinc-700">
                        <PlayCircle
                          className="h-3 w-3"
                          style={{ color: "var(--ink-accent)" }}
                          aria-hidden="true"
                        />
                        Video
                      </span>
                    )}
                  </div>
                  <Link
                    href={`/guides/${post.slug}`}
                    className="inline-flex items-center gap-1 font-mono-tech font-semibold hover:underline"
                    style={{ color: "var(--ink-accent)" }}
                  >
                    Read Guide
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
