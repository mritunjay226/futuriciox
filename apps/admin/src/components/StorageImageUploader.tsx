"use client";

import { useState, type ChangeEvent } from "react";
import { useMutation } from "convex/react";
import { ImagePlus, Loader2 } from "lucide-react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useRevalidation } from "./RevalidationContext";

export function StorageImageUploader({
  currentUrl,
  onUploaded,
}: {
  currentUrl?: string;
  onUploaded: (result: { storageId: Id<"_storage">; url: string }) => void;
}) {
  const generateUploadUrl = useMutation(api.admin.generateUploadUrl);
  const resolveStorageUrl = useMutation(api.admin.resolveStorageUrl);
  const { notify } = useRevalidation();
  const [uploading, setUploading] = useState(false);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify("Please select an image file (PNG, JPG, WebP, SVG).", "error");
      return;
    }

    setUploading(true);
    try {
      const postUrl = await generateUploadUrl({});
      const uploadRes = await fetch(postUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!uploadRes.ok) {
        throw new Error(`Upload failed (HTTP ${uploadRes.status})`);
      }
      const { storageId } = (await uploadRes.json()) as {
        storageId: Id<"_storage">;
      };
      const resolved = await resolveStorageUrl({ storageId });
      onUploaded({ storageId, url: resolved.url });
      notify("Image uploaded to Convex Storage.", "success");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Image upload failed.",
        "error"
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-white p-1">
        {currentUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={currentUrl}
            alt="Current preview"
            className="h-full w-full object-contain"
          />
        ) : (
          <ImagePlus className="h-4 w-4 text-zinc-400" aria-hidden="true" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-zinc-800">
          Upload to Convex File Storage
        </p>
        <p className="text-[11px] text-zinc-500">
          Direct PNG/JPG/WebP upload or paste a Drive URL below.
        </p>
      </div>

      <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100">
        {uploading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>{uploading ? "Uploading..." : "Upload Image"}</span>
        <input
          type="file"
          accept="image/*"
          disabled={uploading}
          onChange={handleFileChange}
          className="sr-only"
        />
      </label>
    </div>
  );
}
