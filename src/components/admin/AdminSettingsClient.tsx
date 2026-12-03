"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { SiteSettings, ServiceItem } from "@/lib/seed-data";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { localizeService } from "@/lib/i18n/catalog";
import { AdminToast, useAdminToast, useSyncedState } from "./AdminUi";
import {
  Save,
  Loader2,
  Database,
  Camera,
  Mail,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Globe,
} from "lucide-react";

interface SystemStatus {
  activeBackend: "firebase" | "local";
  cloudinaryConfigured: boolean;
  smtpConfigured: boolean;
  firebaseAuthEnabled: boolean;
}

interface Props {
  initialSettings: SiteSettings;
  initialServices: ServiceItem[];
  systemStatus?: SystemStatus;
}

export function AdminSettingsClient({
  initialSettings,
  initialServices,
  systemStatus,
}: Props) {
  const router = useRouter();
  const { locale, dict } = useI18n();
  const fr = locale === "fr";
  const { toast, showToast, dismissToast } = useAdminToast();

  const [settings, setSettings] = useSyncedState<SiteSettings>(initialSettings);
  const [services, setServices] = useSyncedState<ServiceItem[]>(initialServices);
  const [isSaving, setIsSaving] = useState(false);
  const [togglingServiceId, setTogglingServiceId] = useState<string | null>(
    null
  );

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...settings, locale }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        settings?: SiteSettings;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || dict.admin.settingsPage.failedSave);
      }

      if (data.settings) {
        setSettings(data.settings);
      }
      showToast(dict.admin.settingsPage.savedSuccess, "success");
      router.refresh();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : dict.admin.settingsPage.failedSave;
      showToast(dict.admin.settingsPage.saveErrorPrefix + msg, "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleService = async (
    serviceId: string,
    currentEnabled: boolean
  ) => {
    setTogglingServiceId(serviceId);
    try {
      const res = await fetch(`/api/admin/services/${serviceId}/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isEnabled: !currentEnabled, locale }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        service?: ServiceItem;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || dict.admin.settingsPage.toggleError);
      }

      setServices((prev) =>
        prev.map((srv) =>
          srv.id === serviceId
            ? { ...srv, ...(data.service || {}), isEnabled: !currentEnabled }
            : srv
        )
      );
      showToast(
        !currentEnabled
          ? fr
            ? "Service publié sur le site."
            : "Service published live."
          : fr
            ? "Service masqué (brouillon)."
            : "Service moved to draft.",
        "success"
      );
      router.refresh();
    } catch (err: unknown) {
      showToast(
        err instanceof Error
          ? err.message
          : dict.admin.settingsPage.toggleError,
        "error"
      );
    } finally {
      setTogglingServiceId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <AdminToast toast={toast} onDismiss={dismissToast} />

      {/* System Health & Launch Readiness Grid */}
      {systemStatus && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {fr ? "Base de données" : "Database"}
              </span>
              <Database className="h-4 w-4 text-[#0F284E]" />
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>
                {systemStatus.activeBackend === "firebase"
                  ? "Firebase Firestore"
                  : "Local JSON Store"}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {fr ? "Médias Flotte" : "Fleet Media"}
              </span>
              <Camera className="h-4 w-4 text-[#0F284E]" />
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              {systemStatus.cloudinaryConfigured ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Cloudinary Live</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                  <span>{fr ? "À configurer" : "Pending Setup"}</span>
                </>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {dict.admin.dashboardPage.smtpDispatch}
              </span>
              <Mail className="h-4 w-4 text-[#0F284E]" />
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              {systemStatus.smtpConfigured ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  <span>{dict.admin.dashboardPage.configured}</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                  <span>{dict.admin.dashboardPage.fallbackMode}</span>
                </>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {fr ? "Authentification" : "Staff Auth"}
              </span>
              <ShieldCheck className="h-4 w-4 text-[#0F284E]" />
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>
                {systemStatus.firebaseAuthEnabled
                  ? "Firebase Auth"
                  : "Local HMAC"}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Company Contact Details */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-6"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-display text-lg font-bold text-[#0F284E]">
            {dict.admin.settingsPage.identityTitle}
          </h3>
          <Globe className="h-4 w-4 text-slate-400" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              {dict.admin.settingsPage.primaryPhone}
            </label>
            <input
              type="text"
              value={settings.phonePrimary}
              onChange={(e) =>
                setSettings({ ...settings, phonePrimary: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              {dict.admin.settingsPage.secondaryPhone}
            </label>
            <input
              type="text"
              value={settings.phoneSecondary}
              onChange={(e) =>
                setSettings({ ...settings, phoneSecondary: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              {dict.admin.settingsPage.whatsappDigits}
            </label>
            <input
              type="text"
              value={settings.whatsappNumber}
              onChange={(e) =>
                setSettings({ ...settings, whatsappNumber: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-mono text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              {dict.admin.settingsPage.officialEmail}
            </label>
            <input
              type="email"
              placeholder={dict.admin.settingsPage.officialEmailPlaceholder}
              value={settings.contactEmail}
              onChange={(e) =>
                setSettings({ ...settings, contactEmail: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            {dict.admin.settingsPage.physicalLocation}
          </label>
          <input
            type="text"
            value={settings.locationDisplay}
            onChange={(e) =>
              setSettings({ ...settings, locationDisplay: e.target.value })
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
          />
        </div>

        {/* Legal & Launch Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 cursor-pointer hover:border-[#0F284E]/40 transition-colors">
            <input
              type="checkbox"
              checked={settings.policiesApproved}
              onChange={(e) =>
                setSettings({ ...settings, policiesApproved: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 rounded accent-[#0F284E]"
            />
            <span className="text-xs font-semibold text-slate-800 leading-relaxed">
              {dict.admin.settingsPage.policiesApprovedLabel}
            </span>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 cursor-pointer hover:border-[#0F284E]/40 transition-colors">
            <input
              type="checkbox"
              checked={settings.demoModeActive}
              onChange={(e) =>
                setSettings({ ...settings, demoModeActive: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 rounded accent-[#0F284E]"
            />
            <span className="text-xs font-semibold text-slate-800 leading-relaxed">
              {fr
                ? "Afficher le bandeau de démonstration sur le site public"
                : "Show Demo Mode notice banner on public website"}
            </span>
          </label>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] px-5 py-2.5 text-xs font-bold text-white shadow-sm shadow-[#0F284E]/20 transition-all cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#FACC15]" />
            ) : (
              <Save className="h-4 w-4 text-[#FACC15]" />
            )}
            <span>
              {isSaving
                ? dict.admin.settingsPage.saving
                : dict.admin.settingsPage.saveSettings}
            </span>
          </button>
        </div>
      </form>

      {/* Services Management */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="font-display text-lg font-bold text-[#0F284E]">
            {dict.admin.settingsPage.serviceCatalogueTitle}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {dict.admin.settingsPage.serviceCatalogueDesc}
          </p>
        </div>

        <div className="space-y-2.5">
          {services.map((rawSrv) => {
            const srv = localizeService(rawSrv, locale);
            const isToggling = togglingServiceId === srv.id;
            return (
              <div
                key={srv.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 text-xs hover:bg-slate-50 transition-colors"
              >
                <div className="min-w-0">
                  <strong className="text-[#0F284E] font-bold block">
                    {srv.name}
                  </strong>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    {srv.shortSummary}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isToggling}
                  onClick={() => handleToggleService(srv.id, srv.isEnabled)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 font-bold text-[11px] shrink-0 transition-colors cursor-pointer disabled:opacity-50 border ${
                    srv.isEnabled
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {isToggling && <Loader2 className="h-3 w-3 animate-spin" />}
                  <span>
                    {srv.isEnabled
                      ? dict.admin.settingsPage.published
                      : dict.admin.settingsPage.unpublishedDraft}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
