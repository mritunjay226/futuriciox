"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  BookOpen,
  Code2,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { api } from "@convex/_generated/api";
import type { PostStatus, PostSummary } from "@futuristiciox/shared/types";
import { useRevalidation } from "./RevalidationContext";

function sanitizeGuideHtml(raw: string): string {
  return raw
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/\son\w+\s*=\s*"[^"]*"/gi, "")
    .replace(/\son\w+\s*=\s*'[^']*'/gi, "");
}

function GuideEditorDrawer({
  slug,
  isNew,
  onClose,
}: {
  slug: string | null;
  isNew: boolean;
  onClose: () => void;
}) {
  const existing = useQuery(
    api.admin.getPostAdmin,
    !isNew && slug ? { slug } : "skip"
  );
  const upsertPost = useMutation(api.admin.upsertPost);
  const { markCatalogChanged, notify } = useRevalidation();

  const [loadedKey, setLoadedKey] = useState<string>("");
  const [title, setTitle] = useState("");
  const [slugDraft, setSlugDraft] = useState("");
  const [topic, setTopic] = useState("ESP32 / IoT");
  const [published, setPublished] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [excerpt, setExcerpt] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [youtubeText, setYoutubeText] = useState("");
  const [githubText, setGithubText] = useState("");
  const [originalUrl, setOriginalUrl] = useState("");
  const [status, setStatus] = useState<PostStatus>("published");
  const [linkedSkusText, setLinkedSkusText] = useState("");
  const [contentHtml, setContentHtml] = useState("<h3>Overview</h3>\n<p></p>");
  const [previewMode, setPreviewMode] = useState<"split" | "html" | "preview">(
    "split"
  );
  const [saving, setSaving] = useState(false);

  const targetKey = isNew ? "__new__" : slug ?? "";
  if (targetKey && targetKey !== loadedKey) {
    if (isNew) {
      setLoadedKey("__new__");
      setTitle("");
      setSlugDraft("");
      setTopic("ESP32 / IoT");
      setPublished(new Date().toISOString().slice(0, 10));
      setExcerpt("");
      setThumbnail("");
      setYoutubeText("");
      setGithubText("");
      setOriginalUrl("");
      setStatus("published");
      setLinkedSkusText("");
      setContentHtml("<h3>Overview</h3>\n<p></p>");
    } else if (existing) {
      setLoadedKey(targetKey);
      setTitle(existing.title);
      setSlugDraft(existing.slug);
      setTopic(existing.topic);
      setPublished(existing.published);
      setExcerpt(existing.excerpt);
      setThumbnail(existing.thumbnail);
      setYoutubeText(existing.youtubeLinks.join("\n"));
      setGithubText(existing.githubLinks.join("\n"));
      setOriginalUrl(existing.originalUrl);
      setStatus(existing.status ?? "published");
      setLinkedSkusText((existing.linkedSkus ?? []).join(", "));
      setContentHtml(existing.contentHtml);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const effectiveSlug =
        slugDraft.trim() ||
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 72);

      const res = await upsertPost({
        originalSlug: isNew ? undefined : slug ?? undefined,
        slug: effectiveSlug,
        title: title.trim(),
        published: published.trim(),
        topic: topic.trim(),
        excerpt: excerpt.trim(),
        contentHtml,
        thumbnail: thumbnail.trim(),
        youtubeLinks: youtubeText
          .split(/\r?\n/)
          .map((u) => u.trim())
          .filter(Boolean),
        githubLinks: githubText
          .split(/\r?\n/)
          .map((u) => u.trim())
          .filter(Boolean),
        originalUrl: originalUrl.trim(),
        status,
        linkedSkus: linkedSkusText
          .split(/[\s,;]+/)
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean),
      });

      markCatalogChanged(
        res.mode === "created"
          ? `Published guide "${title.trim()}".`
          : `Updated guide "${title.trim()}".`
      );
      onClose();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to save guide.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  const loadingExisting = !isNew && existing === undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-drawer-title"
    >
      <div className="fixed inset-0 bg-zinc-950/40" onClick={onClose} />
      <div className="relative z-10 flex h-full w-full max-w-5xl flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div>
            <h2
              id="guide-drawer-title"
              className="text-base font-bold text-zinc-950"
            >
              {isNew ? "New Technical Guide" : `Edit Guide · ${slug}`}
            </h2>
            <p className="text-xs text-zinc-500">
              Updates both post metadata and postBodies HTML in Convex.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close guide editor"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {loadingExisting ? (
          <div className="flex-1 space-y-4 p-6">
            <div className="h-10 animate-pulse rounded-lg bg-zinc-100" />
            <div className="h-64 animate-pulse rounded-lg bg-zinc-100" />
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                <div className="md:col-span-6">
                  <label className="block text-xs font-semibold text-zinc-800">
                    Guide Title *
                  </label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-zinc-800">
                    Topic Badge *
                  </label>
                  <input
                    required
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="STM32 / ESP32 / LoRa"
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-zinc-800">
                    Published Date *
                  </label>
                  <input
                    required
                    value={published}
                    onChange={(e) => setPublished(e.target.value)}
                    placeholder="2026-12-14"
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    URL Slug
                  </label>
                  <input
                    value={slugDraft}
                    onChange={(e) => setSlugDraft(e.target.value)}
                    placeholder="auto-generated-from-title"
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Publish Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PostStatus)}
                    className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="published">Published (Live)</option>
                    <option value="draft">Draft (Hidden)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Linked Product SKUs
                  </label>
                  <input
                    value={linkedSkusText}
                    onChange={(e) => setLinkedSkusText(e.target.value.toUpperCase())}
                    placeholder="F01297, F01298"
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Thumbnail URL
                  </label>
                  <input
                    value={thumbnail}
                    onChange={(e) => setThumbnail(e.target.value)}
                    placeholder="https://img.youtube.com/vi/.../default.jpg"
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-800">
                  Short Excerpt *
                </label>
                <textarea
                  required
                  rows={2}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    YouTube Links (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={youtubeText}
                    onChange={(e) => setYoutubeText(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-[11px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    GitHub Links (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={githubText}
                    onChange={(e) => setGithubText(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-[11px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Canonical / Blogger URL
                  </label>
                  <input
                    value={originalUrl}
                    onChange={(e) => setOriginalUrl(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-[11px]"
                  />
                </div>
              </div>

              {/* HTML Body + Live Preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-800">
                    Article Body HTML (`postBodies.contentHtml`)
                  </span>
                  <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 text-xs">
                    {(
                      [
                        { id: "split", label: "Split", icon: Code2 },
                        { id: "html", label: "HTML", icon: Code2 },
                        { id: "preview", label: "Preview", icon: Eye },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setPreviewMode(mode.id)}
                        className={`rounded-md px-2.5 py-1 font-semibold ${
                          previewMode === mode.id
                            ? "bg-white text-zinc-950 shadow-xs"
                            : "text-zinc-600"
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  className={`grid gap-4 ${
                    previewMode === "split" ? "md:grid-cols-2" : "grid-cols-1"
                  }`}
                >
                  {previewMode !== "preview" && (
                    <textarea
                      aria-label="Guide HTML content"
                      rows={14}
                      value={contentHtml}
                      onChange={(e) => setContentHtml(e.target.value)}
                      className="block w-full rounded-xl border border-zinc-300 bg-zinc-50 p-3 font-mono-tech text-xs text-zinc-900 focus:border-[#c81e4a] focus:bg-white focus:outline-none"
                    />
                  )}

                  {previewMode !== "html" && (
                    <div
                      className="h-80 overflow-y-auto rounded-xl border border-zinc-200 bg-white p-4 text-sm leading-relaxed text-zinc-800 [&_a]:text-[#c81e4a] [&_a]:underline [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-bold [&_table]:my-3 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-zinc-200 [&_td]:p-2"
                      dangerouslySetInnerHTML={{
                        __html: sanitizeGuideHtml(contentHtml),
                      }}
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-zinc-200 px-6 py-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#c81e4a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b1173f] disabled:opacity-60"
              >
                {saving ? "Saving..." : isNew ? "Publish Guide" : "Save Guide"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function GuidesManager() {
  const posts = useQuery(api.admin.listPostsAdmin, {});
  const deletePost = useMutation(api.admin.deletePost);
  const { markCatalogChanged, notify } = useRevalidation();

  const [query, setQuery] = useState("");
  const [editorState, setEditorState] = useState<{
    open: boolean;
    isNew: boolean;
    slug: string | null;
  }>({ open: false, isNew: false, slug: null });
  const [confirmSlug, setConfirmSlug] = useState<string | null>(null);

  const filtered = (posts ?? []).filter((p: PostSummary) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.topic.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q)
    );
  });

  async function handleDelete(slug: string, title: string) {
    if (confirmSlug !== slug) {
      setConfirmSlug(slug);
      window.setTimeout(() => setConfirmSlug(null), 3500);
      return;
    }
    try {
      await deletePost({ slug });
      markCatalogChanged(`Deleted guide "${title}".`);
      setConfirmSlug(null);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to delete guide.",
        "error"
      );
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Guides &amp; Tutorials
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Author wiring guides, pinouts, Arduino/STM32 code notes, and video
            embeds.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setEditorState({ open: true, isNew: true, slug: null })
          }
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#c81e4a] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#b1173f]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New Guide</span>
        </button>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-4">
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Filter guides"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title, topic (STM32, ESP32), or slug..."
            className="block w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-950 focus:border-[#c81e4a] focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {posts === undefined ? (
          <div className="space-y-2 p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-lg bg-zinc-100"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-zinc-500">
            No guides match your filter.
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {filtered.map((post) => (
              <div
                key={post._id}
                className="flex flex-col justify-between gap-4 px-5 py-4 hover:bg-zinc-50/70 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
                    {post.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={post.thumbnail}
                        alt=""
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <BookOpen
                        className="h-4 w-4 text-zinc-400"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${
                          post.status === "draft"
                            ? "bg-amber-50 text-amber-800"
                            : "bg-emerald-50 text-emerald-800"
                        }`}
                      >
                        {post.status === "draft" ? "Draft" : "Published"}
                      </span>
                      <span className="rounded bg-zinc-100 px-2 py-0.5 font-semibold text-zinc-800">
                        {post.topic}
                      </span>
                      <span className="font-mono-tech text-zinc-500">
                        {post.published}
                      </span>
                      {post.linkedSkus && post.linkedSkus.length > 0 && (
                        <span className="font-mono-tech text-[#9f1239]">
                          {post.linkedSkus.length} linked SKU
                          {post.linkedSkus.length === 1 ? "" : "s"}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1 truncate text-sm font-bold text-zinc-950">
                      {post.title}
                    </h2>
                    <p className="mt-0.5 line-clamp-1 text-xs text-zinc-600">
                      {post.excerpt}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEditorState({
                        open: true,
                        isNew: false,
                        slug: post.slug,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(post.slug, post.title)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      confirmSlug === post.slug
                        ? "border-red-600 bg-red-600 text-white"
                        : "border-zinc-200 bg-white text-zinc-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                    }`}
                  >
                    {confirmSlug === post.slug ? (
                      "Confirm"
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editorState.open && (
        <GuideEditorDrawer
          slug={editorState.slug}
          isNew={editorState.isNew}
          onClose={() =>
            setEditorState({ open: false, isNew: false, slug: null })
          }
        />
      )}
    </div>
  );
}
