import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { isFirebaseServerReady } from "@/lib/firebase/admin";
import { isFirebaseWebConfigured } from "@/lib/firebase/config";
import { getServerDictionary } from "@/lib/i18n/server";
import { getActiveDataBackend, repository } from "@/lib/repository";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [{ dict }, settings, services] = await Promise.all([
    getServerDictionary(),
    repository.getSettings(),
    repository.getServices(false),
  ]);

  const systemStatus = {
    activeBackend: getActiveDataBackend(),
    cloudinaryConfigured: isCloudinaryConfigured(),
    smtpConfigured: Boolean(
      process.env.SMTP_USER?.trim() && process.env.SMTP_APP_PASSWORD?.trim()
    ),
    firebaseAuthEnabled:
      isFirebaseWebConfigured() && isFirebaseServerReady(),
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0F284E]/60">
          {dict.admin.settingsPage.eyebrow}
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F284E] tracking-tight">
          {dict.admin.settingsPage.title}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          {dict.admin.settingsPage.subtitle}
        </p>
      </div>

      <AdminSettingsClient
        initialSettings={settings}
        initialServices={services}
        systemStatus={systemStatus}
      />
    </div>
  );
}
