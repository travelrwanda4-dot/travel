"use client";

import React, { useState, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { SafeVehicleImage } from "@/components/ui/SafeVehicleImage";
import { useSearchParams } from "next/navigation";
import { Vehicle, ServiceItem } from "@/lib/seed-data";
import { getVehicleAssetSlot } from "@/lib/assets";
import {
  Check,
  ArrowRight,
  Calendar,
  MapPin,
  Plane,
  Users,
  AlertCircle,
  MessageSquare,
  ShieldCheck,
  CarFront,
  Phone,
  Mail,
  UserCheck,
  KeyRound,
  Minus,
  Plus,
} from "lucide-react";
import { CLIENT_BUILD_VERSION } from "@/lib/client-version";
import { useI18n } from "@/components/i18n/LocaleProvider";
import {
  localizeAssetSlot,
  localizeService,
  localizeVehicle,
} from "@/lib/i18n/catalog";

interface Props {
  vehicles: Vehicle[];
  services: ServiceItem[];
}

interface CheckoutFormData {
  serviceType: string;
  preferredVehicleSlug: string;
  driverOption: "with-driver" | "self-drive";
  vehicleCount: number;
  pickupLocation: string;
  dropoffLocation: string;
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  passengerCount: number;
  airportDirection: "arrival" | "departure";
  flightNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  preferredContactMethod: "whatsapp" | "phone" | "email";
  customerNotes: string;
  privacyAccepted: boolean;
  website_url: string;
}

const emptySubscribe = () => () => {};
const getTodaySnapshot = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Kigali",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
const getServerTodaySnapshot = () => "";

function generateUuidV4(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function resolveInitialSelection(
  searchParams: URLSearchParams,
  vehicles: Vehicle[],
  services: ServiceItem[]
) {
  const sParam = searchParams.get("service");
  const vParam = searchParams.get("vehicle");
  const pParam = searchParams.get("pickup");
  const dropoffParam = searchParams.get("dropoff");
  const dParam = searchParams.get("date");
  const timeParam = searchParams.get("time");
  const passengersParam = searchParams.get("passengers");
  const carsParam = searchParams.get("cars");
  const driverParam = searchParams.get("driver");
  const audienceParam = searchParams.get("audience");

  const matchedVehicle = vParam
    ? vehicles.find((v) => v.slug === vParam)
    : undefined;

  const hasExplicitValidService = Boolean(
    sParam && services.some((s) => s.slug === sParam)
  );

  const vehicleDefaultService =
    matchedVehicle?.confirmedServices?.find((slug) =>
      services.some((s) => s.slug === slug)
    ) || null;

  const audienceDefaultService =
    audienceParam === "diaspora" &&
    services.some((s) => s.slug === "airport-transfer")
      ? "airport-transfer"
      : null;

  const fallbackService =
    services.find((s) => s.slug === "car-rental")?.slug ||
    services[0]?.slug ||
    "car-rental";

  const resolvedService = hasExplicitValidService
    ? (sParam as string)
    : vehicleDefaultService || audienceDefaultService || fallbackService;

  const parsedPassengers = passengersParam ? parseInt(passengersParam, 10) : NaN;
  const resolvedPassengers =
    Number.isInteger(parsedPassengers) && parsedPassengers >= 1
      ? Math.min(100, parsedPassengers)
      : 2;

  const parsedCars = carsParam ? parseInt(carsParam, 10) : NaN;
  const resolvedCars =
    Number.isInteger(parsedCars) && parsedCars >= 1
      ? Math.min(20, parsedCars)
      : 1;

  const resolvedDriver: "with-driver" | "self-drive" =
    driverParam === "self-drive" ? "self-drive" : "with-driver";

  const resolvedTime =
    timeParam && /^\d{2}:\d{2}$/.test(timeParam) ? timeParam : "10:00";

  return {
    serviceType: resolvedService,
    preferredVehicleSlug: matchedVehicle?.slug || "",
    driverOption: resolvedDriver,
    vehicleCount: resolvedCars,
    pickupLocation: pParam || "",
    dropoffLocation: dropoffParam || "",
    pickupDate: dParam || "",
    pickupTime: resolvedTime,
    passengerCount: resolvedPassengers,
  };
}

export function BookingWizard({ vehicles, services }: Props) {
  const searchParams = useSearchParams();
  const { locale, dict } = useI18n();
  const w = dict.booking.wizard;
  const idempotencyKeyRef = useRef<string>("");

  const localizedServices = services.map((s) => localizeService(s, locale));
  const localizedVehicles = vehicles.map((v) => localizeVehicle(v, locale));

  const minToday = useSyncExternalStore(
    emptySubscribe,
    getTodaySnapshot,
    getServerTodaySnapshot
  );

  const searchKey = searchParams.toString();
  const [lastSearchKey, setLastSearchKey] = useState(searchKey);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submittedReference, setSubmittedReference] = useState<string | null>(
    null
  );
  const [brokenVehicleImgPath, setBrokenVehicleImgPath] = useState<
    string | null
  >(null);

  const [formData, setFormData] = useState<CheckoutFormData>(() => {
    const resolved = resolveInitialSelection(searchParams, vehicles, services);
    return {
      serviceType: resolved.serviceType,
      preferredVehicleSlug: resolved.preferredVehicleSlug,
      driverOption: resolved.driverOption,
      vehicleCount: resolved.vehicleCount,
      pickupLocation: resolved.pickupLocation,
      dropoffLocation: resolved.dropoffLocation,
      pickupDate: resolved.pickupDate,
      pickupTime: resolved.pickupTime,
      returnDate: "",
      passengerCount: resolved.passengerCount,
      airportDirection: "arrival",
      flightNumber: "",
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      preferredContactMethod: "whatsapp",
      customerNotes: "",
      privacyAccepted: false,
      website_url: "",
    };
  });

  // Sync URL query parameters when user navigates across Book links while mounted
  if (searchKey !== lastSearchKey) {
    setLastSearchKey(searchKey);
    const resolved = resolveInitialSelection(searchParams, vehicles, services);
    const hasVehicleParam = Boolean(searchParams.get("vehicle"));
    const hasServiceParam = Boolean(searchParams.get("service"));
    const hasAudienceParam = Boolean(searchParams.get("audience"));
    const hasPickupParam = Boolean(searchParams.get("pickup"));
    const hasDropoffParam = Boolean(searchParams.get("dropoff"));
    const hasDateParam = Boolean(searchParams.get("date"));
    const hasTimeParam = Boolean(searchParams.get("time"));
    const hasPassengersParam = Boolean(searchParams.get("passengers"));
    const hasCarsParam = Boolean(searchParams.get("cars"));
    const hasDriverParam = Boolean(searchParams.get("driver"));

    setSubmittedReference(null);
    setSubmissionError(null);
    setFieldErrors({});
    setFormData((prev) => ({
      ...prev,
      serviceType:
        hasServiceParam || hasVehicleParam || hasAudienceParam || !searchKey
          ? resolved.serviceType
          : prev.serviceType,
      preferredVehicleSlug: hasVehicleParam
        ? resolved.preferredVehicleSlug
        : "",
      driverOption: hasDriverParam ? resolved.driverOption : prev.driverOption,
      vehicleCount: hasCarsParam ? resolved.vehicleCount : prev.vehicleCount,
      pickupLocation: hasPickupParam
        ? resolved.pickupLocation
        : prev.pickupLocation,
      dropoffLocation: hasDropoffParam
        ? resolved.dropoffLocation
        : prev.dropoffLocation,
      pickupDate: hasDateParam ? resolved.pickupDate : prev.pickupDate,
      pickupTime: hasTimeParam ? resolved.pickupTime : prev.pickupTime,
      passengerCount: hasPassengersParam
        ? resolved.passengerCount
        : prev.passengerCount,
    }));
  }

  const isApartment = formData.serviceType === "apartments";

  const selectedVehicle = localizedVehicles.find(
    (v) => v.slug === formData.preferredVehicleSlug
  );
  const selectedService = localizedServices.find(
    (s) => s.slug === formData.serviceType
  );
  const selectedVehicleSlotRaw = selectedVehicle
    ? getVehicleAssetSlot(selectedVehicle)
    : undefined;
  const selectedVehicleSlot = selectedVehicleSlotRaw
    ? localizeAssetSlot(selectedVehicleSlotRaw, locale)
    : undefined;
  const selectedVehicleImageSrc =
    selectedVehicle?.imageUrl || selectedVehicleSlot?.publicPath || null;
  const canShowSelectedVehicleImg = Boolean(
    selectedVehicleImageSrc && brokenVehicleImgPath !== selectedVehicleImageSrc
  );

  const updateField = <K extends keyof CheckoutFormData>(
    key: K,
    val: CheckoutFormData[K]
  ) => {
    setFormData((prev) => ({ ...prev, [key]: val }));
    setFieldErrors((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
    if (submissionError) setSubmissionError(null);
  };

  const validateCheckout = () => {
    const errors: Record<string, string> = {};
    let firstInvalidId: string | null = null;
    const setErr = (key: string, message: string) => {
      errors[key] = message;
      if (!firstInvalidId) firstInvalidId = key;
    };

    if (formData.pickupLocation.trim().length < 2) {
      setErr("pickupLocation", w.validation.pickupLocation);
    }
    if (!formData.pickupDate) {
      setErr("pickupDate", w.validation.pickupDate);
    }
    if (!/^\d{2}:\d{2}$/.test(formData.pickupTime)) {
      setErr("pickupTime", w.validation.pickupTime);
    }
    if (
      formData.returnDate &&
      formData.pickupDate &&
      formData.returnDate < formData.pickupDate
    ) {
      setErr("returnDate", w.validation.returnDateBeforePickup);
    }
    if (
      !Number.isInteger(formData.passengerCount) ||
      formData.passengerCount < 1 ||
      formData.passengerCount > 100
    ) {
      setErr("passengerCount", w.validation.passengerCount);
    }
    if (formData.customerName.trim().length < 2) {
      setErr("customerName", w.validation.customerName);
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.customerEmail.trim())) {
      setErr("customerEmail", w.validation.customerEmail);
    }
    if (formData.customerPhone.trim().length < 7) {
      setErr("customerPhone", w.validation.customerPhone);
    }
    if (!formData.privacyAccepted) {
      setErr("privacyAccepted", w.validation.privacyAccepted);
    }

    const firstKey = Object.keys(errors)[0];
    return {
      errors,
      firstInvalidId,
      summaryMessage: firstKey ? errors[firstKey] : null,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const { errors, firstInvalidId, summaryMessage } = validateCheckout();
    if (summaryMessage) {
      setFieldErrors(errors);
      setSubmissionError(summaryMessage);
      if (firstInvalidId && typeof document !== "undefined") {
        const el = document.getElementById(firstInvalidId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.focus({ preventScroll: true });
        }
      }
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = generateUuidV4();
    }

    setIsSubmitting(true);
    setSubmissionError(null);
    setFieldErrors({});

    const payload = {
      locale,
      idempotencyKey: idempotencyKeyRef.current,
      serviceType: formData.serviceType,
      preferredVehicleSlug: formData.preferredVehicleSlug || null,
      driverOption: isApartment ? null : formData.driverOption,
      vehicleCount: isApartment
        ? null
        : Math.min(20, Math.max(1, formData.vehicleCount || 1)),
      pickupLocation: formData.pickupLocation.trim(),
      dropoffLocation: formData.dropoffLocation.trim(),
      pickupDate: formData.pickupDate,
      pickupTime: formData.pickupTime,
      returnDate: formData.returnDate ? formData.returnDate : null,
      returnTime: null,
      passengerCount: Math.min(100, Math.max(1, formData.passengerCount || 1)),
      airportDirection:
        formData.serviceType === "airport-transfer"
          ? formData.airportDirection
          : null,
      flightNumber:
        formData.serviceType === "airport-transfer"
          ? formData.flightNumber.trim() || null
          : null,
      flightDateTime: null,
      eventDate: null,
      venues: null,
      approximateGuests: null,
      requestedVehicleCategories: [],
      decorationRequested: false,
      routeItinerarySummary: null,
      luggageTransportNotes: null,
      customerName: formData.customerName.trim(),
      customerEmail: formData.customerEmail.trim(),
      customerPhone: formData.customerPhone.trim(),
      preferredContactMethod: formData.preferredContactMethod,
      bookingForSomeoneElse: false,
      travellerName: null,
      travellerPhone: null,
      customerNotes: formData.customerNotes.trim() || null,
      privacyAccepted: true as const,
      website_url: formData.website_url,
    };

    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || w.validation.submitFailed);
      }

      setSubmittedReference(data.referenceCode);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : w.validation.serverError;
      setSubmissionError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Success View
  if (submittedReference) {
    const vehiclePhrase = selectedVehicle ? ` · ${selectedVehicle.name}` : "";
    const carsPhrase = !isApartment
      ? ` · ${formData.vehicleCount} ${
          formData.vehicleCount === 1 ? w.carSingular : w.carPlural
        } (${
          formData.driverOption === "self-drive" ? w.selfDrive : w.withDriver
        })`
      : "";
    const contactMethodLabel =
      formData.preferredContactMethod === "whatsapp"
        ? dict.common.whatsapp
        : formData.preferredContactMethod === "phone"
          ? w.contactOptions.phone
          : w.contactOptions.email;
    const waText = encodeURIComponent(
      `${w.success.whatsappIntro}${submittedReference}] — ${
        selectedService?.name || formData.serviceType
      }${vehiclePhrase}${carsPhrase}${w.success.whatsappOn}${formData.pickupDate}${w.success.whatsappFrom}${
        formData.pickupLocation
      }${w.success.whatsappClosing}`
    );

    return (
      <div
        data-v={CLIENT_BUILD_VERSION}
        className="rounded-3xl border border-[#E2E8F0] bg-white overflow-hidden shadow-xl max-w-xl mx-auto"
      >
        <div className="h-1.5 w-full flex">
          <div className="w-[40%] bg-[#0F284E]" />
          <div className="w-[35%] bg-[#063726]" />
          <div className="w-[25%] bg-[#FACC15]" />
        </div>

        <div className="p-7 sm:p-10 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#063726] text-[#FACC15] shadow-md">
            <Check className="h-7 w-7 stroke-[3]" />
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#063726]">
            {w.success.badge}
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F284E] leading-tight">
            {w.success.title}
          </h2>

          <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 max-w-sm mx-auto space-y-1">
            <span className="text-[11px] uppercase tracking-wider font-extrabold text-[#64748B]">
              {w.success.referenceLabel}
            </span>
            <p className="font-mono text-2xl font-extrabold text-[#0F284E] tracking-wider">
              {submittedReference}
            </p>
            <p className="text-xs font-bold text-[#063726]">
              {w.success.statusPrefix}
            </p>
          </div>

          {!isApartment && (
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
              <span className="rounded-full bg-[#0F284E]/8 px-3 py-1 text-[#0F284E]">
                {formData.vehicleCount}{" "}
                {formData.vehicleCount === 1 ? w.carSingular : w.carPlural}
              </span>
              <span className="rounded-full bg-[#063726]/10 px-3 py-1 text-[#063726]">
                {formData.driverOption === "self-drive"
                  ? w.selfDrive
                  : w.withDriver}
              </span>
            </div>
          )}

          <p className="text-sm text-[#475569] leading-relaxed">
            {w.success.dispatchBodyStart}
            <strong className="text-[#0F284E]">
              {formData.pickupLocation}
            </strong>
            {formData.dropoffLocation ? (
              <>
                {w.success.dispatchBodyTo}
                <strong className="text-[#0F284E]">
                  {formData.dropoffLocation}
                </strong>
              </>
            ) : (
              ""
            )}
            {w.success.dispatchBodyFor}
            <strong className="text-[#0F284E]">
              {formData.pickupDate} ({formData.pickupTime})
            </strong>
            {w.success.dispatchBodyVia}
            <strong className="text-[#0F284E]">{contactMethodLabel}</strong>.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={`https://wa.me/250784129579?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#10B981] hover:bg-[#059669] px-6 py-3 text-sm font-extrabold text-white shadow-sm transition-all"
            >
              <MessageSquare className="h-4 w-4" />
              <span>{w.success.whatsappCta}</span>
            </a>

            <button
              type="button"
              onClick={() => {
                idempotencyKeyRef.current = generateUuidV4();
                setSubmittedReference(null);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] px-5 py-3 text-sm font-bold text-[#0F284E] transition-colors cursor-pointer"
            >
              <span>{w.success.submitAnother}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const inputBaseClass =
    "w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#0F284E] focus:outline-none focus:ring-2 focus:ring-[#0F284E]/15 transition-all";
  const inputErrorClass =
    "border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-200";
  const errorTextClass =
    "mt-1 text-xs font-bold text-red-600 flex items-center gap-1";

  const driverSummaryText =
    formData.driverOption === "self-drive" ? w.selfDrive : w.withDriver;
  const carsSummaryText = `${formData.vehicleCount} ${
    formData.vehicleCount === 1 ? w.carSingular : w.carPlural
  }`;

  return (
    <form
      data-v={CLIENT_BUILD_VERSION}
      onSubmit={handleSubmit}
      noValidate
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
    >
      {/* Hidden Honeypot */}
      <input
        type="text"
        name="website_url"
        value={formData.website_url}
        onChange={(e) => updateField("website_url", e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
      />

      {/* LEFT COLUMN: SIMPLIFIED CHECKOUT FORM */}
      <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] bg-white shadow-sm overflow-hidden">
        <div className="h-1.5 w-full flex">
          <div className="w-[40%] bg-[#0F284E]" />
          <div className="w-[35%] bg-[#063726]" />
          <div className="w-[25%] bg-[#FACC15]" />
        </div>

        <div className="p-5 sm:p-7 space-y-6">
          {/* Selected Vehicle Quick Banner */}
          {selectedVehicle && (
            <div className="flex items-center gap-3.5 rounded-xl border border-[#0F284E]/15 bg-[#F8FAFC] p-3">
              {canShowSelectedVehicleImg && selectedVehicleImageSrc ? (
                <div className="relative h-14 w-20 shrink-0 rounded-lg overflow-hidden bg-white border border-[#E2E8F0]">
                  <SafeVehicleImage
                    src={selectedVehicleImageSrc}
                    alt={selectedVehicle.name}
                    className="object-cover"
                    onImageError={() =>
                      setBrokenVehicleImgPath(selectedVehicleImageSrc)
                    }
                  />
                </div>
              ) : (
                <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-[#0F284E]/10 text-[#0F284E]">
                  <CarFront className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#063726] block">
                  {w.selectedVehicle}
                </span>
                <p className="text-sm font-extrabold text-[#0F284E] truncate">
                  {selectedVehicle.name}
                </p>
              </div>
              <Link
                href="/fleet"
                className="text-xs font-bold text-[#0F284E] hover:underline shrink-0"
              >
                {w.viewAllVehicles}
              </Link>
            </div>
          )}

          {/* SECTION 1: SERVICE, VEHICLE, DRIVER & NUMBER OF CARS */}
          <div className="space-y-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0F284E] flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0F284E] text-[11px] text-[#FACC15]">
                1
              </span>
              <span>{w.section01Title}</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="serviceType"
                  className="block text-xs font-bold text-[#0F284E] mb-1.5"
                >
                  {w.transportServiceLabel}
                </label>
                <select
                  id="serviceType"
                  value={formData.serviceType}
                  onChange={(e) => {
                    const nextService = e.target.value;
                    updateField("serviceType", nextService);
                    if (
                      nextService === "chauffeur-service" ||
                      nextService === "airport-transfer"
                    ) {
                      updateField("driverOption", "with-driver");
                    }
                  }}
                  className={inputBaseClass}
                >
                  {localizedServices.map((srv) => (
                    <option key={srv.id} value={srv.slug}>
                      {srv.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="preferredVehicleSlug"
                  className="block text-xs font-bold text-[#0F284E] mb-1.5"
                >
                  {isApartment
                    ? w.apartmentsLabels.preferredVehicleLabel
                    : w.preferredVehicleLabel}
                </label>
                <select
                  id="preferredVehicleSlug"
                  value={formData.preferredVehicleSlug}
                  onChange={(e) =>
                    updateField("preferredVehicleSlug", e.target.value)
                  }
                  className={inputBaseClass}
                >
                  <option value="">
                    {isApartment
                      ? w.apartmentsLabels.noPreferenceOption
                      : w.noPreferenceOption}
                  </option>
                  {localizedVehicles.map((v) => (
                    <option key={v.id} value={v.slug}>
                      {v.name}
                      {v.passengerCapacity
                        ? ` (${v.passengerCapacity} ${dict.common.seatsLabel})`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* CRUCIAL RENTER PREFERENCES: DRIVER OPTION + NUMBER OF CARS + PASSENGERS */}
            {!isApartment ? (
              <div className="space-y-3.5">
                <div>
                  <span className="block text-xs font-bold text-[#0F284E] mb-1.5">
                    {w.driverOptionLabel}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => updateField("driverOption", "with-driver")}
                      aria-pressed={formData.driverOption === "with-driver"}
                      className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                        formData.driverOption === "with-driver"
                          ? "border-[#0F284E] bg-[#0F284E] text-white shadow-sm"
                          : "border-[#CBD5E1] bg-[#F8FAFC] text-[#0F284E] hover:bg-white"
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          formData.driverOption === "with-driver"
                            ? "bg-white/15 text-[#FACC15]"
                            : "bg-[#0F284E]/10 text-[#0F284E]"
                        }`}
                      >
                        <UserCheck className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-sm font-extrabold leading-tight">
                          {w.withDriver}
                        </span>
                        <span
                          className={`block text-[11px] leading-tight mt-0.5 ${
                            formData.driverOption === "with-driver"
                              ? "text-slate-200"
                              : "text-slate-500"
                          }`}
                        >
                          {w.withDriverDesc}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => updateField("driverOption", "self-drive")}
                      aria-pressed={formData.driverOption === "self-drive"}
                      className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                        formData.driverOption === "self-drive"
                          ? "border-[#063726] bg-[#063726] text-white shadow-sm"
                          : "border-[#CBD5E1] bg-[#F8FAFC] text-[#0F284E] hover:bg-white"
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          formData.driverOption === "self-drive"
                            ? "bg-white/15 text-[#FACC15]"
                            : "bg-[#0F284E]/10 text-[#0F284E]"
                        }`}
                      >
                        <KeyRound className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-sm font-extrabold leading-tight">
                          {w.selfDrive}
                        </span>
                        <span
                          className={`block text-[11px] leading-tight mt-0.5 ${
                            formData.driverOption === "self-drive"
                              ? "text-emerald-100"
                              : "text-slate-500"
                          }`}
                        >
                          {w.selfDriveDesc}
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Number of Cars + Passengers Steppers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="vehicleCount"
                      className="block text-xs font-bold text-[#0F284E] mb-1.5"
                    >
                      {w.vehicleCountLabel}
                    </label>
                    <div className="flex items-center rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            "vehicleCount",
                            Math.max(1, formData.vehicleCount - 1)
                          )
                        }
                        aria-label="Decrease number of cars"
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-white border border-[#E2E8F0] text-[#0F284E] hover:bg-slate-100 cursor-pointer"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        id="vehicleCount"
                        type="number"
                        min={1}
                        max={20}
                        value={formData.vehicleCount}
                        onChange={(e) => {
                          const parsed = parseInt(e.target.value, 10);
                          updateField(
                            "vehicleCount",
                            Number.isNaN(parsed)
                              ? 1
                              : Math.min(20, Math.max(1, parsed))
                          );
                        }}
                        className="w-full bg-transparent text-center font-mono text-sm font-extrabold text-[#0F284E] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            "vehicleCount",
                            Math.min(20, formData.vehicleCount + 1)
                          )
                        }
                        aria-label="Increase number of cars"
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-white border border-[#E2E8F0] text-[#0F284E] hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="passengerCount"
                      className="block text-xs font-bold text-[#0F284E] mb-1.5"
                    >
                      {w.passengerCountLabel}
                    </label>
                    <div className="flex items-center rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            "passengerCount",
                            Math.max(1, formData.passengerCount - 1)
                          )
                        }
                        aria-label="Decrease passengers"
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-white border border-[#E2E8F0] text-[#0F284E] hover:bg-slate-100 cursor-pointer"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        id="passengerCount"
                        type="number"
                        min={1}
                        max={100}
                        value={formData.passengerCount}
                        onChange={(e) => {
                          const parsed = parseInt(e.target.value, 10);
                          updateField(
                            "passengerCount",
                            Number.isNaN(parsed)
                              ? 1
                              : Math.min(100, Math.max(1, parsed))
                          );
                        }}
                        className="w-full bg-transparent text-center font-mono text-sm font-extrabold text-[#0F284E] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            "passengerCount",
                            Math.min(100, formData.passengerCount + 1)
                          )
                        }
                        aria-label="Increase passengers"
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-white border border-[#E2E8F0] text-[#0F284E] hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    {fieldErrors.passengerCount && (
                      <p className={errorTextClass}>
                        <AlertCircle className="h-3.5 w-3.5" />{" "}
                        {fieldErrors.passengerCount}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="passengerCount"
                  className="block text-xs font-bold text-[#0F284E] mb-1.5"
                >
                  {w.apartmentsLabels.passengerCountLabel}
                </label>
                <div className="relative max-w-xs">
                  <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#0F284E]" />
                  <input
                    id="passengerCount"
                    type="number"
                    min={1}
                    max={100}
                    value={formData.passengerCount}
                    onChange={(e) =>
                      updateField(
                        "passengerCount",
                        parseInt(e.target.value, 10) || 1
                      )
                    }
                    className={`${inputBaseClass} pl-10`}
                  />
                </div>
              </div>
            )}
          </div>

          <hr className="border-[#E2E8F0]" />

          {/* SECTION 2: ROUTE & DATES */}
          <div className="space-y-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0F284E] flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#063726] text-[11px] text-[#FACC15]">
                2
              </span>
              <span>{w.section02Title}</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="pickupLocation"
                  className="block text-xs font-bold text-[#0F284E] mb-1.5"
                >
                  {isApartment
                    ? w.apartmentsLabels.pickupLocationLabel
                    : w.pickupLocationLabel}
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#063726]" />
                  <input
                    id="pickupLocation"
                    type="text"
                    required
                    placeholder={
                      isApartment
                        ? w.apartmentsLabels.pickupLocationPlaceholder
                        : w.pickupLocationPlaceholder
                    }
                    value={formData.pickupLocation}
                    onChange={(e) =>
                      updateField("pickupLocation", e.target.value)
                    }
                    className={`${inputBaseClass} pl-10 ${
                      fieldErrors.pickupLocation ? inputErrorClass : ""
                    }`}
                  />
                </div>
                {fieldErrors.pickupLocation && (
                  <p className={errorTextClass}>
                    <AlertCircle className="h-3.5 w-3.5" />{" "}
                    {fieldErrors.pickupLocation}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="dropoffLocation"
                  className="block text-xs font-bold text-[#0F284E] mb-1.5"
                >
                  {isApartment
                    ? w.apartmentsLabels.dropoffLabel
                    : w.dropoffLabel}
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                  <input
                    id="dropoffLocation"
                    type="text"
                    placeholder={
                      isApartment
                        ? w.apartmentsLabels.dropoffPlaceholder
                        : w.dropoffPlaceholder
                    }
                    value={formData.dropoffLocation}
                    onChange={(e) =>
                      updateField("dropoffLocation", e.target.value)
                    }
                    className={`${inputBaseClass} pl-10`}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label
                  htmlFor="pickupDate"
                  className="block text-xs font-bold text-[#0F284E] mb-1.5"
                >
                  {isApartment
                    ? w.apartmentsLabels.pickupDateLabel
                    : w.pickupDateLabel}
                </label>
                <input
                  id="pickupDate"
                  type="date"
                  required
                  min={minToday}
                  value={formData.pickupDate}
                  onChange={(e) => updateField("pickupDate", e.target.value)}
                  className={`${inputBaseClass} ${
                    fieldErrors.pickupDate ? inputErrorClass : ""
                  }`}
                />
                {fieldErrors.pickupDate && (
                  <p className={errorTextClass}>
                    <AlertCircle className="h-3.5 w-3.5" />{" "}
                    {fieldErrors.pickupDate}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="pickupTime"
                  className="block text-xs font-bold text-[#0F284E] mb-1.5"
                >
                  {isApartment
                    ? w.apartmentsLabels.pickupTimeLabel
                    : w.pickupTimeLabel}
                </label>
                <input
                  id="pickupTime"
                  type="time"
                  required
                  value={formData.pickupTime}
                  onChange={(e) => updateField("pickupTime", e.target.value)}
                  className={`${inputBaseClass} ${
                    fieldErrors.pickupTime ? inputErrorClass : ""
                  }`}
                />
              </div>

              <div>
                <label
                  htmlFor="returnDate"
                  className="block text-xs font-bold text-[#0F284E] mb-1.5"
                >
                  {isApartment
                    ? w.apartmentsLabels.returnDateLabel
                    : w.returnDateLabel}
                </label>
                <input
                  id="returnDate"
                  type="date"
                  min={formData.pickupDate || minToday}
                  value={formData.returnDate}
                  onChange={(e) => updateField("returnDate", e.target.value)}
                  className={`${inputBaseClass} ${
                    fieldErrors.returnDate ? inputErrorClass : ""
                  }`}
                />
                {fieldErrors.returnDate && (
                  <p className={errorTextClass}>
                    <AlertCircle className="h-3.5 w-3.5" />{" "}
                    {fieldErrors.returnDate}
                  </p>
                )}
              </div>
            </div>

            {formData.serviceType === "airport-transfer" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 rounded-xl bg-sky-50/70 border border-sky-200/80 p-3.5">
                <div>
                  <span className="block text-xs font-bold text-[#0F284E] mb-1.5">
                    {w.directionLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => updateField("airportDirection", "arrival")}
                      className={`rounded-lg px-2.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                        formData.airportDirection === "arrival"
                          ? "bg-[#0F284E] text-white"
                          : "bg-white text-[#0F284E] border border-[#CBD5E1]"
                      }`}
                    >
                      {w.directionArrival}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateField("airportDirection", "departure")
                      }
                      className={`rounded-lg px-2.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                        formData.airportDirection === "departure"
                          ? "bg-[#0F284E] text-white"
                          : "bg-white text-[#0F284E] border border-[#CBD5E1]"
                      }`}
                    >
                      {w.directionDeparture}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="flightNumber"
                    className="block text-xs font-bold text-[#0F284E] mb-1.5"
                  >
                    {w.flightNumberLabel}
                  </label>
                  <div className="relative">
                    <Plane className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#0F284E]" />
                    <input
                      id="flightNumber"
                      type="text"
                      placeholder={w.flightNumberPlaceholder}
                      value={formData.flightNumber}
                      onChange={(e) =>
                        updateField("flightNumber", e.target.value)
                      }
                      className={`${inputBaseClass} bg-white pl-10`}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <hr className="border-[#E2E8F0]" />

          {/* SECTION 3: YOUR CONTACT DETAILS */}
          <div className="space-y-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0F284E] flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0F284E] text-[11px] text-[#FACC15]">
                3
              </span>
              <span>{w.section03Title}</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="customerName"
                  className="block text-xs font-bold text-[#0F284E] mb-1.5"
                >
                  {w.customerNameLabel}
                </label>
                <input
                  id="customerName"
                  type="text"
                  required
                  placeholder={w.customerNamePlaceholder}
                  value={formData.customerName}
                  onChange={(e) => updateField("customerName", e.target.value)}
                  className={`${inputBaseClass} ${
                    fieldErrors.customerName ? inputErrorClass : ""
                  }`}
                />
                {fieldErrors.customerName && (
                  <p className={errorTextClass}>
                    <AlertCircle className="h-3.5 w-3.5" />{" "}
                    {fieldErrors.customerName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="customerPhone"
                  className="block text-xs font-bold text-[#0F284E] mb-1.5"
                >
                  {w.customerPhoneLabel}
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#063726]" />
                  <input
                    id="customerPhone"
                    type="tel"
                    required
                    placeholder={w.customerPhonePlaceholder}
                    value={formData.customerPhone}
                    onChange={(e) =>
                      updateField("customerPhone", e.target.value)
                    }
                    className={`${inputBaseClass} pl-10 ${
                      fieldErrors.customerPhone ? inputErrorClass : ""
                    }`}
                  />
                </div>
                {fieldErrors.customerPhone && (
                  <p className={errorTextClass}>
                    <AlertCircle className="h-3.5 w-3.5" />{" "}
                    {fieldErrors.customerPhone}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
              <div>
                <label
                  htmlFor="customerEmail"
                  className="block text-xs font-bold text-[#0F284E] mb-1.5"
                >
                  {w.customerEmailLabel}
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                  <input
                    id="customerEmail"
                    type="email"
                    required
                    placeholder={w.customerEmailPlaceholder}
                    value={formData.customerEmail}
                    onChange={(e) =>
                      updateField("customerEmail", e.target.value)
                    }
                    className={`${inputBaseClass} pl-10 ${
                      fieldErrors.customerEmail ? inputErrorClass : ""
                    }`}
                  />
                </div>
                {fieldErrors.customerEmail && (
                  <p className={errorTextClass}>
                    <AlertCircle className="h-3.5 w-3.5" />{" "}
                    {fieldErrors.customerEmail}
                  </p>
                )}
              </div>

              <div>
                <span className="block text-xs font-bold text-[#0F284E] mb-1.5">
                  {w.preferredContactLabel}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "whatsapp", label: dict.common.whatsapp },
                      { id: "phone", label: w.contactOptions.phone },
                      { id: "email", label: w.contactOptions.email },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updateField("preferredContactMethod", opt.id)
                      }
                      className={`rounded-xl border px-2 py-2.5 text-xs font-bold transition-all cursor-pointer truncate ${
                        formData.preferredContactMethod === opt.id
                          ? "border-[#0F284E] bg-[#0F284E] text-white"
                          : "border-[#CBD5E1] bg-[#F8FAFC] text-[#0F284E] hover:bg-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="customerNotes"
                className="block text-xs font-bold text-[#0F284E] mb-1.5"
              >
                {w.customerNotesLabel}
              </label>
              <textarea
                id="customerNotes"
                rows={2}
                placeholder={w.customerNotesPlaceholder}
                value={formData.customerNotes}
                onChange={(e) => updateField("customerNotes", e.target.value)}
                className={inputBaseClass}
              />
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: STICKY SUMMARY & SUBMIT */}
      <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
        <div className="rounded-2xl border border-[#0F284E]/20 bg-white shadow-lg overflow-hidden">
          <div className="bg-gradient-to-br from-[#061226] via-[#0F284E] to-[#063726] p-5 text-white border-b-4 border-[#FACC15]">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#FACC15]">
              {w.summaryEyebrow}
            </span>
            <h3 className="mt-1 font-display text-lg font-extrabold text-white truncate">
              {selectedVehicle?.name ||
                selectedService?.name ||
                w.summaryFallbackTitle}
            </h3>
          </div>

          <div className="p-5 space-y-4">
            <dl className="space-y-2.5 text-xs">
              <div className="flex items-start justify-between gap-3 border-b border-[#F1F5F9] pb-2">
                <dt className="text-[#64748B] font-semibold">
                  {w.summaryLabels.service}
                </dt>
                <dd className="text-right font-extrabold text-[#0F284E]">
                  {selectedService?.name || formData.serviceType}
                </dd>
              </div>

              <div className="flex items-start justify-between gap-3 border-b border-[#F1F5F9] pb-2">
                <dt className="text-[#64748B] font-semibold">
                  {w.summaryLabels.vehicle}
                </dt>
                <dd className="text-right font-extrabold text-[#063726]">
                  {selectedVehicle?.name || w.bestMatchedVehicle}
                </dd>
              </div>

              {!isApartment && (
                <>
                  <div className="flex items-start justify-between gap-3 border-b border-[#F1F5F9] pb-2">
                    <dt className="text-[#64748B] font-semibold">
                      {w.summaryLabels.driver}
                    </dt>
                    <dd>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                          formData.driverOption === "self-drive"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-emerald-100 text-emerald-900"
                        }`}
                      >
                        {driverSummaryText}
                      </span>
                    </dd>
                  </div>

                  <div className="flex items-start justify-between gap-3 border-b border-[#F1F5F9] pb-2">
                    <dt className="text-[#64748B] font-semibold">
                      {w.summaryLabels.cars}
                    </dt>
                    <dd className="text-right font-extrabold text-[#0F284E]">
                      {carsSummaryText}
                    </dd>
                  </div>
                </>
              )}

              <div className="flex items-start justify-between gap-3 border-b border-[#F1F5F9] pb-2">
                <dt className="text-[#64748B] font-semibold">
                  {w.summaryLabels.route}
                </dt>
                <dd className="text-right font-bold text-[#0F172A] max-w-[210px]">
                  {formData.pickupLocation || w.enterPickupPrompt}
                  {formData.dropoffLocation && (
                    <span className="block text-[11px] text-[#64748B]">
                      &rarr; {formData.dropoffLocation}
                    </span>
                  )}
                </dd>
              </div>

              <div className="flex items-start justify-between gap-3 border-b border-[#F1F5F9] pb-2">
                <dt className="text-[#64748B] font-semibold">
                  {w.summaryLabels.pickup}
                </dt>
                <dd className="text-right font-bold text-[#0F284E] flex items-center gap-1 justify-end">
                  <Calendar className="h-3.5 w-3.5 text-[#10B981]" />
                  <span>
                    {formData.pickupDate || w.selectDatePrompt}{" "}
                    {formData.pickupDate ? w.atTimeWord : ""}{" "}
                    {formData.pickupTime}
                  </span>
                </dd>
              </div>

              {formData.returnDate && (
                <div className="flex items-start justify-between gap-3 border-b border-[#F1F5F9] pb-2">
                  <dt className="text-[#64748B] font-semibold">
                    {w.summaryLabels.return}
                  </dt>
                  <dd className="text-right font-bold text-[#0F172A]">
                    {formData.returnDate}
                  </dd>
                </div>
              )}

              <div className="flex items-start justify-between gap-3 border-b border-[#F1F5F9] pb-2">
                <dt className="text-[#64748B] font-semibold">
                  {w.summaryLabels.passengers}
                </dt>
                <dd className="text-right font-bold text-[#0F172A]">
                  {formData.passengerCount}{" "}
                  {formData.passengerCount === 1
                    ? w.passengerSingular
                    : w.passengerPlural}
                </dd>
              </div>

              <div className="flex items-center justify-between pt-1">
                <dt className="text-[#0F284E] font-extrabold">
                  {w.summaryLabels.upfrontDue}
                </dt>
                <dd className="rounded-full bg-[#10B981]/15 px-3 py-1 text-[11px] font-extrabold text-[#063726]">
                  {w.upfrontBadge}
                </dd>
              </div>
            </dl>

            {/* Privacy Consent */}
            <label
              className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer ${
                fieldErrors.privacyAccepted
                  ? "border-red-400 bg-red-50/40"
                  : "border-[#E2E8F0] bg-[#F8FAFC]"
              }`}
            >
              <input
                id="privacyAccepted"
                type="checkbox"
                required
                checked={formData.privacyAccepted}
                onChange={(e) =>
                  updateField("privacyAccepted", e.target.checked)
                }
                className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] text-[#0F284E] focus:ring-[#0F284E] cursor-pointer"
              />
              <span className="text-[11px] text-[#475569] leading-relaxed">
                {w.privacyConsent}
              </span>
            </label>

            {submissionError && (
              <div
                role="alert"
                className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 font-bold flex items-start gap-2"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{submissionError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0F284E] hover:bg-[#163B70] px-6 py-3.5 text-sm font-extrabold text-white shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <span>{isSubmitting ? w.submittingCta : w.submitCta}</span>
              <ArrowRight className="h-4 w-4 text-[#FACC15]" />
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#64748B]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
              <span>{w.fastDispatchNote}</span>
            </div>
          </div>
        </div>
      </aside>
    </form>
  );
}
