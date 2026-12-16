import React from "react";
import { Metadata } from "next";
import Link from "next/link";
import Image, { StaticImageData } from "next/image";
import {
  ArrowRight,
  Calendar,
  Car,
  Compass,
  MapPin,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import kigaliImg from "../../../public/kigali.jpeg";
import gorillaImg from "../../../public/gorilla.jpg";
import nyungweImg from "../../../public/nyungwe.jpeg";
import elephantImg from "../../../public/elephant.jpg";
import waterImg from "../../../public/water.webp";
import { getServerDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getServerDictionary();
  return {
    title: dict.metadata.travelRwandaTitle,
    description: dict.metadata.travelRwandaDescription,
  };
}

interface AttractionVisualTheme {
  image: StaticImageData;
  accentColor: string;
}

const ATTRACTION_VISUALS: Record<string, AttractionVisualTheme> = {
  "volcanoes-national-park": {
    image: gorillaImg,
    accentColor: "#10B981",
  },
  "nyungwe-national-park": {
    image: nyungweImg,
    accentColor: "#10B981",
  },
  "akagera-national-park": {
    image: elephantImg,
    accentColor: "#FACC15",
  },
  "lake-kivu": {
    image: waterImg,
    accentColor: "#10B981",
  },
};

export default async function TravelRwandaPage() {
  const { dict } = await getServerDictionary();
  const t = dict.travelRwanda;
  const whatsappUrl = `https://wa.me/250784129579?text=${encodeURIComponent(
    t.whatsappGreeting
  )}`;

  return (
    <div
      style={{ backgroundColor: "#F8FAFC", color: "#0F172A" }}
      className="w-full bg-[#F8FAFC] text-[#0F172A]"
    >
      {/* ARCHITECTURAL HERO */}
      <section
        style={{ backgroundColor: "#FFFFFF", borderBottom: "1px solid #E2E8F0" }}
        className="relative bg-white border-b border-[#E2E8F0] py-8 sm:py-12 md:py-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 lg:gap-12 items-center">
            {/* Left Editorial Copy */}
            <div className="lg:col-span-7 space-y-5">
              <div
                style={{
                  backgroundColor: "#ECFDF5",
                  border: "1px solid #A7F3D0",
                  color: "#063726",
                  width: "fit-content",
                  padding: "6px 14px",
                  borderRadius: "9999px",
                }}
                className="inline-flex items-center gap-2 rounded-full text-[11px] font-extrabold uppercase tracking-[0.18em]"
              >
                <span
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "9999px",
                    backgroundColor: "#10B981",
                  }}
                  className="inline-block shrink-0"
                />
                <span>{t.badge}</span>
              </div>

              <h1
                style={{ color: "#0F284E" }}
                className="text-3xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08]"
              >
                {t.titlePrefix}
                <span style={{ color: "#063726" }}>{t.titleHighlight}</span>
                <span style={{ color: "#FACC15" }}>.</span>
              </h1>

              <p
                style={{ color: "#475569" }}
                className="text-base sm:text-lg font-medium max-w-xl leading-relaxed"
              >
                {t.subtitle}
              </p>

              <div className="pt-1 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                <Link
                  href="/plan-your-journey?service=travel-rwanda"
                  style={{
                    backgroundColor: "#FACC15",
                    color: "#091A34",
                    padding: "13px 24px",
                    borderRadius: "12px",
                  }}
                  className="inline-flex items-center justify-center gap-3 rounded-xl min-h-[46px] text-xs sm:text-sm font-extrabold uppercase tracking-wider shadow-sm hover:opacity-95 active:scale-[0.98] transition-all group"
                >
                  <span>{t.planTripCta}</span>
                  <span
                    style={{
                      width: "24px",
                      height: "24px",
                      borderRadius: "9999px",
                      backgroundColor: "#091A34",
                      color: "#FACC15",
                    }}
                    className="inline-flex items-center justify-center shrink-0 transition-transform group-hover:translate-x-0.5"
                  >
                    <ArrowRight className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                </Link>

                <a
                  href="#major-attractions"
                  style={{
                    backgroundColor: "#FFFFFF",
                    color: "#0F284E",
                    border: "1px solid #CBD5E1",
                    padding: "13px 24px",
                    borderRadius: "12px",
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl min-h-[46px] text-xs sm:text-sm font-bold uppercase tracking-wider hover:bg-slate-50 active:scale-[0.98] transition-all"
                >
                  <Compass className="h-4 w-4 text-[#059669]" />
                  <span>{t.exploreAttractionsCta}</span>
                </a>
              </div>
            </div>

            {/* Right Nationwide Overview Card */}
            <div className="lg:col-span-5">
              <div
                style={{
                  background:
                    "linear-gradient(135deg, #091A34 0%, #0F284E 55%, #063726 100%)",
                  borderRadius: "24px",
                  border: "1px solid rgba(16, 185, 129, 0.25)",
                  padding: "28px",
                  color: "#FFFFFF",
                }}
                className="relative overflow-hidden shadow-xl"
              >
                <div className="space-y-4">
                  <div
                    className="flex items-center justify-between gap-2 pb-3"
                    style={{ borderBottom: "1px solid rgba(255,255,255,0.12)" }}
                  >
                    <span
                      style={{ color: "#FACC15" }}
                      className="text-[11px] font-extrabold uppercase tracking-[0.18em]"
                    >
                      {t.overviewTitle}
                    </span>
                    <span
                      style={{
                        backgroundColor: "rgba(16, 185, 129, 0.18)",
                        color: "#10B981",
                        padding: "4px 10px",
                        borderRadius: "9999px",
                      }}
                      className="text-[10px] font-extrabold uppercase tracking-wider shrink-0"
                    >
                      {t.overviewLocation}
                    </span>
                  </div>

                  {t.heroHighlights.map((item, idx) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-4 py-2.5"
                      style={
                        idx < t.heroHighlights.length - 1
                          ? { borderBottom: "1px solid rgba(255,255,255,0.1)" }
                          : undefined
                      }
                    >
                      <div className="flex items-center gap-3">
                        <span
                          style={{
                            width: "8px",
                            height: "8px",
                            borderRadius: "9999px",
                            backgroundColor: item.dot,
                            flexShrink: 0,
                          }}
                        />
                        <span
                          style={{ color: "#FFFFFF" }}
                          className="text-sm font-bold"
                        >
                          {item.label}
                        </span>
                      </div>
                      <span
                        style={{ color: "#CBD5E1" }}
                        className="text-xs font-medium text-right"
                      >
                        {item.detail}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KIGALI CITY GATEWAY FEATURE */}
      <section className="pt-8 sm:pt-12 md:pt-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#E2E8F0] bg-white overflow-hidden shadow-sm">
          <div className="h-1.5 w-full flex">
            <div style={{ backgroundColor: "#0F284E" }} className="w-1/2" />
            <div style={{ backgroundColor: "#10B981" }} className="w-1/2" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Kigali Visual Frame */}
            <div className="lg:col-span-5 p-3.5 sm:p-5">
              <div
                style={{ backgroundColor: "#091A34" }}
                className="group relative aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[260px] w-full overflow-hidden rounded-2xl flex flex-col justify-between p-4 sm:p-5"
              >
                <Image
                  src={kigaliImg}
                  alt={t.kigaliFeature.title}
                  fill
                  placeholder="blur"
                  loading="lazy"
                  decoding="async"
                  quality={75}
                  sizes="(max-width: 640px) 92vw, (max-width: 1024px) 95vw, 42vw"
                  className="object-cover object-center transition-transform duration-700 ease-out md:group-hover:scale-105"
                />

                <div
                  style={{
                    background:
                      "linear-gradient(to top, rgba(9, 26, 52, 0.72) 0%, rgba(9, 26, 52, 0.15) 55%, rgba(9, 26, 52, 0.35) 100%)",
                  }}
                  className="absolute inset-0 pointer-events-none"
                />

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span
                    style={{
                      backgroundColor: "rgba(9, 26, 52, 0.9)",
                      color: "#FACC15",
                      border: "1px solid rgba(250, 204, 21, 0.35)",
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider md:backdrop-blur-md"
                  >
                    <MapPin className="h-3 w-3" />
                    {t.kigaliFeature.region}
                  </span>
                </div>

                <div className="relative z-10 mt-auto pt-12">
                  <span
                    style={{
                      backgroundColor: "rgba(6, 55, 38, 0.92)",
                      color: "#FFFFFF",
                      border: "1px solid rgba(16, 185, 129, 0.4)",
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider md:backdrop-blur-md"
                  >
                    <Car className="h-3.5 w-3.5 text-[#10B981]" />
                    {t.kigaliFeature.driveTime}
                  </span>
                </div>
              </div>
            </div>

            {/* Kigali Content */}
            <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#059669]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{t.kigaliFeature.badge}</span>
                </div>

                <h2
                  style={{ color: "#0F284E" }}
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight"
                >
                  {t.kigaliFeature.title}
                </h2>

                <p
                  style={{ color: "#475569" }}
                  className="text-sm sm:text-base font-medium leading-relaxed"
                >
                  {t.kigaliFeature.subtitle}
                </p>

                <div className="pt-2 flex flex-wrap gap-2">
                  {t.kigaliFeature.highlights.map((highlight) => (
                    <span
                      key={highlight}
                      style={{
                        backgroundColor: "#F1F5F9",
                        color: "#0F284E",
                        border: "1px solid #E2E8F0",
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                      {highlight}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#E2E8F0]">
                <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  {t.kigaliFeature.driveTime}
                </span>

                <Link
                  href="/plan-your-journey?service=travel-rwanda"
                  style={{
                    backgroundColor: "#0F284E",
                    color: "#FFFFFF",
                    padding: "12px 22px",
                    borderRadius: "12px",
                  }}
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 min-h-[44px] text-xs font-extrabold uppercase tracking-wider shadow-xs hover:bg-[#1A3E72] active:scale-[0.98] transition-all group"
                >
                  <span>{t.kigaliFeature.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#FACC15] transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 MAJOR TOURIST ATTRACTIONS GRID */}
      <section
        id="major-attractions"
        className="content-auto py-10 sm:py-14 md:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 border-b border-[#E2E8F0] pb-6">
          <div>
            <span
              style={{ color: "#059669" }}
              className="text-xs font-extrabold uppercase tracking-[0.18em]"
            >
              {t.attractionsEyebrow}
            </span>
            <h2
              style={{ color: "#0F284E" }}
              className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1"
            >
              {t.attractionsTitle}
            </h2>
          </div>

          <div
            style={{
              backgroundColor: "#0F284E",
              color: "#FFFFFF",
              padding: "8px 16px",
              borderRadius: "9999px",
              width: "fit-content",
            }}
            className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider shrink-0"
          >
            <span
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "9999px",
                backgroundColor: "#FACC15",
              }}
              className="inline-block shrink-0"
            />
            <span>{t.attractionsBadge}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          {t.items.map((attraction) => {
            const visual =
              ATTRACTION_VISUALS[attraction.slug] ??
              ATTRACTION_VISUALS["volcanoes-national-park"];

            return (
              <article
                key={attraction.slug}
                className="group relative flex flex-col rounded-3xl border border-[#E2E8F0] bg-white overflow-hidden shadow-sm md:hover:border-[#0F284E] md:hover:shadow-2xl md:hover:-translate-y-1.5 transition-all duration-300"
              >
                {/* Top Dual-Tone Brand Accent */}
                <div className="h-1.5 w-full flex">
                  <div style={{ backgroundColor: "#0F284E" }} className="w-1/2" />
                  <div style={{ backgroundColor: "#063726" }} className="w-1/2" />
                </div>

                {/* Destination Photo Frame */}
                <div className="p-3.5 pb-0">
                  <div
                    style={{ backgroundColor: "#091A34" }}
                    className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl flex flex-col justify-between p-4"
                  >
                    <Image
                      src={visual.image}
                      alt={attraction.title}
                      fill
                      placeholder="blur"
                      loading="lazy"
                      decoding="async"
                      quality={75}
                      sizes="(max-width: 640px) 92vw, (max-width: 768px) 95vw, 48vw"
                      className="object-cover object-center transition-transform duration-700 ease-out md:group-hover:scale-105"
                    />

                    <div
                      style={{
                        background:
                          "linear-gradient(to top, rgba(9, 26, 52, 0.72) 0%, transparent 60%)",
                      }}
                      className="absolute inset-0 pointer-events-none"
                    />

                    {/* Top Row: Number & Badge */}
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <div
                        style={{
                          backgroundColor: "rgba(9, 26, 52, 0.9)",
                          color: "#FFFFFF",
                          border: "1px solid rgba(255,255,255,0.18)",
                          padding: "5px 12px",
                          borderRadius: "9999px",
                        }}
                        className="inline-flex items-center gap-2 md:backdrop-blur-md text-[11px] font-extrabold uppercase tracking-wider"
                      >
                        <span
                          style={{
                            width: "8px",
                            height: "8px",
                            borderRadius: "9999px",
                            backgroundColor: "#FACC15",
                          }}
                          className="inline-block shrink-0"
                        />
                        <span>
                          {attraction.number} · {attraction.badge}
                        </span>
                      </div>
                    </div>

                    {/* Bottom Row: Region Tag */}
                    <div className="relative z-10 mt-auto flex items-end justify-between gap-2">
                      <span
                        style={{
                          backgroundColor: "rgba(6, 55, 38, 0.92)",
                          color: "#FFFFFF",
                          border: "1px solid rgba(16, 185, 129, 0.4)",
                          padding: "5px 11px",
                          borderRadius: "8px",
                        }}
                        className="inline-flex items-center gap-1.5 md:backdrop-blur-md text-[11px] font-bold uppercase tracking-wider"
                      >
                        <MapPin className="h-3 w-3 text-[#10B981]" />
                        {attraction.region}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div>
                      <h3
                        style={{ color: "#0F284E" }}
                        className="text-xl sm:text-2xl font-extrabold tracking-tight group-hover:text-[#225193] transition-colors"
                      >
                        {attraction.title}
                      </h3>
                      <p
                        style={{ color: "#059669" }}
                        className="text-sm font-bold mt-1"
                      >
                        {attraction.tagline}
                      </p>
                    </div>

                    <p
                      style={{ color: "#475569" }}
                      className="text-sm font-medium leading-relaxed"
                    >
                      {attraction.description}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {attraction.highlights.map((highlight) => (
                        <span
                          key={highlight}
                          style={{
                            backgroundColor: "#F8FAFC",
                            color: "#0F284E",
                            border: "1px solid #E2E8F0",
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                        >
                          <span
                            style={{ backgroundColor: visual.accentColor }}
                            className="h-1.5 w-1.5 rounded-full shrink-0"
                          />
                          {highlight}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Metadata & Action Footer */}
                  <div className="space-y-4 pt-4 border-t border-[#E2E8F0]">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                          {t.driveFromKigaliLabel}
                        </span>
                        <span className="mt-0.5 inline-flex items-center gap-1.5 font-extrabold text-[#0F284E]">
                          <Car className="h-3.5 w-3.5 text-[#059669]" />
                          {attraction.driveTime}
                        </span>
                      </div>

                      <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                          {t.bestTimeLabel}
                        </span>
                        <span className="mt-0.5 inline-flex items-center gap-1.5 font-extrabold text-[#0F284E]">
                          <Calendar className="h-3.5 w-3.5 text-[#059669]" />
                          {attraction.bestSeason}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-bold text-[#475569]">
                        {attraction.recommendedVehicle}
                      </span>

                      <Link
                        href={attraction.href}
                        aria-label={`${t.bookAriaPrefix}${attraction.title}`}
                        style={{
                          backgroundColor: "#FACC15",
                          color: "#091A34",
                          padding: "11px 16px",
                          borderRadius: "12px",
                        }}
                        className="inline-flex shrink-0 items-center gap-2 text-xs font-extrabold uppercase tracking-wider shadow-xs transition-all hover:bg-[#EAB308]"
                      >
                        <span>{t.planVisitCta}</span>
                        <ArrowRight className="h-3.5 w-3.5 stroke-[3] transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* SEAMLESS GROUND TRANSPORT PILLARS */}
      <section className="content-auto pb-12 sm:pb-16 md:pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <span
            style={{ color: "#059669" }}
            className="text-xs font-extrabold uppercase tracking-[0.18em]"
          >
            {t.journeyPillarsEyebrow}
          </span>
          <h2
            style={{ color: "#0F284E" }}
            className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1"
          >
            {t.journeyPillarsTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {t.pillars.map((pillar) => (
            <div
              key={pillar.num}
              className="flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs"
            >
              <div className="flex items-center gap-3.5">
                <span
                  style={{
                    backgroundColor: pillar.bg,
                    color: "#FACC15",
                    width: "42px",
                    height: "42px",
                    borderRadius: "12px",
                  }}
                  className="flex shrink-0 items-center justify-center text-sm font-black shadow-xs"
                >
                  {pillar.num}
                </span>
                <h3
                  style={{ color: "#0F284E" }}
                  className="text-base sm:text-lg font-extrabold tracking-tight"
                >
                  {pillar.title}
                </h3>
              </div>
              <p
                style={{ color: "#475569" }}
                className="text-sm font-medium leading-relaxed"
              >
                {pillar.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CLOSING CTA BANNER */}
      <section className="content-auto max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20 md:pb-24">
        <div
          style={{
            background:
              "linear-gradient(135deg, #063726 0%, #072B2E 50%, #091A34 100%)",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            borderRadius: "24px",
          }}
          className="relative overflow-hidden p-6 sm:p-12 md:p-14 text-white shadow-lg md:shadow-2xl"
        >
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <div
                style={{
                  backgroundColor: "rgba(4, 36, 25, 0.85)",
                  border: "1px solid rgba(250, 204, 21, 0.45)",
                  color: "#FACC15",
                  width: "fit-content",
                  padding: "5px 14px",
                  borderRadius: "9999px",
                }}
                className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.18em]"
              >
                <span
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "9999px",
                    backgroundColor: "#FACC15",
                  }}
                  className="inline-block shrink-0"
                />
                <span>{t.closingBadge}</span>
              </div>
              <h2
                style={{ color: "#FFFFFF" }}
                className="text-3xl sm:text-4xl font-extrabold tracking-tight"
              >
                {t.closingTitle}
              </h2>
              <p
                style={{ color: "#E2E8F0" }}
                className="text-sm sm:text-base font-medium"
              >
                {t.closingSubtitle}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 shrink-0">
              <Link
                href="/plan-your-journey?service=travel-rwanda"
                style={{
                  backgroundColor: "#FACC15",
                  color: "#091A34",
                  padding: "14px 26px",
                  borderRadius: "12px",
                }}
                className="inline-flex items-center justify-center gap-2.5 min-h-[48px] text-xs sm:text-sm font-extrabold uppercase tracking-wider shadow-lg hover:opacity-95 active:scale-[0.98] transition-all"
              >
                <span>{dict.common.bookNow}</span>
                <ArrowRight className="h-4 w-4 stroke-[3]" />
              </Link>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  backgroundColor: "#10B981",
                  color: "#FFFFFF",
                  padding: "14px 24px",
                  borderRadius: "12px",
                }}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] text-xs sm:text-sm font-extrabold uppercase tracking-wider shadow-md hover:opacity-95 active:scale-[0.98] transition-all"
              >
                <MessageSquare className="h-4 w-4" />
                <span>{dict.common.whatsapp}</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
