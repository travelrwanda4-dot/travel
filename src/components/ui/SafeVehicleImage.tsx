"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Camera } from "lucide-react";

/**
 * Checks whether a URL is safe for Next.js `<Image>` optimization
 * (local public paths or configured Cloudinary host).
 */
export function isNextImageSafeSrc(src: string): boolean {
  if (src.startsWith("/")) return true;
  try {
    const parsed = new URL(src);
    return (
      parsed.protocol === "https:" && parsed.hostname === "res.cloudinary.com"
    );
  } catch {
    return false;
  }
}

/**
 * Checks whether a string is a renderable external HTTP(S) image URL.
 */
export function isRenderableExternalUrl(src: string): boolean {
  try {
    const parsed = new URL(src);
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      parsed.hostname.includes(".")
    );
  } catch {
    return false;
  }
}

export interface SafeVehicleImageProps {
  src?: string | null;
  alt: string;
  sizes?: string;
  className?: string;
  priority?: boolean;
  loading?: "eager" | "lazy";
  onImageError?: (failedUrl: string) => void;
}

/**
 * Safe vehicle image renderer that uses Next.js `<Image>` for verified local
 * and Cloudinary URLs, and falls back to native `<img>` for external URLs
 * without crashing Next.js remote-hostname validation.
 */
export function SafeVehicleImage({
  src,
  alt,
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  className = "object-cover object-center",
  priority,
  loading,
  onImageError,
}: SafeVehicleImageProps) {
  const cleanSrc = (src || "").trim();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const hasFailed = Boolean(cleanSrc) && failedSrc === cleanSrc;

  const handleError = () => {
    setFailedSrc(cleanSrc);
    onImageError?.(cleanSrc);
  };

  if (!cleanSrc || hasFailed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-slate-100 text-slate-400">
        <Camera className="h-7 w-7 opacity-60" />
        <span className="text-[10px] font-semibold uppercase tracking-wider">
          No photo
        </span>
      </div>
    );
  }

  if (isNextImageSafeSrc(cleanSrc)) {
    return (
      <Image
        src={cleanSrc}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        loading={loading}
        className={className}
        onError={handleError}
      />
    );
  }

  if (isRenderableExternalUrl(cleanSrc)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={cleanSrc}
        alt={alt}
        loading={loading}
        className={`absolute inset-0 h-full w-full ${className}`}
        onError={handleError}
      />
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-slate-100 text-slate-400">
      <Camera className="h-7 w-7 opacity-60" />
      <span className="text-[10px] font-semibold uppercase tracking-wider">
        Invalid URL
      </span>
    </div>
  );
}
