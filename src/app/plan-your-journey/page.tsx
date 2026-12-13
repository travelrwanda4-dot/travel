import React, { Suspense } from "react";
import { Metadata } from "next";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { repository } from "@/lib/repository";
import { getServerDictionary } from "@/lib/i18n/server";
import { localizeService, localizeVehicle } from "@/lib/i18n/catalog";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getServerDictionary();
  return {
    title: dict.metadata.bookingTitle,
    description: dict.metadata.bookingDescription,
  };
}

interface PlanYourJourneyPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function PlanYourJourneyPage({
  searchParams,
}: PlanYourJourneyPageProps) {
  const [{ locale, dict }, params, vehicles, services] = await Promise.all([
    getServerDictionary(),
    searchParams,
    repository.getVehicles({ onlyPublished: true }),
    repository.getServices(true),
  ]);
  const p = dict.booking.page;

  const serviceSlug = typeof params.service === "string" ? params.service : "";
  const vehicleSlug = typeof params.vehicle === "string" ? params.vehicle : "";
  const rawService = services.find((s) => s.slug === serviceSlug);
  const rawVehicle = vehicles.find((v) => v.slug === vehicleSlug);
  const preselectedService = rawService
    ? localizeService(rawService, locale)
    : undefined;
  const preselectedVehicle = rawVehicle
    ? localizeVehicle(rawVehicle, locale)
    : undefined;

  return (
    <div className="bg-[#F8FAFC] min-h-screen">
      {/* Compact Checkout Header */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#061226] via-[#0F284E] to-[#063726] text-white border-b border-[#10B981]/20">
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-8 md:pt-28 md:pb-10 text-center space-y-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FACC15]/45 bg-[#042419]/85 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#FACC15]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
            <span>{p.checkoutBadge}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
            {preselectedVehicle ? (
              <>
                {p.titleBookPrefix}
                <span className="text-[#FACC15]">
                  {preselectedVehicle.name}
                </span>
              </>
            ) : preselectedService ? (
              <>
                {p.titleBookPrefix}
                <span className="text-[#FACC15]">
                  {preselectedService.name}
                </span>
              </>
            ) : (
              <>
                {p.titleDefaultStart}
                <span className="text-[#FACC15]">{p.titleDefaultHighlight}</span>
              </>
            )}
          </h1>

          <p className="text-xs sm:text-sm text-slate-200 max-w-xl mx-auto">
            {p.subtitle}
          </p>
        </div>
      </section>

      {/* Simplified Checkout Form */}
      <div className="py-8 md:py-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="text-center py-16 text-sm font-bold text-[#0F284E]">
              {p.loadingCheckout}
            </div>
          }
        >
          <BookingWizard vehicles={vehicles} services={services} />
        </Suspense>
      </div>
    </div>
  );
}
