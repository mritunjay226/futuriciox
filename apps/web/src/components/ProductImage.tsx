"use client";

import { useState } from "react";
import Image from "next/image";
import { Cpu } from "lucide-react";

interface ProductImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
}

export function ProductImage({
  src,
  alt,
  width = 450,
  height = 450,
  className = "",
  priority = false,
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-400 ${className}`}
        aria-label={alt}
      >
        <Cpu className="h-10 w-10 stroke-[1.5]" aria-hidden="true" />
        <span className="mt-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-400">
          Hardware Component
        </span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      unoptimized
      preload={priority}
      loading={priority ? undefined : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
