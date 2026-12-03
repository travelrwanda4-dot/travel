"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Info,
  Loader2,
  X,
} from "lucide-react";

export type ToastTone = "success" | "error" | "info";

export interface ToastNotice {
  id: number;
  tone: ToastTone;
  message: string;
}

/**
 * Keeps local editable/optimistic state synced whenever server props refresh
 * without triggering cascading renders via useEffect.
 */
export function useSyncedState<T>(
  serverValue: T
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [prevServer, setPrevServer] = useState<T>(serverValue);
  const [value, setValue] = useState<T>(serverValue);

  if (prevServer !== serverValue) {
    setPrevServer(serverValue);
    setValue(serverValue);
  }

  return [value, setValue];
}

export function useAdminToast() {
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissToast = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = "success", durationMs = 4200) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      setToast({ id: Date.now(), tone, message });
      timerRef.current = setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, durationMs);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return { toast, showToast, dismissToast };
}

export function AdminToast({
  toast,
  onDismiss,
}: {
  toast: ToastNotice | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;

  const toneClasses =
    toast.tone === "error"
      ? "bg-rose-950 text-white border-rose-500/50"
      : toast.tone === "info"
        ? "bg-[#0F284E] text-white border-sky-400/40"
        : "bg-[#091A34] text-white border-emerald-400/40";

  const Icon =
    toast.tone === "error"
      ? AlertCircle
      : toast.tone === "info"
        ? Info
        : CheckCircle2;

  const iconColor =
    toast.tone === "error"
      ? "text-rose-400"
      : toast.tone === "info"
        ? "text-sky-300"
        : "text-[#10B981]";

  return (
    <div
      role={toast.tone === "error" ? "alert" : "status"}
      className={`no-print fixed bottom-5 right-5 z-[70] flex max-w-md items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-medium shadow-2xl ${toneClasses}`}
    >
      <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
      <span className="leading-snug">{toast.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-1 rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export function AdminModal({
  isOpen,
  onClose,
  eyebrow,
  title,
  subtitle,
  maxWidthClass = "max-w-2xl",
  children,
}: AdminModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`relative w-full ${maxWidthClass} rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col`}
      >
        <div className="shrink-0 flex items-start justify-between gap-4 bg-[#091A34] px-6 py-4 text-white border-b border-white/10">
          <div className="min-w-0">
            {eyebrow && (
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FACC15] block">
                {eyebrow}
              </span>
            )}
            <h2 className="font-display text-lg font-bold tracking-tight text-white truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-slate-300 mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-xl p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoading) onCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isLoading) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              tone === "danger"
                ? "bg-rose-100 text-rose-600"
                : "bg-[#0F284E]/10 text-[#0F284E]"
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="space-y-1 min-w-0">
            <h3 className="font-display text-base font-bold text-slate-900">
              {title}
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              {description}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50 ${
              tone === "danger"
                ? "bg-rose-600 hover:bg-rose-700"
                : "bg-[#0F284E] hover:bg-[#1A3E72]"
            }`}
          >
            {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Safe vehicle image renderer that uses Next.js <Image> for verified local
 * and Cloudinary URLs, and falls back to native <img> for external URLs
 * without ever crashing Next.js image host validation while typing URLs.
 */
function isNextImageSafeSrc(src: string): boolean {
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

function isRenderableExternalUrl(src: string): boolean {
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

export function SafeVehicleImage({
  src,
  alt,
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  className = "object-cover object-center",
}: {
  src?: string | null;
  alt: string;
  sizes?: string;
  className?: string;
}) {
  const cleanSrc = (src || "").trim();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const hasFailed = Boolean(cleanSrc) && failedSrc === cleanSrc;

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
        className={className}
        onError={() => setFailedSrc(cleanSrc)}
      />
    );
  }

  if (isRenderableExternalUrl(cleanSrc)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={cleanSrc}
        alt={alt}
        className={`absolute inset-0 h-full w-full ${className}`}
        onError={() => setFailedSrc(cleanSrc)}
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

/**
 * Computes YYYY-MM-DD anchors in Africa/Kigali timezone (CAT, UTC+2)
 * so "Today" and "Tomorrow" badges are always accurate for Rwanda operations.
 */
function formatYmdInKigali(date: Date): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Kigali",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function getKigaliDateAnchors() {
  const now = Date.now();
  return {
    today: formatYmdInKigali(new Date(now)),
    tomorrow: formatYmdInKigali(new Date(now + 86400000)),
    next7Days: formatYmdInKigali(new Date(now + 7 * 86400000)),
  };
}

export function getSafeDayDiff(targetYmd: string, baseYmd: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetYmd) || !/^\d{4}-\d{2}-\d{2}$/.test(baseYmd)) {
    return null;
  }
  const targetMs = Date.parse(`${targetYmd}T00:00:00Z`);
  const baseMs = Date.parse(`${baseYmd}T00:00:00Z`);
  if (Number.isNaN(targetMs) || Number.isNaN(baseMs)) return null;
  return Math.round((targetMs - baseMs) / 86400000);
}

export async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
) {
  const escapeCell = (val: string | number | null | undefined) => {
    const str = val === null || val === undefined ? "" : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const lines = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => row.map(escapeCell).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF" + lines], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
