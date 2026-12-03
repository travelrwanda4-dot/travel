import React from "react";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getAdminSession } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";
import { repository } from "@/lib/repository";
import { EnquiryDetailClient } from "@/components/admin/EnquiryDetailClient";
import { ArrowLeft, Clock } from "lucide-react";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function AdminEnquiryDetailPage({ params }: Props) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [{ locale, dict }, { id }] = await Promise.all([
    getServerDictionary(),
    params,
  ]);
  const enquiry = await repository.getEnquiryById(id);

  if (!enquiry) {
    notFound();
  }

  const [history, notes, notifications, vehicles] = await Promise.all([
    repository.getStatusHistoryForEnquiry(id),
    repository.getNotesForEnquiry(id),
    repository.getNotificationLogsForEnquiry(id),
    repository.getVehicles(),
  ]);

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Reference Header */}
      <div className="space-y-2">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0F284E] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{dict.admin.enquiryDetailPage.backToDashboard}</span>
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0F284E]/60">
              {dict.admin.enquiryDetailPage.eyebrow}
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F284E] tracking-tight">
              {enquiry.referenceCode}
            </h1>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3 py-1 text-xs text-slate-500 font-mono">
            <Clock className="h-3.5 w-3.5 text-[#0F284E]" />
            <span>
              {dict.admin.enquiryDetailPage.submittedPrefix}
              {new Date(enquiry.createdAt).toLocaleString(
                locale === "fr" ? "fr-FR" : "en-US",
                { timeZone: "Africa/Kigali" }
              )}{" "}
              (CAT)
            </span>
          </div>
        </div>
      </div>

      <EnquiryDetailClient
        enquiry={enquiry}
        history={history}
        notes={notes}
        notifications={notifications}
        adminEmail={session.email}
        vehicles={vehicles}
      />
    </div>
  );
}
