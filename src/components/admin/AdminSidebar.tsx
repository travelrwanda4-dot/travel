"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut } from "firebase/auth";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { getFirebaseClientAuth } from "@/lib/firebase/client";
import {
  LayoutDashboard,
  Car,
  Receipt,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Database,
  Loader2,
} from "lucide-react";

export interface AdminSidebarCounts {
  newBookings: number;
  pendingInvoices: number;
  publishedVehicles: number;
}

interface AdminSidebarProps {
  userEmail: string;
  counts?: AdminSidebarCounts;
  activeBackend?: "firebase" | "local";
}

function getInitials(email: string): string {
  const namePart = email.split("@")[0] || "AD";
  const parts = namePart.split(/[._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return namePart.slice(0, 2).toUpperCase();
}

export function AdminSidebar({
  userEmail,
  counts = { newBookings: 0, pendingInvoices: 0, publishedVehicles: 0 },
  activeBackend = "firebase",
}: AdminSidebarProps) {
  const pathname = usePathname() || "/admin";
  const { locale, dict } = useI18n();
  const [drawerOpenPath, setDrawerOpenPath] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isMobileDrawerOpen = drawerOpenPath === pathname;
  const openDrawer = () => setDrawerOpenPath(pathname);
  const closeDrawer = () => setDrawerOpenPath(null);

  useEffect(() => {
    if (!isMobileDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileDrawerOpen]);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      const firebaseAuth = getFirebaseClientAuth();
      if (firebaseAuth) {
        await signOut(firebaseAuth).catch(() => {});
      }
      await fetch("/api/admin/auth/logout", { method: "POST" });
    } finally {
      window.location.assign(
        new URL("/admin/login", window.location.origin).toString()
      );
    }
  };

  const navLinks = [
    {
      href: "/admin",
      label: dict.admin.layout.bookingsDashboard,
      icon: LayoutDashboard,
      badge: counts.newBookings > 0 ? counts.newBookings : null,
      badgeTone: "amber" as const,
      isActive: (p: string) =>
        p === "/admin" ||
        p === "/admin/enquiries" ||
        p.startsWith("/admin/enquiries/"),
    },
    {
      href: "/admin/invoices",
      label: dict.admin.layout.invoices || "Invoices & Billing",
      icon: Receipt,
      badge: counts.pendingInvoices > 0 ? counts.pendingInvoices : null,
      badgeTone: "sky" as const,
      isActive: (p: string) => p.startsWith("/admin/invoices"),
    },
    {
      href: "/admin/fleet",
      label: dict.admin.layout.fleetAssets,
      icon: Car,
      badge: counts.publishedVehicles > 0 ? counts.publishedVehicles : null,
      badgeTone: "neutral" as const,
      isActive: (p: string) => p.startsWith("/admin/fleet"),
    },
    {
      href: "/admin/settings",
      label: dict.admin.layout.settings,
      icon: Settings,
      badge: null,
      badgeTone: "neutral" as const,
      isActive: (p: string) => p.startsWith("/admin/settings"),
    },
  ];

  const renderNavLinks = () => (
    <div className="space-y-1">
      <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
        {locale === "fr" ? "Opérations" : "Operations"}
      </p>
      <nav className="space-y-1" aria-label="Admin Navigation">
        {navLinks.map((item) => {
          const Icon = item.icon;
          const active = item.isActive(pathname);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={closeDrawer}
              className={`group relative flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition-all ${
                active
                  ? "bg-white/12 text-white shadow-sm ring-1 ring-white/10"
                  : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#FACC15]"
                />
              )}
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    active
                      ? "text-[#FACC15]"
                      : "text-slate-400 group-hover:text-[#FACC15]"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>

              {item.badge !== null && (
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold font-mono ${
                    item.badgeTone === "amber"
                      ? "bg-[#FACC15] text-[#091A34]"
                      : item.badgeTone === "sky"
                        ? "bg-sky-400/20 text-sky-200 ring-1 ring-sky-400/30"
                        : "bg-white/10 text-slate-200"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );

  const renderFooterControls = () => (
    <div className="pt-5 border-t border-white/10 space-y-3.5">
      {/* Storage indicator */}
      <div className="flex items-center justify-between rounded-xl bg-white/[0.04] px-3 py-2 border border-white/[0.07]">
        <span className="inline-flex items-center gap-2 text-[11px] font-medium text-slate-300">
          <Database className="h-3.5 w-3.5 text-emerald-400" />
          <span>{activeBackend === "firebase" ? "Firebase Live" : "Local Store"}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          {locale === "fr" ? "Actif" : "Online"}
        </span>
      </div>

      <LanguageSwitcher variant="admin" />

      {/* User identity card */}
      <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.05] p-2.5 border border-white/[0.08]">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FACC15] text-[11px] font-black text-[#091A34]">
          {getInitials(userEmail)}
        </div>
        <div className="min-w-0 flex-1">
          <span className="block text-[10px] uppercase tracking-wider text-slate-400">
            {dict.admin.layout.signedInAs}
          </span>
          <strong className="block truncate text-xs font-semibold text-white">
            {userEmail}
          </strong>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Link
          href="/"
          target="_blank"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/15 hover:text-white transition-colors"
        >
          <span>{dict.admin.layout.liveSite}</span>
          <ExternalLink className="h-3 w-3 text-[#FACC15]" />
        </Link>

        <button
          type="button"
          disabled={isLoggingOut}
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
        >
          {isLoggingOut ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <LogOut className="h-3 w-3" />
          )}
          <span>{dict.admin.layout.logout}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* 1. MOBILE TOP APP BAR */}
      <div className="no-print md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#091A34] border-b border-white/10 text-white shadow-md">
        <Link href="/admin" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white p-1 ring-1 ring-[#FACC15]/40">
            <Image
              src="/logo.png"
              alt="Travel Rwanda"
              width={30}
              height={30}
              className="object-contain"
            />
          </div>
          <div>
            <span className="font-display text-sm font-black tracking-wide text-white block leading-none">
              TRAVEL RWANDA
            </span>
            <span className="text-[10px] font-bold tracking-widest text-[#FACC15] uppercase">
              {dict.admin.layout.adminControlCenter}
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={openDrawer}
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-[#FACC15] border border-white/10 transition-colors cursor-pointer"
          aria-label="Open Admin Menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* 2. MOBILE SLIDE-OVER DRAWER */}
      {isMobileDrawerOpen && (
        <div className="no-print fixed inset-0 z-50 md:hidden">
          <div
            onClick={closeDrawer}
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs transition-opacity"
          />

          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-[#091A34] text-white p-5 shadow-2xl flex flex-col justify-between overflow-y-auto border-r border-white/10 z-10">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white p-1 ring-1 ring-[#FACC15]/40">
                    <Image
                      src="/logo.png"
                      alt="Travel Rwanda"
                      width={30}
                      height={30}
                      className="object-contain"
                    />
                  </div>
                  <div>
                    <span className="font-display text-sm font-extrabold text-white block leading-tight">
                      TRAVEL RWANDA
                    </span>
                    <span className="text-[10px] font-bold tracking-wider text-[#FACC15] uppercase">
                      {dict.admin.layout.adminControlCenter}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeDrawer}
                  className="rounded-xl p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {renderNavLinks()}
            </div>

            {renderFooterControls()}
          </aside>
        </div>
      )}

      {/* 3. DESKTOP STICKY SIDEBAR */}
      <aside className="no-print hidden md:flex md:w-[268px] md:h-screen md:sticky md:top-0 md:shrink-0 flex-col justify-between bg-[#091A34] text-white p-5 border-r border-slate-800/80 overflow-y-auto">
        <div className="space-y-7">
          <Link
            href="/admin"
            className="flex items-center gap-3 rounded-2xl bg-white/[0.04] p-3 border border-white/[0.07] hover:bg-white/[0.07] transition-colors"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1 ring-1 ring-[#FACC15]/50 shadow-sm overflow-hidden">
              <Image
                src="/logo.png"
                alt="Travel Rwanda"
                width={34}
                height={34}
                className="object-contain"
              />
            </div>
            <div className="min-w-0">
              <span className="font-display text-sm font-black tracking-wide text-white block leading-tight truncate">
                TRAVEL RWANDA
              </span>
              <p className="text-[10px] font-bold tracking-[0.16em] text-[#FACC15] uppercase truncate mt-0.5">
                {dict.admin.layout.adminControlCenter}
              </p>
            </div>
          </Link>

          {renderNavLinks()}
        </div>

        {renderFooterControls()}
      </aside>
    </>
  );
}
