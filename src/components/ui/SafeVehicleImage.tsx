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
  presentation?: "cover" | "contain-blur";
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
  presentation = "cover",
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
    if (presentation === "contain-blur") {
      return (
        <>
          <Image
            src={cleanSrc}
            alt=""
            aria-hidden="true"
            fill
            sizes={sizes}
            loading={loading}
            className="object-cover object-center scale-110 blur-xl opacity-45 brightness-95 pointer-events-none select-none"
          />
          <Image
            src={cleanSrc}
            alt={alt}
            fill
            sizes={sizes}
            priority={priority}
            loading={loading}
            className="object-contain object-center drop-shadow-sm transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            onError={handleError}
          />
        </>
      );
    }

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
    if (presentation === "contain-blur") {
      return (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cleanSrc}
            alt=""
            aria-hidden="true"
            loading={loading}
            className="absolute inset-0 h-full w-full object-cover object-center scale-110 blur-xl opacity-45 brightness-95 pointer-events-none select-none"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cleanSrc}
            alt={alt}
            loading={loading}
            className="absolute inset-0 h-full w-full object-contain object-center drop-shadow-sm transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            onError={handleError}
          />
        </>
      );
    }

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
