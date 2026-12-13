"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  EnquiryRecord,
  Vehicle,
  ServiceItem,
  InvoiceRecord,
  isContactMessageEnquiry,
} from "@/lib/seed-data";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { getServiceLabelBySlug } from "@/lib/i18n";
import { localizeService, localizeVehicle } from "@/lib/i18n/catalog";
import { InvoiceModal } from "./InvoiceModal";
import { AdminServiceBadge, getAdminServiceMeta } from "./AdminServiceBadge";
import {
  AdminModal,
  AdminToast,
  copyTextSafely,
  downloadCsvFile,
  getKigaliDateAnchors,
  getSafeDayDiff,
  useAdminToast,
  useSyncedState,
} from "./AdminUi";
import {
  Car,
  Plane,
  Clock,
  Calendar,
  MessageSquare,
  CheckCircle2,
  Search,
  Plus,
  Download,
  Receipt,
  Copy,
  RefreshCw,
  X,
  LayoutGrid,
  List,
  Columns3,
  UserCheck,
  CalendarDays,
  ShieldAlert,
  ArrowRight,
  Phone,
  StickyNote,
  MapPin,
  Loader2,
  Inbox,
  RotateCcw,
  ChevronDown,
  Mail,
} from "lucide-react";

interface Props {
  initialEnquiries: EnquiryRecord[];
  vehicles: Vehicle[];
  services: ServiceItem[];
  adminEmail: string;
  initialStatus?: string;
  initialSearch?: string;
}

type ViewMode = "cards" | "table" | "kanban" | "schedule";
type TypeFilter = "all" | "bookings" | "messages";
type SortBy = "pickupAsc" | "pickupDesc" | "createdDesc" | "passengers";

const CUSTOM_VEHICLE_SENTINEL = "__custom__";

function getErrMsg(err: unknown, fallback = "Unexpected error"): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

function stripLeadingPlus(text: string): string {
  return text.replace(/^\+\s*/, "");
}

function createEmptyNewBooking(defaultPickup: string, todayYmd: string) {
  return {
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    preferredContactMethod: "whatsapp" as "whatsapp" | "phone" | "email",
    serviceType: "car-rental",
    status: "Confirmed" as EnquiryRecord["status"],
    pickupLocation: defaultPickup,
    dropoffLocation: "",
    pickupDate: todayYmd,
    pickupTime: "10:00",
    returnDate: "",
    returnTime: "10:00",
    passengerCount: 1,
    assignedVehicleId: "",
    assignedVehicleName: "",
    driverName: "",
    driverPhone: "",
    quotedPriceRwf: "",
    flightNumber: "",
    customerNotes: "",
    bookingForSomeoneElse: false,
    travellerName: "",
    travellerPhone: "",
  };
}

function filterAndSortEnquiries(params: {
  enquiries: EnquiryRecord[];
  vehicles: Vehicle[];
  locale: "en" | "fr";
  typeFilter: TypeFilter;
  searchQuery: string;
  statusFilter: string;
  serviceFilter: string;
  assignmentFilter: string;
  dateFilter: string;
  sortBy: SortBy;
  today: string;
  next7Days: string;
}): EnquiryRecord[] {
  const {
    enquiries,
    vehicles,
    locale,
    typeFilter,
    searchQuery,
    statusFilter,
    serviceFilter,
    assignmentFilter,
    dateFilter,
    sortBy,
    today,
    next7Days,
  } = params;

  const getLocalizedVehicle = (rawName?: string | null) => {
    if (!rawName) return "";
    const matched = vehicles.find((v) => v.name === rawName);
    return matched ? localizeVehicle(matched, locale).name : rawName;
  };

  let result = [...enquiries];

  if (typeFilter === "bookings") {
    result = result.filter((e) => !isContactMessageEnquiry(e));
  } else if (typeFilter === "messages") {
    result = result.filter((e) => isContactMessageEnquiry(e));
  }

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim();
    result = result.filter((e) => {
      const localizedVehicleName = getLocalizedVehicle(e.assignedVehicleName);
      const flight =
        typeof e.serviceSpecificData?.flightNumber === "string"
          ? e.serviceSpecificData.flightNumber
          : "";
      const topic =
        typeof e.serviceSpecificData?.topic === "string"
          ? e.serviceSpecificData.topic
          : "";
      const message =
        typeof e.serviceSpecificData?.message === "string"
          ? e.serviceSpecificData.message
          : "";
      return (
        e.referenceCode.toLowerCase().includes(q) ||
        e.customerName.toLowerCase().includes(q) ||
        e.customerPhone.toLowerCase().includes(q) ||
        e.customerEmail.toLowerCase().includes(q) ||
        e.pickupLocation.toLowerCase().includes(q) ||
        (e.dropoffLocation && e.dropoffLocation.toLowerCase().includes(q)) ||
        (e.assignedVehicleName &&
          e.assignedVehicleName.toLowerCase().includes(q)) ||
        (localizedVehicleName &&
          localizedVehicleName.toLowerCase().includes(q)) ||
        (flight && flight.toLowerCase().includes(q)) ||
        (topic && topic.toLowerCase().includes(q)) ||
        (message && message.toLowerCase().includes(q))
      );
    });
  }

  if (statusFilter !== "all") {
    result = result.filter(
      (e) => e.status.toLowerCase() === statusFilter.toLowerCase()
    );
  }

  if (serviceFilter !== "all") {
    result = result.filter(
      (e) => e.serviceType.toLowerCase() === serviceFilter.toLowerCase()
    );
  }

  if (assignmentFilter === "assigned") {
    result = result.filter((e) => Boolean(e.assignedVehicleName));
  } else if (assignmentFilter === "unassigned") {
    result = result.filter(
      (e) =>
        !isContactMessageEnquiry(e) &&
        !e.assignedVehicleName &&
        e.serviceType !== "apartments" &&
        e.status !== "Cancelled" &&
        e.status !== "Completed"
    );
  }

  if (dateFilter === "today") {
    result = result.filter((e) => e.pickupDate === today);
  } else if (dateFilter === "upcoming7") {
    result = result.filter(
      (e) => e.pickupDate >= today && e.pickupDate <= next7Days
    );
  } else if (dateFilter === "past") {
    result = result.filter((e) => e.pickupDate < today);
  }

  return [...result].sort((a, b) => {
    if (sortBy === "pickupAsc") {
      return `${a.pickupDate} ${a.pickupTime}`.localeCompare(
        `${b.pickupDate} ${b.pickupTime}`
      );
    }
    if (sortBy === "pickupDesc") {
      return `${b.pickupDate} ${b.pickupTime}`.localeCompare(
        `${a.pickupDate} ${a.pickupTime}`
      );
    }
    if (sortBy === "createdDesc") {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (sortBy === "passengers") {
      return b.passengerCount - a.passengerCount;
    }
    return 0;
  });
}

export function AdminBookingsDashboard({
  initialEnquiries,
  vehicles,
  services,
  initialStatus,
  initialSearch,
}: Props) {
  const router = useRouter();
  const { locale, dict } = useI18n();
  const db = dict.admin.bookingsDashboard;
  const ed = dict.admin.enquiryDetailClient;
  const dateLocale = locale === "fr" ? "fr-FR" : "en-US";
  const { toast, showToast, dismissToast } = useAdminToast();

  const getDisplayVehicleName = useCallback(
    (rawName?: string | null) => {
      if (!rawName) return "";
      const matched = vehicles.find((v) => v.name === rawName);
      return matched ? localizeVehicle(matched, locale).name : rawName;
    },
    [vehicles, locale]
  );

  const [enquiries, setEnquiries] = useSyncedState<EnquiryRecord[]>(initialEnquiries);
  const [dateAnchors] = useState(getKigaliDateAnchors);
  const [kigaliClock, setKigaliClock] = useState<string>("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("cards");

  // Live Kigali clock (client-only to prevent hydration mismatch)
  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat(
          locale === "fr" ? "fr-FR" : "en-GB",
          {
            timeZone: "Africa/Kigali",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          }
        ).format(new Date());
        setKigaliClock(`${formatted} CAT`);
      } catch {
        setKigaliClock("CAT");
      }
    };
    updateClock();
    const interval = setInterval(updateClock, 30000);
    return () => clearInterval(interval);
  }, [locale]);

  // Filters & Search
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [searchQuery, setSearchQuery] = useState(initialSearch || "");
  const [statusFilter, setStatusFilter] = useState<string>(
    initialStatus || "all"
  );
  const [serviceFilter, setServiceFilter] = useState<string>("all");
  const [assignmentFilter, setAssignmentFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortBy>("createdDesc");

  // Modals state
  const [isNewBookingModalOpen, setIsNewBookingModalOpen] = useState(false);
  const [assigningEnquiry, setAssigningEnquiry] =
    useState<EnquiryRecord | null>(null);
  const [quickNoteEnquiry, setQuickNoteEnquiry] =
    useState<EnquiryRecord | null>(null);

  // Assign modal state (properly separates dropdown selection from custom vehicle input!)
  const [assignVehicleChoice, setAssignVehicleChoice] = useState("");
  const [assignCustomVehicleName, setAssignCustomVehicleName] = useState("");
  const [assignVehicleId, setAssignVehicleId] = useState("");
  const [assignDriverName, setAssignDriverName] = useState("");
  const [assignDriverPhone, setAssignDriverPhone] = useState("");
  const [isAssigning, setIsAssigning] = useState(false);

  // Quick note modal state
  const [quickNoteText, setQuickNoteText] = useState("");
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);

  // Invoice modal state
  const [invoiceToView, setInvoiceToView] = useState<InvoiceRecord | null>(null);
  const [loadingInvoiceId, setLoadingInvoiceId] = useState<string | null>(null);

  // Per-row status updating indicator
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  // Expanded 1-line card IDs ("View more" toggle)
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const toggleCardExpanded = (id: string) =>
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));

  // New Booking Modal Form
  const [newBookingData, setNewBookingData] = useState(() =>
    createEmptyNewBooking(
      db.newBookingModal.defaultPickupLocation,
      dateAnchors.today
    )
  );
  const [isSubmittingNewBooking, setIsSubmittingNewBooking] = useState(false);

  const openNewBookingModal = () => {
    setNewBookingData(
      createEmptyNewBooking(
        db.newBookingModal.defaultPickupLocation,
        dateAnchors.today
      )
    );
    setIsNewBookingModalOpen(true);
  };

  const openAssignModal = (enq: EnquiryRecord) => {
    setAssigningEnquiry(enq);
    const existingName = enq.assignedVehicleName || "";
    const matched = vehicles.find((v) => v.name === existingName);
    if (!existingName) {
      setAssignVehicleChoice("");
      setAssignCustomVehicleName("");
      setAssignVehicleId("");
    } else if (matched) {
      setAssignVehicleChoice(matched.name);
      setAssignCustomVehicleName("");
      setAssignVehicleId(matched.id);
    } else {
      setAssignVehicleChoice(CUSTOM_VEHICLE_SENTINEL);
      setAssignCustomVehicleName(existingName);
      setAssignVehicleId("custom");
    }
    setAssignDriverName(enq.driverName || "");
    setAssignDriverPhone(enq.driverPhone || "");
  };

  const resolvedAssignVehicleName =
    assignVehicleChoice === CUSTOM_VEHICLE_SENTINEL
      ? assignCustomVehicleName.trim()
      : assignVehicleChoice.trim();

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/admin/enquiries", { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as {
        enquiries?: EnquiryRecord[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.enquiries)) {
        throw new Error(data.error || "Failed to refresh bookings");
      }
      setEnquiries(data.enquiries);
      router.refresh();
      showToast(db.refreshedToast, "success");
    } catch (err: unknown) {
      showToast(getErrMsg(err, "Failed to refresh bookings"), "error");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleOpenInvoiceForBooking = async (enquiryId: string) => {
    setLoadingInvoiceId(enquiryId);
    try {
      const res = await fetch("/api/admin/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enquiryId, action: "generate" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load invoice");
      setInvoiceToView(data.invoice);
    } catch (err: unknown) {
      showToast(
        (locale === "fr" ? "Erreur facture : " : "Invoice error: ") +
          getErrMsg(err),
        "error"
      );
    } finally {
      setLoadingInvoiceId(null);
    }
  };

  const resetAllFilters = () => {
    setTypeFilter("all");
    setStatusFilter("all");
    setServiceFilter("all");
    setAssignmentFilter("all");
    setDateFilter("all");
    setSearchQuery("");
  };

  const hasActiveFilters =
    typeFilter !== "all" ||
    statusFilter !== "all" ||
    serviceFilter !== "all" ||
    assignmentFilter !== "all" ||
    dateFilter !== "all" ||
    searchQuery.trim().length > 0;

  // Status Badges
  const getStatusBadge = (status: EnquiryRecord["status"]) => {
    switch (status) {
      case "New":
        return {
          bg: "bg-amber-50 text-amber-900 border-amber-300",
          dot: "bg-amber-500",
          label: db.statuses.NewBadge,
        };
      case "Contacted":
        return {
          bg: "bg-sky-50 text-sky-900 border-sky-300",
          dot: "bg-sky-500",
          label: db.statuses.Contacted,
        };
      case "Quoted":
        return {
          bg: "bg-violet-50 text-violet-900 border-violet-300",
          dot: "bg-violet-500",
          label: db.statuses.Quoted,
        };
      case "Confirmed":
        return {
          bg: "bg-emerald-50 text-emerald-900 border-emerald-300",
          dot: "bg-emerald-500",
          label: db.statuses.Confirmed,
        };
      case "Completed":
        return {
          bg: "bg-slate-100 text-slate-700 border-slate-300",
          dot: "bg-slate-400",
          label: db.statuses.Completed,
        };
      case "Cancelled":
        return {
          bg: "bg-rose-50 text-rose-800 border-rose-300",
          dot: "bg-rose-500",
          label: db.statuses.Cancelled,
        };
      default:
        return {
          bg: "bg-slate-100 text-slate-700 border-slate-300",
          dot: "bg-slate-400",
          label: status,
        };
    }
  };

  const getServiceIcon = (serviceType: string) => {
    const { Icon, iconColorClass } = getAdminServiceMeta(serviceType);
    return <Icon className={`h-3.5 w-3.5 shrink-0 ${iconColorClass}`} />;
  };

  const getServiceName = (serviceType: string) => {
    const s = services.find(
      (srv) => srv.slug === serviceType || srv.id === serviceType
    );
    if (s) return localizeService(s, locale).name;
    return getServiceLabelBySlug(serviceType, dict);
  };

  const getProximityBadge = (dateStr: string) => {
    const { today, tomorrow } = dateAnchors;
    if (!dateStr) return null;

    if (dateStr === today) {
      return (
        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-800 border border-rose-200">
          {db.proximity.today}
        </span>
      );
    }
    if (dateStr === tomorrow) {
      return (
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-900 border border-amber-300">
          {db.proximity.tomorrow}
        </span>
      );
    }
    const diffDays = getSafeDayDiff(dateStr, today);
    if (diffDays === null) return null;

    if (diffDays < 0) {
      return (
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 border border-slate-200">
          {db.proximity.past}
        </span>
      );
    }

    return (
      <span className="rounded-full bg-[#0F284E]/8 px-2 py-0.5 text-[10px] font-bold text-[#0F284E] border border-[#0F284E]/15">
        {db.proximity.inDaysPrefix}
        {diffDays}
        {db.proximity.inDaysSuffix}
      </span>
    );
  };

  // Status Change Handler
  const handleQuickStatusChange = async (
    enquiryId: string,
    newStatus: EnquiryRecord["status"]
  ) => {
    setUpdatingStatusId(enquiryId);
    try {
      const statusLabel =
        (db.statuses as Record<string, string>)[newStatus] || newStatus;
      const res = await fetch(`/api/admin/enquiries/${enquiryId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          note: `${db.quickStatusNotePrefix}${statusLabel}${db.quickStatusNoteSuffix}`,
          locale,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || ed.failedUpdateStatus);

      setEnquiries((prev) =>
        prev.map((e) => (e.id === enquiryId ? { ...e, status: newStatus } : e))
      );
      showToast(`${db.statusUpdatedPrefix}${statusLabel}`, "success");
      router.refresh();
    } catch (err: unknown) {
      showToast(db.errorUpdatingStatus + getErrMsg(err), "error");
    } finally {
      setUpdatingStatusId(null);
    }
  };

  // Assign Vehicle Handler
  const handleAssignVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningEnquiry || !resolvedAssignVehicleName) return;

    setIsAssigning(true);
    try {
      const displayVehicleName = getDisplayVehicleName(
        resolvedAssignVehicleName
      );
      const effectiveVehicleId =
        assignVehicleChoice === CUSTOM_VEHICLE_SENTINEL
          ? "custom"
          : assignVehicleId || "custom";

      const res = await fetch(
        `/api/admin/enquiries/${assigningEnquiry.id}/assign`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            vehicleId: effectiveVehicleId,
            vehicleName: resolvedAssignVehicleName,
            driverName: assignDriverName.trim(),
            driverPhone: assignDriverPhone.trim(),
            note: `${db.assignNotePrefix}${displayVehicleName}${
              assignDriverName.trim()
                ? ` (${db.assignNoteDriverPrefix}${assignDriverName.trim()})`
                : ""
            }`,
            locale,
          }),
        }
      );

      const data = (await res.json().catch(() => ({}))) as {
        enquiry?: EnquiryRecord;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || ed.failedAssignVehicle);

      setEnquiries((prev) =>
        prev.map((item) =>
          item.id === assigningEnquiry.id
            ? {
                ...item,
                assignedVehicleId: effectiveVehicleId,
                assignedVehicleName: resolvedAssignVehicleName,
                driverName: assignDriverName.trim() || null,
                driverPhone: assignDriverPhone.trim() || null,
              }
            : item
        )
      );

      showToast(
        `${db.assignedToastPrefix}${displayVehicleName}${db.assignedToastMid}${assigningEnquiry.referenceCode}`,
        "success"
      );
      setAssigningEnquiry(null);
      router.refresh();
    } catch (err: unknown) {
      showToast(db.errorGeneric + getErrMsg(err), "error");
    } finally {
      setIsAssigning(false);
    }
  };

  // Quick Note Handler
  const handleQuickNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickNoteEnquiry || !quickNoteText.trim()) return;

    setIsSubmittingNote(true);
    try {
      const res = await fetch(
        `/api/admin/enquiries/${quickNoteEnquiry.id}/notes`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ body: quickNoteText.trim(), locale }),
        }
      );

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || ed.failedAddNote);

      showToast(`${db.noteAddedPrefix}${quickNoteEnquiry.referenceCode}`);
      setQuickNoteEnquiry(null);
      setQuickNoteText("");
    } catch (err: unknown) {
      showToast(db.errorAddingNote + getErrMsg(err), "error");
    } finally {
      setIsSubmittingNote(false);
    }
  };

  // Create Manual Booking Handler
  const handleCreateNewBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingNewBooking(true);

    try {
      const res = await fetch("/api/admin/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: newBookingData.customerName,
          customerPhone: newBookingData.customerPhone,
          customerEmail: newBookingData.customerEmail,
          preferredContactMethod: newBookingData.preferredContactMethod,
          serviceType: newBookingData.serviceType,
          pickupLocation: newBookingData.pickupLocation,
          dropoffLocation: newBookingData.dropoffLocation,
          pickupDate: newBookingData.pickupDate,
          pickupTime: newBookingData.pickupTime,
          returnDate: newBookingData.returnDate || null,
          returnTime: newBookingData.returnDate
            ? newBookingData.returnTime || null
            : null,
          passengerCount: newBookingData.passengerCount,
          assignedVehicleId: newBookingData.assignedVehicleId || null,
          assignedVehicleName: newBookingData.assignedVehicleName || null,
          driverName: newBookingData.driverName || null,
          driverPhone: newBookingData.driverPhone || null,
          quotedPriceRwf: newBookingData.quotedPriceRwf || null,
          serviceSpecificData: newBookingData.flightNumber.trim()
            ? { flightNumber: newBookingData.flightNumber.trim() }
            : {},
          customerNotes: newBookingData.customerNotes || null,
          bookingForSomeoneElse: newBookingData.bookingForSomeoneElse,
          travellerName: newBookingData.travellerName || null,
          travellerPhone: newBookingData.travellerPhone || null,
          status: newBookingData.status,
          locale,
        }),
      });

      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || dict.admin.apiErrors.failedCreateBooking);

      setEnquiries((prev) => [data.enquiry, ...prev]);
      showToast(`${db.newBookingCreatedPrefix}${data.enquiry.referenceCode}`);
      setIsNewBookingModalOpen(false);
      router.refresh();
    } catch (err: unknown) {
      showToast(db.errorCreatingBooking + getErrMsg(err), "error");
    } finally {
      setIsSubmittingNewBooking(false);
    }
  };

  // Filtering & Sorting
  const { today: anchorToday, next7Days: anchorNext7Days } = dateAnchors;
  const filteredEnquiries = useMemo(
    () =>
      filterAndSortEnquiries({
        enquiries,
        vehicles,
        locale,
        typeFilter,
        searchQuery,
        statusFilter,
        serviceFilter,
        assignmentFilter,
        dateFilter,
        sortBy,
        today: anchorToday,
        next7Days: anchorNext7Days,
      }),
    [
      enquiries,
      vehicles,
      locale,
      typeFilter,
      searchQuery,
      statusFilter,
      serviceFilter,
      assignmentFilter,
      dateFilter,
      sortBy,
      anchorToday,
      anchorNext7Days,
    ]
  );

  // Safe UTF-8 CSV Export
  const handleExportCsv = () => {
    const rows = filteredEnquiries.map((e) => [
      e.referenceCode,
      e.customerName,
      e.customerPhone,
      e.customerEmail,
      getServiceName(e.serviceType),
      getStatusBadge(e.status).label,
      e.pickupDate,
      e.pickupTime,
      e.pickupLocation,
      e.dropoffLocation || "",
      e.passengerCount,
      getDisplayVehicleName(e.assignedVehicleName) || db.csvUnassigned,
      e.driverName || dict.common.notApplicable,
      e.driverPhone || dict.common.notApplicable,
      e.quotedPriceRwf || "",
      e.createdAt,
    ]);

    downloadCsvFile(
      `${db.csvFilenamePrefix}${dateAnchors.today}.csv`,
      db.csvHeaders,
      rows
    );
    showToast(db.csvExportedToast, "info");
  };

  // Aggregate Stats
  const stats = useMemo(() => {
    const { today } = dateAnchors;
    const total = enquiries.length;
    const messageCount = enquiries.filter((e) =>
      isContactMessageEnquiry(e)
    ).length;
    const bookingCount = total - messageCount;
    const newCount = enquiries.filter((e) => e.status === "New").length;
    const contactedCount = enquiries.filter(
      (e) => e.status === "Contacted"
    ).length;
    const quotedCount = enquiries.filter((e) => e.status === "Quoted").length;
    const confirmedCount = enquiries.filter(
      (e) => e.status === "Confirmed"
    ).length;
    const completedCount = enquiries.filter(
      (e) => e.status === "Completed"
    ).length;
    const cancelledCount = enquiries.filter(
      (e) => e.status === "Cancelled"
    ).length;

    const unassignedActive = enquiries.filter(
      (e) =>
        !isContactMessageEnquiry(e) &&
        !e.assignedVehicleName &&
        e.serviceType !== "apartments" &&
        e.status !== "Cancelled" &&
        e.status !== "Completed"
    ).length;

    const todayPickups = enquiries.filter(
      (e) =>
        !isContactMessageEnquiry(e) &&
        e.pickupDate === today &&
        e.status !== "Cancelled"
    ).length;

    const serviceCounts: Record<string, number> = {};
    for (const e of enquiries) {
      serviceCounts[e.serviceType] = (serviceCounts[e.serviceType] || 0) + 1;
    }

    return {
      total,
      bookingCount,
      messageCount,
      newCount,
      contactedCount,
      quotedCount,
      confirmedCount,
      completedCount,
      cancelledCount,
      unassignedActive,
      todayPickups,
      serviceCounts,
    };
  }, [enquiries, dateAnchors]);

  // Schedule grouping
  const scheduleGroups = useMemo(() => {
    const { today, tomorrow, next7Days } = dateAnchors;

    const groups: {
      title: string;
      subtitle: string;
      accent: string;
      items: EnquiryRecord[];
    }[] = [
      {
        title: db.schedule.todayTitle,
        subtitle: `${db.schedule.todaySubtitlePrefix} (${today})`,
        accent: "bg-rose-600",
        items: filteredEnquiries.filter((e) => e.pickupDate === today),
      },
      {
        title: db.schedule.tomorrowTitle,
        subtitle: `${db.schedule.tomorrowSubtitlePrefix} (${tomorrow})`,
        accent: "bg-amber-500",
        items: filteredEnquiries.filter((e) => e.pickupDate === tomorrow),
      },
      {
        title: db.schedule.weekTitle,
        subtitle: db.schedule.weekSubtitle,
        accent: "bg-[#0F284E]",
        items: filteredEnquiries.filter(
          (e) => e.pickupDate > tomorrow && e.pickupDate <= next7Days
        ),
      },
      {
        title: db.schedule.futureTitle,
        subtitle: db.schedule.futureSubtitle,
        accent: "bg-sky-600",
        items: filteredEnquiries.filter((e) => e.pickupDate > next7Days),
      },
      {
        title: db.schedule.pastTitle,
        subtitle: db.schedule.pastSubtitle,
        accent: "bg-slate-500",
        items: filteredEnquiries.filter((e) => e.pickupDate < today),
      },
    ];

    return groups.filter((g) => g.items.length > 0);
  }, [filteredEnquiries, db, dateAnchors]);

  // Kanban Columns
  const kanbanColumns: {
    status: EnquiryRecord["status"];
    title: string;
    dot: string;
    border: string;
  }[] = [
    {
      status: "New",
      title: db.kanban.newRequestsTitle,
      dot: "bg-amber-500",
      border: "border-t-amber-400",
    },
    {
      status: "Contacted",
      title: db.statuses.Contacted,
      dot: "bg-sky-500",
      border: "border-t-sky-400",
    },
    {
      status: "Quoted",
      title: db.statuses.Quoted,
      dot: "bg-violet-500",
      border: "border-t-violet-400",
    },
    {
      status: "Confirmed",
      title: db.kanban.confirmedReady,
      dot: "bg-emerald-500",
      border: "border-t-emerald-500",
    },
    {
      status: "Completed",
      title: db.statuses.Completed,
      dot: "bg-slate-400",
      border: "border-t-slate-400",
    },
  ];

  const statusTabs: { value: string; label: string; count: number }[] = [
    { value: "all", label: db.filters.allStatuses, count: stats.total },
    { value: "New", label: db.statuses.New, count: stats.newCount },
    {
      value: "Contacted",
      label: db.statuses.Contacted,
      count: stats.contactedCount,
    },
    { value: "Quoted", label: db.statuses.Quoted, count: stats.quotedCount },
    {
      value: "Confirmed",
      label: db.statuses.Confirmed,
      count: stats.confirmedCount,
    },
    {
      value: "Completed",
      label: db.statuses.Completed,
      count: stats.completedCount,
    },
    {
      value: "Cancelled",
      label: db.statuses.Cancelled,
      count: stats.cancelledCount,
    },
  ];

  const renderEmptyState = () => (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center space-y-3">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
        <Calendar className="h-6 w-6" />
      </div>
      <h3 className="font-display text-lg font-bold text-[#0F284E]">
        {db.emptyTitle}
      </h3>
      <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
        {db.emptyBody}
      </p>
      <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5">
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{db.filters.resetFilters}</span>
          </button>
        )}
        <button
          type="button"
          onClick={openNewBookingModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] px-4 py-2 text-xs font-bold text-white cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 text-[#FACC15]" />
          <span>{stripLeadingPlus(db.createBookingBtn)}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <AdminToast toast={toast} onDismiss={dismissToast} />

      {/* PAGE HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0F284E]/60">
              {db.operationsEyebrow}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2.5 py-0.5 border border-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {db.liveFleetBadge}
            </span>
            {kigaliClock && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white text-slate-600 text-[10px] font-mono font-semibold px-2.5 py-0.5 border border-slate-200">
                <Clock className="h-3 w-3 text-[#0F284E]" />
                {kigaliClock}
              </span>
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F284E] tracking-tight">
            {db.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">{db.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openNewBookingModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-[#0F284E]/20 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4 text-[#FACC15]" />
            <span>{stripLeadingPlus(db.newBookingBtn)}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50 shadow-2xs transition-all cursor-pointer"
            title={db.exportCsvTooltip}
          >
            <Download className="h-3.5 w-3.5 text-[#0F284E]" />
            <span>{db.exportCsvBtn}</span>
          </button>

          <button
            type="button"
            disabled={isRefreshing}
            onClick={handleRefresh}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-[#0F284E] shadow-2xs transition-all cursor-pointer disabled:opacity-60"
            title={db.refreshTooltip}
            aria-label={db.refreshTooltip}
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? "animate-spin text-[#0F284E]" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* KPI SUMMARY ROW (4 Clear, Clickable Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {/* Card 1: Total Bookings */}
        <button
          type="button"
          onClick={resetAllFilters}
          className={`text-left rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer ${
            !hasActiveFilters
              ? "border-[#0F284E] bg-white ring-2 ring-[#0F284E]/15 shadow-sm"
              : "border-slate-200 bg-white hover:border-[#0F284E]/40 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {db.kpis.totalBookings}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0F284E]/8 text-[#0F284E]">
              <Calendar className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 font-display text-2xl sm:text-3xl font-black text-[#0F284E]">
            {stats.total}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {stats.todayPickups > 0
              ? `${stats.todayPickups}${db.kpis.pickupsTodaySuffix}`
              : db.kpis.allLoggedRequests}
          </p>
        </button>

        {/* Card 2: New Requests */}
        <button
          type="button"
          onClick={() => {
            setAssignmentFilter("all");
            setStatusFilter(statusFilter === "New" ? "all" : "New");
          }}
          className={`text-left rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer ${
            statusFilter === "New"
              ? "border-amber-500 bg-amber-50/70 ring-2 ring-amber-400/30 shadow-sm"
              : stats.newCount > 0
                ? "border-amber-200 bg-amber-50/40 hover:border-amber-400 shadow-2xs"
                : "border-slate-200 bg-white hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              {db.kpis.newRequests}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Inbox className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 font-display text-2xl sm:text-3xl font-black text-amber-900">
            {stats.newCount}
          </div>
          <p className="mt-1 text-xs text-amber-800/75">
            {db.kpis.needsReviewQuote}
          </p>
        </button>

        {/* Card 3: Needs Vehicle */}
        <button
          type="button"
          onClick={() => {
            setStatusFilter("all");
            setAssignmentFilter(
              assignmentFilter === "unassigned" ? "all" : "unassigned"
            );
          }}
          className={`text-left rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer ${
            assignmentFilter === "unassigned"
              ? "border-orange-500 bg-orange-50/80 ring-2 ring-orange-400/30 shadow-sm"
              : stats.unassignedActive > 0
                ? "border-orange-200 bg-white hover:border-orange-400 shadow-2xs"
                : "border-slate-200 bg-white hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              {db.kpis.needsVehicle}
            </span>
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                stats.unassignedActive > 0
                  ? "bg-orange-100 text-orange-600"
                  : "bg-emerald-50 text-emerald-600"
              }`}
            >
              <ShieldAlert className="h-4 w-4" />
            </div>
          </div>
          <div
            className={`mt-2 font-display text-2xl sm:text-3xl font-black ${
              stats.unassignedActive > 0 ? "text-orange-700" : "text-emerald-700"
            }`}
          >
            {stats.unassignedActive}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {stats.unassignedActive > 0
              ? db.kpis.fleetUnassigned
              : db.kpis.allAllocated}
          </p>
        </button>

        {/* Card 4: Confirmed & Ready */}
        <button
          type="button"
          onClick={() => {
            setAssignmentFilter("all");
            setStatusFilter(statusFilter === "Confirmed" ? "all" : "Confirmed");
          }}
          className={`text-left rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer ${
            statusFilter === "Confirmed"
              ? "border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-400/30 shadow-sm"
              : "border-slate-200 bg-white hover:border-emerald-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              {db.kpis.confirmed}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 font-display text-2xl sm:text-3xl font-black text-emerald-800">
            {stats.confirmedCount}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {stats.completedCount}
            {db.kpis.completedTripsSuffix}
          </p>
        </button>
      </div>

      {/* SEARCH, TYPE FILTER, STATUS PILLS & VIEW SWITCHER */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3.5">
        {/* Type Switcher (All | Bookings | Contact Messages) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1">
            {(
              [
                {
                  id: "all",
                  label: locale === "fr" ? "Tout" : "All",
                  count: stats.total,
                },
                {
                  id: "bookings",
                  label: locale === "fr" ? "Réservations" : "Bookings",
                  count: stats.bookingCount,
                },
                {
                  id: "messages",
                  label:
                    locale === "fr" ? "Messages contact" : "Contact Messages",
                  count: stats.messageCount,
                },
              ] as const
            ).map((t) => {
              const active = typeFilter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTypeFilter(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? t.id === "messages"
                        ? "bg-emerald-700 text-white shadow-2xs"
                        : "bg-[#0F284E] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#0F284E]"
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-mono font-bold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-white text-slate-600"
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Top Row: Search + View Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={db.searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-9 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0F284E] focus:outline-none focus:ring-2 focus:ring-[#0F284E]/10 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div
            className="inline-flex flex-wrap sm:flex-nowrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 shrink-0"
            role="tablist"
            aria-label="Booking view modes"
          >
            {(
              [
                { id: "cards", label: db.views.cards, Icon: LayoutGrid },
                { id: "table", label: db.views.table, Icon: List },
                { id: "kanban", label: db.views.kanban, Icon: Columns3 },
                { id: "schedule", label: db.views.schedule, Icon: CalendarDays },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={viewMode === id}
                onClick={() => setViewMode(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === id
                    ? "bg-[#0F284E] text-white shadow-xs"
                    : "text-slate-600 hover:text-[#0F284E]"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${
                    viewMode === id ? "text-[#FACC15]" : "text-slate-400"
                  }`}
                />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* One-Click Status Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {statusTabs.map((tab) => {
            const active = statusFilter.toLowerCase() === tab.value.toLowerCase();
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                  active
                    ? "bg-[#0F284E] text-white border-[#0F284E] shadow-2xs"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-mono font-bold ${
                    active
                      ? "bg-white/20 text-[#FACC15]"
                      : "bg-white text-slate-500"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* One-Click Service Quick-Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-slate-100 pb-0.5">
          {[
            { value: "all", label: db.filters.allServices, count: stats.total },
            {
              value: "car-rental",
              label: db.filters.serviceOptions.carRental,
              count: stats.serviceCounts["car-rental"] || 0,
            },
            {
              value: "airport-transfer",
              label: db.filters.serviceOptions.airportTransfer,
              count: stats.serviceCounts["airport-transfer"] || 0,
            },
            {
              value: "chauffeur-service",
              label: db.filters.serviceOptions.chauffeurService,
              count: stats.serviceCounts["chauffeur-service"] || 0,
            },
            {
              value: "apartments",
              label: db.filters.serviceOptions.apartments,
              count: stats.serviceCounts["apartments"] || 0,
            },
            {
              value: "wedding-event",
              label: db.filters.serviceOptions.weddingEvent,
              count: stats.serviceCounts["wedding-event"] || 0,
            },
            {
              value: "group-transport",
              label: db.filters.serviceOptions.groupTransport,
              count: stats.serviceCounts["group-transport"] || 0,
            },
            {
              value: "corporate-transport",
              label: db.filters.serviceOptions.corporateTransport,
              count: stats.serviceCounts["corporate-transport"] || 0,
            },
          ].map((pill) => {
            const active = serviceFilter === pill.value;
            const meta =
              pill.value !== "all" ? getAdminServiceMeta(pill.value) : null;
            const PillIcon = meta?.Icon;
            const inactiveAccent =
              pill.value === "chauffeur-service"
                ? "bg-emerald-50/70 text-emerald-800 border-emerald-200 hover:bg-emerald-100/70"
                : pill.value === "apartments"
                  ? "bg-amber-50/70 text-amber-900 border-amber-200 hover:bg-amber-100/70"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900";
            return (
              <button
                key={pill.value}
                type="button"
                onClick={() => setServiceFilter(pill.value)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border ${
                  active
                    ? "bg-[#0F284E] text-white border-[#0F284E] shadow-2xs"
                    : inactiveAccent
                }`}
              >
                {PillIcon && (
                  <PillIcon
                    className={`h-3 w-3 shrink-0 ${
                      active ? "text-[#FACC15]" : meta?.iconColorClass
                    }`}
                  />
                )}
                <span>{pill.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-mono font-bold ${
                    active
                      ? "bg-white/20 text-[#FACC15]"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Secondary Filter Controls */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2.5 border-t border-slate-100 text-xs">
          <select
            aria-label={db.filters.serviceLabel}
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:border-[#0F284E] focus:outline-none"
          >
            <option value="all">{db.filters.allServices}</option>
            <option value="car-rental">
              {db.filters.serviceOptions.carRental}
            </option>
            <option value="airport-transfer">
              {db.filters.serviceOptions.airportTransfer}
            </option>
            <option value="wedding-event">
              {db.filters.serviceOptions.weddingEvent}
            </option>
            <option value="group-transport">
              {db.filters.serviceOptions.groupTransport}
            </option>
            <option value="corporate-transport">
              {db.filters.serviceOptions.corporateTransport}
            </option>
            <option value="chauffeur-service">
              {db.filters.serviceOptions.chauffeurService}
            </option>
            <option value="apartments">
              {db.filters.serviceOptions.apartments}
            </option>
          </select>

          <select
            aria-label={db.filters.vehicleLabel}
            value={assignmentFilter}
            onChange={(e) => setAssignmentFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:border-[#0F284E] focus:outline-none"
          >
            <option value="all">{db.filters.allAllocations}</option>
            <option value="assigned">{db.filters.assignedVehicles}</option>
            <option value="unassigned">
              {db.filters.needsVehicleAssigned}
            </option>
          </select>

          <select
            aria-label={db.filters.timeframeLabel}
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:border-[#0F284E] focus:outline-none"
          >
            <option value="all">{db.filters.allDates}</option>
            <option value="today">{db.filters.todaysPickups}</option>
            <option value="upcoming7">{db.filters.upcoming7Days}</option>
            <option value="past">{db.filters.pastPickups}</option>
          </select>

          <div className="flex items-center gap-2 ml-auto">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{db.filters.resetFilters}</span>
              </button>
            )}

            <select
              aria-label={db.filters.sortLabel}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:border-[#0F284E] focus:outline-none"
            >
              <option value="createdDesc">{db.filters.createdDesc}</option>
              <option value="pickupAsc">{db.filters.pickupAsc}</option>
              <option value="pickupDesc">{db.filters.pickupDesc}</option>
              <option value="passengers">{db.filters.passengersDesc}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results counter */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-0.5">
        <span>
          {db.showingCardsBefore}{" "}
          <strong className="text-[#0F284E] font-bold">
            {filteredEnquiries.length}
          </strong>{" "}
          {filteredEnquiries.length === 1
            ? db.showingCardSingular
            : db.showingCardPlural}
        </span>
      </div>

      {/* VIEW 1: COMPACT 1-LINE BOOKING CARDS WITH "VIEW MORE" */}
      {viewMode === "cards" &&
        (filteredEnquiries.length === 0 ? (
          renderEmptyState()
        ) : (
          <div className="space-y-2">
            {filteredEnquiries.map((enq) => {
              const badge = getStatusBadge(enq.status);
              const isContactMsg = isContactMessageEnquiry(enq);
              const cleanPhone = enq.customerPhone.replace(/[^0-9]/g, "");
              const waText = `${db.whatsappBookingGreeting}${enq.customerName}${db.whatsappBookingMid}${enq.referenceCode}]:`;
              const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                waText
              )}`;
              const displayAssignedVehicle = getDisplayVehicleName(
                enq.assignedVehicleName
              );
              const flightNum =
                typeof enq.serviceSpecificData?.flightNumber === "string"
                  ? enq.serviceSpecificData.flightNumber
                  : "";
              const isExpanded = Boolean(expandedCards[enq.id]);
              const serviceMeta = getAdminServiceMeta(enq.serviceType);
              const serviceLabel = getServiceName(enq.serviceType);
              const driverOpt = enq.serviceSpecificData?.driverOption;
              const carCount =
                typeof enq.serviceSpecificData?.vehicleCount === "number"
                  ? enq.serviceSpecificData.vehicleCount
                  : 1;
              const contactTopic =
                typeof enq.serviceSpecificData?.topic === "string" &&
                enq.serviceSpecificData.topic.trim()
                  ? enq.serviceSpecificData.topic.trim()
                  : enq.serviceType;
              const contactMessageBody =
                typeof enq.serviceSpecificData?.message === "string" &&
                enq.serviceSpecificData.message.trim()
                  ? enq.serviceSpecificData.message.trim()
                  : (enq.customerNotes || "")
                      .replace(/^\[Webform Message[^\]]*\]\s*\n?/i, "")
                      .trim();

              return (
                <div
                  key={enq.id}
                  className={`group rounded-xl border bg-white transition-all overflow-hidden ${
                    isExpanded
                      ? "border-[#0F284E]/35 shadow-sm"
                      : "border-slate-200/90 hover:border-slate-300 hover:shadow-2xs"
                  }`}
                >
                  {/* Primary 1-Line Compact Row */}
                  <div className="px-3.5 py-2.5 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
                    {/* Left: Service/Message Icon + Customer + Ref + Badge */}
                    <div className="flex items-center gap-3 min-w-0 xl:w-[34%] shrink-0">
                      <div
                        className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                          isContactMsg
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : serviceMeta.iconBoxClass
                        }`}
                        title={
                          isContactMsg
                            ? locale === "fr"
                              ? "Message contact"
                              : "Contact Message"
                            : serviceLabel
                        }
                      >
                        {isContactMsg ? (
                          <Mail className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                        ) : (
                          getServiceIcon(enq.serviceType)
                        )}
                        <span
                          className={`absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full ring-2 ring-white ${badge.dot}`}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Link
                            href={`/admin/enquiries/${enq.id}`}
                            className="font-bold text-[13px] text-slate-900 hover:text-[#0F284E] truncate"
                          >
                            {enq.customerName}
                          </Link>
                          {isContactMsg ? (
                            <span className="hidden sm:inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 shrink-0">
                              {locale === "fr" ? "Message" : "Message"}
                            </span>
                          ) : (
                            <AdminServiceBadge
                              serviceType={enq.serviceType}
                              label={serviceLabel}
                              size="xs"
                              className="hidden sm:inline-flex shrink-0"
                            />
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 truncate">
                          <span className="font-mono">{enq.customerPhone}</span>
                          {!isContactMsg && (
                            <>
                              <span>&bull;</span>
                              <span>
                                {enq.passengerCount}{" "}
                                {enq.passengerCount === 1
                                  ? db.card.paxSingular
                                  : db.card.paxPlural}
                              </span>
                            </>
                          )}
                          <span className="font-mono text-[10px] text-slate-400">
                            &bull; {enq.referenceCode}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Middle: Message Topic+Preview OR Date/Time+Route+Rental Tags */}
                    {isContactMsg ? (
                      <div className="flex items-center gap-2 min-w-0 flex-1 text-xs">
                        <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 shrink-0 max-w-[180px] truncate">
                          {contactTopic}
                        </span>
                        <span className="text-[11px] text-slate-500 truncate">
                          {contactMessageBody}
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-2.5 gap-y-1 min-w-0 flex-1 text-xs">
                        <div className="inline-flex items-center gap-1.5 shrink-0">
                          <span className="font-mono font-semibold text-[#0F284E] text-[12px]">
                            {enq.pickupDate}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500">
                            {enq.pickupTime}
                          </span>
                          {getProximityBadge(enq.pickupDate)}
                        </div>

                        {enq.serviceType !== "apartments" && carCount > 1 && (
                          <span className="rounded-md bg-[#0F284E]/8 px-1.5 py-0.5 text-[10px] font-bold text-[#0F284E] shrink-0">
                            {carCount}{" "}
                            {locale === "fr" ? "véh." : "cars"}
                          </span>
                        )}

                        {enq.serviceType !== "apartments" &&
                          driverOpt === "self-drive" && (
                            <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 shrink-0">
                              {dict.booking.wizard.selfDrive}
                            </span>
                          )}

                        <div className="flex items-center gap-1 text-[11px] text-slate-600 min-w-0 truncate">
                          <MapPin className="h-3 w-3 text-emerald-600 shrink-0" />
                          <span className="truncate font-medium">
                            {enq.pickupLocation}
                          </span>
                          {enq.dropoffLocation && (
                            <>
                              <span className="text-slate-400 shrink-0">
                                &rarr;
                              </span>
                              <span className="truncate text-slate-500">
                                {enq.dropoffLocation}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Right: Vehicle/Reply + Status + View More + Manage */}
                    <div className="flex flex-wrap sm:flex-nowrap items-center justify-between xl:justify-end gap-1.5 shrink-0">
                      {isContactMsg ? (
                        <a
                          href={`mailto:${enq.customerEmail}?subject=${encodeURIComponent(`Re: ${enq.referenceCode}`)}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 transition-colors whitespace-nowrap"
                        >
                          <Mail className="h-3 w-3" />
                          <span>{locale === "fr" ? "Répondre" : "Reply"}</span>
                        </a>
                      ) : displayAssignedVehicle ? (
                        <button
                          type="button"
                          onClick={() => openAssignModal(enq)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800 transition-colors cursor-pointer max-w-[140px]"
                          title={displayAssignedVehicle}
                        >
                          <Car className="h-3 w-3 shrink-0" />
                          <span className="truncate">{displayAssignedVehicle}</span>
                        </button>
                      ) : serviceMeta.isApartment ? (
                        <button
                          type="button"
                          onClick={() => openAssignModal(enq)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50/70 hover:bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-900 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="h-3 w-3" />
                          <span>
                            {locale === "fr"
                              ? "Trajet / Chauffeur"
                              : "Add Ride / Driver"}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openAssignModal(enq)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-300/80 bg-amber-50 hover:bg-amber-100 px-2 py-1 text-[11px] font-bold text-amber-900 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="h-3 w-3" />
                          <span>{db.card.assignFleet}</span>
                        </button>
                      )}

                      <select
                        aria-label={db.filters.statusLabel}
                        disabled={updatingStatusId === enq.id}
                        value={enq.status}
                        onChange={(e) =>
                          handleQuickStatusChange(
                            enq.id,
                            e.target.value as EnquiryRecord["status"]
                          )
                        }
                        className={`rounded-lg border px-2 py-1 text-[11px] font-bold focus:outline-none cursor-pointer disabled:opacity-50 ${badge.bg}`}
                      >
                        <option value="New">{db.statuses.New}</option>
                        <option value="Contacted">{db.statuses.Contacted}</option>
                        <option value="Quoted">{db.statuses.Quoted}</option>
                        <option value="Confirmed">{db.statuses.Confirmed}</option>
                        <option value="Completed">{db.statuses.Completed}</option>
                        <option value="Cancelled">{db.statuses.Cancelled}</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => toggleCardExpanded(enq.id)}
                        aria-expanded={isExpanded}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          isExpanded
                            ? "border-[#0F284E] bg-[#0F284E]/8 text-[#0F284E]"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                        }`}
                      >
                        <span>
                          {isExpanded
                            ? locale === "fr"
                              ? "Moins"
                              : "Less"
                            : locale === "fr"
                              ? "Voir plus"
                              : "View more"}
                        </span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      <Link
                        href={`/admin/enquiries/${enq.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0F284E] hover:bg-[#1A3E72] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors whitespace-nowrap"
                        title={db.card.manageBtn}
                      >
                        <span>{db.card.manageBtn}</span>
                        <ArrowRight className="h-3 w-3 text-[#FACC15]" />
                      </Link>
                    </div>
                  </div>

                  {/* Expandable "View more" Detail Drawer */}
                  {isExpanded && (
                    <div className="border-t border-slate-100 bg-slate-50/75 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                      {isContactMsg ? (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 min-w-0">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              {locale === "fr"
                                ? "Expéditeur & Sujet"
                                : "Sender & Topic"}
                            </span>
                            <span className="font-semibold text-emerald-800 block">
                              {contactTopic}
                            </span>
                            {enq.customerEmail && (
                              <span className="text-[11px] text-slate-600 block truncate">
                                {enq.customerEmail}
                              </span>
                            )}
                          </div>
                          <div className="sm:col-span-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              {locale === "fr" ? "Message" : "Message"}
                            </span>
                            <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                              {contactMessageBody || dict.common.notSpecified}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 min-w-0">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              {locale === "fr"
                                ? "Service & Options"
                                : "Service & Rental"}
                            </span>
                            <span className="font-semibold text-slate-800 block">
                              {getServiceName(enq.serviceType)}
                            </span>
                            {enq.serviceType !== "apartments" && (
                              <span className="inline-flex flex-wrap items-center gap-1.5 text-[11px] text-slate-700 mt-0.5">
                                <span className="font-bold text-[#0F284E]">
                                  {carCount}{" "}
                                  {carCount === 1
                                    ? dict.booking.wizard.carSingular
                                    : dict.booking.wizard.carPlural}
                                </span>
                                <span>&bull;</span>
                                <span>
                                  {driverOpt === "self-drive"
                                    ? dict.booking.wizard.selfDrive
                                    : dict.booking.wizard.withDriver}
                                </span>
                              </span>
                            )}
                            {flightNum && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-sky-700 mt-0.5 block">
                                <Plane className="h-3 w-3 inline" />{" "}
                                {flightNum}
                              </span>
                            )}
                            {enq.customerEmail && (
                              <span className="text-[11px] text-slate-500 block truncate">
                                {enq.customerEmail}
                              </span>
                            )}
                          </div>

                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              {serviceMeta.isApartment
                                ? locale === "fr"
                                  ? "Séjour & Dates"
                                  : "Stay Location & Dates"
                                : locale === "fr"
                                  ? "Itinéraire complet"
                                  : "Full Route"}
                            </span>
                            <span className="text-slate-700 font-medium block">
                              {enq.pickupLocation}
                              {enq.dropoffLocation
                                ? ` → ${enq.dropoffLocation}`
                                : ""}
                            </span>
                            {enq.returnDate && (
                              <span className="text-[11px] text-slate-500 font-mono block">
                                {serviceMeta.isApartment
                                  ? locale === "fr"
                                    ? "Check-out : "
                                    : "Check-out: "
                                  : db.card.returnPrefix}
                                {enq.returnDate}
                                {enq.returnTime ? ` ${enq.returnTime}` : ""}
                              </span>
                            )}
                          </div>

                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              {serviceMeta.isVettedDriver ||
                              serviceMeta.isApartment
                                ? locale === "fr"
                                  ? "Chauffeur vérifié & Tarif"
                                  : "Vetted Driver & Quote"
                                : locale === "fr"
                                  ? "Chauffeur & Tarif"
                                  : "Driver & Quote"}
                            </span>
                            <span className="text-slate-700 block">
                              {enq.driverName
                                ? `${enq.driverName}${enq.driverPhone ? ` (${enq.driverPhone})` : ""}`
                                : locale === "fr"
                                  ? "Aucun chauffeur"
                                  : "No driver assigned"}
                            </span>
                            <span className="font-mono font-bold text-emerald-700 block">
                              {enq.quotedPriceRwf
                                ? `${enq.quotedPriceRwf.toLocaleString()} RWF`
                                : dict.common.requestQuote}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Quick Actions Strip */}
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-200/70">
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await copyTextSafely(enq.referenceCode);
                            if (ok) {
                              showToast(
                                `${db.copiedPrefix}${enq.referenceCode}`,
                                "info",
                                2500
                              );
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:border-[#0F284E] hover:text-[#0F284E] cursor-pointer"
                          title={db.card.copyRefTitle}
                        >
                          <Copy className="h-3 w-3" />
                          <span>{enq.referenceCode}</span>
                        </button>

                        <a
                          href={`tel:${enq.customerPhone}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#0F284E] hover:text-[#0F284E]"
                          title={db.card.callTitle}
                        >
                          <Phone className="h-3 w-3" />
                          <span>{locale === "fr" ? "Appeler" : "Call"}</span>
                        </a>

                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                          title={db.card.whatsappTitle}
                        >
                          <MessageSquare className="h-3 w-3 text-emerald-600" />
                          <span>WhatsApp</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => {
                            setQuickNoteEnquiry(enq);
                            setQuickNoteText("");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#0F284E] hover:text-[#0F284E] cursor-pointer"
                          title={db.card.addNoteTooltip}
                        >
                          <StickyNote className="h-3 w-3" />
                          <span>{locale === "fr" ? "Note" : "Note"}</span>
                        </button>

                        {!isContactMsg && (
                          <button
                            type="button"
                            onClick={() => handleOpenInvoiceForBooking(enq.id)}
                            disabled={loadingInvoiceId === enq.id}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F284E] hover:border-[#0F284E] cursor-pointer disabled:opacity-50"
                          >
                            {loadingInvoiceId === enq.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Receipt className="h-3 w-3 text-amber-500" />
                            )}
                            <span>{locale === "fr" ? "Facture" : "Invoice"}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}

      {/* VIEW 2: TABLE */}
      {viewMode === "table" &&
        (filteredEnquiries.length === 0 ? (
          renderEmptyState()
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500 uppercase font-mono text-[11px] bg-slate-50">
                  <tr>
                    <th className="py-3.5 px-4">{db.table.colReference}</th>
                    <th className="py-3.5 px-4">{db.table.colCustomer}</th>
                    <th className="py-3.5 px-4">{db.table.colService}</th>
                    <th className="py-3.5 px-4">{db.table.colPickupDateTime}</th>
                    <th className="py-3.5 px-4">{db.table.colRoute}</th>
                    <th className="py-3.5 px-4">
                      {db.table.colAssignedVehicle}
                    </th>
                    <th className="py-3.5 px-4">{db.table.colStatus}</th>
                    <th className="py-3.5 px-4 text-right">
                      {db.table.colActions}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEnquiries.map((enq) => {
                    const isContactMsg = isContactMessageEnquiry(enq);
                    const cleanPhone = enq.customerPhone.replace(/[^0-9]/g, "");
                    const waUrl = `https://wa.me/${cleanPhone}`;
                    const displayAssignedVehicle = getDisplayVehicleName(
                      enq.assignedVehicleName
                    );
                    const flightNum =
                      typeof enq.serviceSpecificData?.flightNumber === "string"
                        ? enq.serviceSpecificData.flightNumber
                        : "";
                    const contactTopic =
                      typeof enq.serviceSpecificData?.topic === "string" &&
                      enq.serviceSpecificData.topic.trim()
                        ? enq.serviceSpecificData.topic.trim()
                        : enq.serviceType;
                    const contactMessageBody =
                      typeof enq.serviceSpecificData?.message === "string" &&
                      enq.serviceSpecificData.message.trim()
                        ? enq.serviceSpecificData.message.trim()
                        : (enq.customerNotes || "")
                            .replace(/^\[Webform Message[^\]]*\]\s*\n?/i, "")
                            .trim();

                    return (
                      <tr
                        key={enq.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <Link
                            href={`/admin/enquiries/${enq.id}`}
                            className="font-mono font-bold text-[#0F284E] hover:underline block"
                          >
                            {enq.referenceCode}
                          </Link>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(enq.createdAt).toLocaleDateString(
                              dateLocale
                            )}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <strong className="text-slate-900 block">
                            {enq.customerName}
                          </strong>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                            <span className="font-mono">
                              {enq.customerPhone}
                            </span>
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-emerald-600 hover:underline font-bold"
                            >
                              {db.waShort}
                            </a>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          {isContactMsg ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                              <Mail className="h-3 w-3 text-emerald-600" />
                              <span>
                                {locale === "fr"
                                  ? "Message contact"
                                  : "Contact Message"}
                              </span>
                            </span>
                          ) : (
                            <AdminServiceBadge
                              serviceType={enq.serviceType}
                              label={getServiceName(enq.serviceType)}
                            />
                          )}
                          {flightNum && (
                            <span className="block text-[10px] font-mono text-sky-700 mt-1">
                              {flightNum}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {isContactMsg ? (
                            <span className="text-[11px] text-slate-400 font-mono">
                              {new Date(enq.createdAt).toLocaleTimeString(
                                dateLocale,
                                { hour: "2-digit", minute: "2-digit" }
                              )}
                            </span>
                          ) : (
                            <>
                              <div className="font-mono font-bold text-[#0F284E]">
                                {enq.pickupDate} {enq.pickupTime}
                              </div>
                              <div className="mt-1">
                                {getProximityBadge(enq.pickupDate)}
                              </div>
                            </>
                          )}
                        </td>

                        <td className="py-3.5 px-4 max-w-[200px]">
                          {isContactMsg ? (
                            <>
                              <span className="truncate block font-semibold text-emerald-900">
                                {contactTopic}
                              </span>
                              <span className="truncate block text-[11px] text-slate-500">
                                {contactMessageBody}
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="truncate block font-medium text-slate-800">
                                {enq.pickupLocation}
                              </span>
                              {enq.dropoffLocation && (
                                <span className="truncate block text-[11px] text-slate-500">
                                  &rarr; {enq.dropoffLocation}
                                </span>
                              )}
                            </>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          {isContactMsg ? (
                            <a
                              href={`mailto:${enq.customerEmail}?subject=${encodeURIComponent(`Re: ${enq.referenceCode}`)}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 border border-emerald-200 hover:bg-emerald-100 whitespace-nowrap"
                            >
                              <Mail className="h-3 w-3" />
                              <span>
                                {locale === "fr" ? "Répondre" : "Reply"}
                              </span>
                            </a>
                          ) : displayAssignedVehicle ? (
                            <button
                              type="button"
                              onClick={() => openAssignModal(enq)}
                              className="font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg border border-emerald-200 block truncate max-w-[170px] cursor-pointer text-left"
                            >
                              {displayAssignedVehicle}
                            </button>
                          ) : enq.serviceType === "apartments" ? (
                            <button
                              type="button"
                              onClick={() => openAssignModal(enq)}
                              className="rounded-lg bg-amber-50/70 px-2.5 py-1 text-[11px] font-semibold text-amber-900 border border-amber-200 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                            >
                              {locale === "fr"
                                ? "Trajet / Chauffeur"
                                : "Add Ride / Driver"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openAssignModal(enq)}
                              className="rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 border border-amber-300 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                            >
                              {stripLeadingPlus(db.table.assignVehicleBtn)}
                            </button>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <select
                            aria-label={db.table.colStatus}
                            disabled={updatingStatusId === enq.id}
                            value={enq.status}
                            onChange={(e) =>
                              handleQuickStatusChange(
                                enq.id,
                                e.target.value as EnquiryRecord["status"]
                              )
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-[#0F284E] focus:border-[#0F284E] focus:outline-none"
                          >
                            <option value="New">{db.statuses.New}</option>
                            <option value="Contacted">
                              {db.statuses.Contacted}
                            </option>
                            <option value="Quoted">{db.statuses.Quoted}</option>
                            <option value="Confirmed">
                              {db.statuses.Confirmed}
                            </option>
                            <option value="Completed">
                              {db.statuses.Completed}
                            </option>
                            <option value="Cancelled">
                              {db.statuses.Cancelled}
                            </option>
                          </select>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setQuickNoteEnquiry(enq);
                                setQuickNoteText("");
                              }}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-[#0F284E] hover:text-[#0F284E] cursor-pointer"
                              title={db.card.addNoteTooltip}
                            >
                              <StickyNote className="h-3.5 w-3.5" />
                            </button>
                            {!isContactMsg && (
                              <button
                                type="button"
                                disabled={loadingInvoiceId === enq.id}
                                onClick={() =>
                                  handleOpenInvoiceForBooking(enq.id)
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:border-[#0F284E] px-2.5 py-1 text-[11px] font-semibold text-[#0F284E] transition-colors cursor-pointer"
                              >
                                <Receipt className="h-3 w-3 text-amber-500" />
                                <span>
                                  {locale === "fr" ? "Facture" : "Invoice"}
                                </span>
                              </button>
                            )}
                            <Link
                              href={`/admin/enquiries/${enq.id}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0F284E] hover:bg-[#1A3E72] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors"
                            >
                              {db.table.detailsLink}
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}

      {/* VIEW 3: PIPELINE KANBAN */}
      {viewMode === "kanban" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 items-start">
          {kanbanColumns.map((col) => {
            const columnItems = filteredEnquiries.filter(
              (e) => e.status === col.status
            );

            return (
              <div
                key={col.status}
                className={`rounded-2xl border border-slate-200 border-t-4 ${col.border} bg-slate-50/80 p-3 space-y-3 min-h-[420px] flex flex-col`}
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2 font-bold text-xs text-slate-800">
                    <span className={`h-2 w-2 rounded-full ${col.dot}`} />
                    <span>{col.title}</span>
                  </div>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-mono font-bold text-[#0F284E] border border-slate-200">
                    {columnItems.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1">
                  {columnItems.map((enq) => {
                    const displayVehicle = getDisplayVehicleName(
                      enq.assignedVehicleName
                    );
                    return (
                      <div
                        key={enq.id}
                        className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs hover:shadow-sm transition-all space-y-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <Link
                            href={`/admin/enquiries/${enq.id}`}
                            className="font-mono font-bold text-[11px] text-[#0F284E] hover:underline truncate"
                          >
                            {enq.referenceCode}
                          </Link>
                          {getProximityBadge(enq.pickupDate)}
                        </div>

                        <div>
                          <strong className="text-slate-900 block truncate">
                            {enq.customerName}
                          </strong>
                          <span className="text-[11px] font-mono text-slate-500">
                            {enq.customerPhone}
                          </span>
                        </div>

                        <div className="rounded-lg bg-slate-50 border border-slate-100 p-2 space-y-1 text-[11px] text-slate-600">
                          <div className="flex items-center gap-1.5 font-mono font-semibold text-[#0F284E]">
                            <Calendar className="h-3 w-3 text-amber-500 shrink-0" />
                            <span>
                              {enq.pickupDate} {enq.pickupTime}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 truncate">
                            <MapPin className="h-3 w-3 text-emerald-600 shrink-0" />
                            <span className="truncate">
                              {enq.pickupLocation}
                            </span>
                          </div>
                        </div>

                        {displayVehicle ? (
                          <div className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2 py-1 truncate">
                            {displayVehicle}
                          </div>
                        ) : enq.serviceType === "apartments" ? (
                          <button
                            type="button"
                            onClick={() => openAssignModal(enq)}
                            className="w-full rounded-lg border border-amber-200 bg-amber-50/70 hover:bg-amber-100 py-1 text-[11px] font-semibold text-amber-900 cursor-pointer"
                          >
                            {locale === "fr"
                              ? "Trajet / Chauffeur"
                              : "Add Ride / Driver"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openAssignModal(enq)}
                            className="w-full rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 py-1 text-[11px] font-bold text-amber-900 cursor-pointer"
                          >
                            {db.card.assignFleet}
                          </button>
                        )}

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                          <select
                            aria-label="Move stage"
                            disabled={updatingStatusId === enq.id}
                            value={enq.status}
                            onChange={(e) =>
                              handleQuickStatusChange(
                                enq.id,
                                e.target.value as EnquiryRecord["status"]
                              )
                            }
                            className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-1 text-[10px] font-bold text-[#0F284E] focus:outline-none max-w-[105px]"
                          >
                            <option value="New">{db.statuses.New}</option>
                            <option value="Contacted">
                              {db.statuses.Contacted}
                            </option>
                            <option value="Quoted">{db.statuses.Quoted}</option>
                            <option value="Confirmed">
                              {db.statuses.Confirmed}
                            </option>
                            <option value="Completed">
                              {db.statuses.Completed}
                            </option>
                            <option value="Cancelled">
                              {db.statuses.Cancelled}
                            </option>
                          </select>

                          <Link
                            href={`/admin/enquiries/${enq.id}`}
                            className="text-[11px] text-[#0F284E] hover:underline font-bold shrink-0"
                          >
                            {db.kanban.manageArrow}
                          </Link>
                        </div>
                      </div>
                    );
                  })}

                  {columnItems.length === 0 && (
                    <div className="py-10 text-center text-xs text-slate-400">
                      {db.kanban.emptyStage}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 4: SCHEDULE / AGENDA */}
      {viewMode === "schedule" &&
        (scheduleGroups.length === 0 ? (
          renderEmptyState()
        ) : (
          <div className="space-y-5">
            {scheduleGroups.map((group) => (
              <div
                key={group.title}
                className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden"
              >
                <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${group.accent}`}
                    />
                    <div>
                      <h3 className="font-display text-base font-bold text-[#0F284E]">
                        {group.title}
                      </h3>
                      <p className="text-xs text-slate-500">{group.subtitle}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#0F284E] text-white font-mono text-xs px-3 py-1 font-bold">
                    {group.items.length}
                    {db.schedule.pickupsSuffix}
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {group.items.map((enq) => {
                    const badge = getStatusBadge(enq.status);
                    const displayAssignedVehicle = getDisplayVehicleName(
                      enq.assignedVehicleName
                    );
                    return (
                      <div
                        key={enq.id}
                        className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                      >
                        <div className="flex items-start gap-4 min-w-0">
                          <div className="rounded-xl bg-[#0F284E] text-white px-3 py-2 text-center shrink-0 min-w-[78px]">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-[#FACC15] block">
                              {db.kigaliShort}
                            </span>
                            <span className="font-mono text-base font-extrabold">
                              {enq.pickupTime}
                            </span>
                          </div>

                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono font-bold text-xs text-[#0F284E]">
                                {enq.referenceCode}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${badge.bg}`}
                              >
                                {badge.label}
                              </span>
                              <AdminServiceBadge
                                serviceType={enq.serviceType}
                                label={getServiceName(enq.serviceType)}
                                size="xs"
                              />
                            </div>

                            <div className="text-xs font-semibold text-slate-900">
                              {enq.customerName} &bull;{" "}
                              <span className="font-mono text-slate-600">
                                {enq.customerPhone}
                              </span>{" "}
                              ({enq.passengerCount}{" "}
                              {enq.passengerCount === 1
                                ? db.card.paxSingular
                                : db.card.paxPlural}
                              )
                            </div>

                            <div className="text-xs text-slate-600 flex flex-wrap items-center gap-1.5">
                              <span>
                                {db.schedule.pickupPrefix}
                                <strong className="text-slate-900">
                                  {enq.pickupLocation}
                                </strong>
                              </span>
                              {enq.dropoffLocation && (
                                <span>
                                  &rarr; {db.schedule.destinationPrefix}
                                  <strong className="text-slate-900">
                                    {enq.dropoffLocation}
                                  </strong>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          {displayAssignedVehicle ? (
                            <button
                              type="button"
                              onClick={() => openAssignModal(enq)}
                              className="text-right text-xs rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 hover:bg-emerald-100 cursor-pointer"
                            >
                              <span className="text-[10px] uppercase text-emerald-700 font-bold block">
                                {db.schedule.vehicleLabel}
                              </span>
                              <strong className="text-slate-900">
                                {displayAssignedVehicle}
                              </strong>
                            </button>
                          ) : enq.serviceType === "apartments" ? (
                            <button
                              type="button"
                              onClick={() => openAssignModal(enq)}
                              className="rounded-xl bg-amber-50/70 text-amber-900 border border-amber-200 px-3 py-2 text-xs font-semibold hover:bg-amber-100 cursor-pointer"
                            >
                              {locale === "fr"
                                ? "Trajet / Chauffeur"
                                : "Add Ride / Driver"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openAssignModal(enq)}
                              className="rounded-xl bg-amber-50 text-amber-900 border border-amber-300 px-3 py-2 text-xs font-bold hover:bg-amber-100 cursor-pointer"
                            >
                              {stripLeadingPlus(db.table.assignVehicleBtn)}
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={loadingInvoiceId === enq.id}
                            onClick={() => handleOpenInvoiceForBooking(enq.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:border-[#0F284E] px-3 py-2 text-xs font-semibold text-[#0F284E] cursor-pointer"
                          >
                            <Receipt className="h-3.5 w-3.5 text-amber-500" />
                            <span>{locale === "fr" ? "Facture" : "Invoice"}</span>
                          </button>

                          <Link
                            href={`/admin/enquiries/${enq.id}`}
                            className="rounded-xl bg-[#0F284E] text-white px-3.5 py-2 text-xs font-semibold hover:bg-[#1A3E72]"
                          >
                            {db.schedule.viewDetails}
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ))}

      {/* MODAL 1: ASSIGN VEHICLE & DRIVER (Custom vehicle input fixed!) */}
      <AdminModal
        isOpen={Boolean(assigningEnquiry)}
        onClose={() => setAssigningEnquiry(null)}
        eyebrow={db.assignModal.eyebrow}
        title={db.assignModal.title}
        subtitle={
          assigningEnquiry
            ? `${assigningEnquiry.referenceCode} • ${assigningEnquiry.customerName} (${assigningEnquiry.pickupDate} ${assigningEnquiry.pickupTime})`
            : undefined
        }
        maxWidthClass="max-w-lg"
      >
        {assigningEnquiry && (
          <form onSubmit={handleAssignVehicle} className="p-6 space-y-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 block">
                {db.assignModal.selectVehicleLabel}
              </label>
              <select
                value={assignVehicleChoice}
                onChange={(e) => {
                  const val = e.target.value;
                  setAssignVehicleChoice(val);
                  if (val === CUSTOM_VEHICLE_SENTINEL) {
                    setAssignVehicleId("custom");
                  } else {
                    const found = vehicles.find((v) => v.name === val);
                    setAssignVehicleId(found ? found.id : "");
                  }
                }}
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
              >
                <option value="">{db.assignModal.choosePlaceholder}</option>
                {vehicles.map((rawV) => {
                  const v = localizeVehicle(rawV, locale);
                  return (
                    <option key={rawV.id} value={rawV.name}>
                      {v.name} (
                      {v.passengerCapacity
                        ? `${v.passengerCapacity} ${dict.common.seatsLabel}`
                        : dict.common.customWord}
                      )
                    </option>
                  );
                })}
                <option value={CUSTOM_VEHICLE_SENTINEL}>
                  {db.assignModal.otherPartnerVehicle}
                </option>
              </select>
            </div>

            {assignVehicleChoice === CUSTOM_VEHICLE_SENTINEL && (
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  {db.assignModal.customVehicleLabel} *
                </label>
                <input
                  type="text"
                  required
                  value={assignCustomVehicleName}
                  onChange={(e) => setAssignCustomVehicleName(e.target.value)}
                  placeholder={db.assignModal.customVehiclePlaceholder}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  {db.assignModal.driverNameLabel}
                </label>
                <input
                  type="text"
                  value={assignDriverName}
                  onChange={(e) => setAssignDriverName(e.target.value)}
                  placeholder={db.newBookingModal.driverNamePlaceholder}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  {db.assignModal.driverPhoneLabel}
                </label>
                <input
                  type="text"
                  value={assignDriverPhone}
                  onChange={(e) => setAssignDriverPhone(e.target.value)}
                  placeholder="+250 788 000 000"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setAssigningEnquiry(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                {db.assignModal.cancel}
              </button>
              <button
                type="submit"
                disabled={isAssigning || !resolvedAssignVehicleName}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] px-5 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
              >
                {isAssigning && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>
                  {isAssigning ? db.assignModal.saving : db.assignModal.save}
                </span>
              </button>
            </div>
          </form>
        )}
      </AdminModal>

      {/* MODAL 2: QUICK INTERNAL STAFF NOTE */}
      <AdminModal
        isOpen={Boolean(quickNoteEnquiry)}
        onClose={() => setQuickNoteEnquiry(null)}
        eyebrow={ed.privateNotesTitle}
        title={
          quickNoteEnquiry
            ? `${db.noteModal.titlePrefix}${quickNoteEnquiry.referenceCode}`
            : ""
        }
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleQuickNoteSubmit} className="p-6 space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 block">
              {db.noteModal.label}
            </label>
            <textarea
              rows={4}
              value={quickNoteText}
              onChange={(e) => setQuickNoteText(e.target.value)}
              placeholder={db.noteModal.placeholder}
              required
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setQuickNoteEnquiry(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              {db.noteModal.cancel}
            </button>
            <button
              type="submit"
              disabled={isSubmittingNote || !quickNoteText.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] px-4 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
            >
              {isSubmittingNote && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              <span>
                {isSubmittingNote ? db.noteModal.saving : db.noteModal.save}
              </span>
            </button>
          </div>
        </form>
      </AdminModal>

      {/* MODAL 3: CREATE WALK-IN / PHONE BOOKING */}
      <AdminModal
        isOpen={isNewBookingModalOpen}
        onClose={() => setIsNewBookingModalOpen(false)}
        eyebrow={db.newBookingModal.eyebrow}
        title={db.newBookingModal.title}
        maxWidthClass="max-w-2xl"
      >
        <form
          onSubmit={handleCreateNewBooking}
          className="p-6 space-y-5 text-xs"
        >
          {/* Section 1: Customer */}
          <div className="space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F284E] block">
              {db.newBookingModal.section1}
            </span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {db.newBookingModal.customerName}
                </label>
                <input
                  type="text"
                  required
                  placeholder={db.newBookingModal.customerNamePlaceholder}
                  value={newBookingData.customerName}
                  onChange={(e) =>
                    setNewBookingData({
                      ...newBookingData,
                      customerName: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {db.newBookingModal.phoneWhatsapp}
                </label>
                <input
                  type="text"
                  required
                  placeholder="+250 788 123 456"
                  value={newBookingData.customerPhone}
                  onChange={(e) =>
                    setNewBookingData({
                      ...newBookingData,
                      customerPhone: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {db.newBookingModal.emailAddress}
                </label>
                <input
                  type="email"
                  placeholder={db.newBookingModal.emailPlaceholder}
                  value={newBookingData.customerEmail}
                  onChange={(e) =>
                    setNewBookingData({
                      ...newBookingData,
                      customerEmail: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Journey */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F284E] block">
              {db.newBookingModal.section2}
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">
                  {db.newBookingModal.serviceType}
                </label>
                <select
                  value={newBookingData.serviceType}
                  onChange={(e) => {
                    const nextService = e.target.value;
                    setNewBookingData((prev) => ({
                      ...prev,
                      serviceType: nextService,
                      pickupLocation:
                        nextService === "apartments" &&
                        prev.pickupLocation ===
                          db.newBookingModal.defaultPickupLocation
                          ? ""
                          : nextService !== "apartments" &&
                              !prev.pickupLocation.trim()
                            ? db.newBookingModal.defaultPickupLocation
                            : prev.pickupLocation,
                    }));
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                >
                  <option value="car-rental">
                    {db.filters.serviceOptions.carRental}
                  </option>
                  <option value="airport-transfer">
                    {db.filters.serviceOptions.airportTransfer}
                  </option>
                  <option value="wedding-event">
                    {db.filters.serviceOptions.weddingEvent}
                  </option>
                  <option value="group-transport">
                    {db.filters.serviceOptions.groupTransport}
                  </option>
                  <option value="corporate-transport">
                    {db.filters.serviceOptions.corporateTransport}
                  </option>
                  <option value="chauffeur-service">
                    {db.filters.serviceOptions.chauffeurService}
                  </option>
                  <option value="apartments">
                    {db.filters.serviceOptions.apartments}
                  </option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {db.table.colStatus}
                </label>
                <select
                  value={newBookingData.status}
                  onChange={(e) =>
                    setNewBookingData({
                      ...newBookingData,
                      status: e.target.value as EnquiryRecord["status"],
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                >
                  <option value="Confirmed">{db.statuses.Confirmed}</option>
                  <option value="New">{db.statuses.New}</option>
                  <option value="Quoted">{db.statuses.Quoted}</option>
                  <option value="Contacted">{db.statuses.Contacted}</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {newBookingData.serviceType === "apartments"
                    ? locale === "fr"
                      ? "Occupants"
                      : "Guests"
                    : db.newBookingModal.passengerCount}
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={newBookingData.passengerCount}
                  onChange={(e) =>
                    setNewBookingData({
                      ...newBookingData,
                      passengerCount: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {newBookingData.serviceType === "apartments"
                    ? locale === "fr"
                      ? "Date d’arrivée *"
                      : "Check-in Date *"
                    : db.newBookingModal.pickupDate}
                </label>
                <input
                  type="date"
                  required
                  value={newBookingData.pickupDate}
                  onChange={(e) =>
                    setNewBookingData({
                      ...newBookingData,
                      pickupDate: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {newBookingData.serviceType === "apartments"
                    ? locale === "fr"
                      ? "Heure d’arrivée *"
                      : "Check-in Time *"
                    : db.newBookingModal.pickupTime}
                </label>
                <input
                  type="time"
                  required
                  value={newBookingData.pickupTime}
                  onChange={(e) =>
                    setNewBookingData({
                      ...newBookingData,
                      pickupTime: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {newBookingData.serviceType === "apartments"
                    ? locale === "fr"
                      ? "Date de départ"
                      : "Check-out Date"
                    : locale === "fr"
                      ? "Date de retour"
                      : "Return Date"}
                </label>
                <input
                  type="date"
                  min={newBookingData.pickupDate}
                  value={newBookingData.returnDate}
                  onChange={(e) =>
                    setNewBookingData({
                      ...newBookingData,
                      returnDate: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {newBookingData.serviceType === "apartments"
                    ? locale === "fr"
                      ? "Quartier / Appartement à Kigali *"
                      : "Preferred Kigali Area / Apartment *"
                    : db.newBookingModal.pickupLocation}
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    newBookingData.serviceType === "apartments"
                      ? locale === "fr"
                        ? "ex. Kiyovu, Kimihurura, Nyarutarama"
                        : "e.g. Kiyovu, Kimihurura, Nyarutarama"
                      : db.newBookingModal.pickupLocationPlaceholder
                  }
                  value={newBookingData.pickupLocation}
                  onChange={(e) =>
                    setNewBookingData({
                      ...newBookingData,
                      pickupLocation: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {newBookingData.serviceType === "apartments"
                    ? locale === "fr"
                      ? "Préférences / Accueil KGL en option"
                      : "Stay Preferences / Optional KGL Pickup"
                    : db.newBookingModal.dropoffLocation}
                </label>
                <input
                  type="text"
                  placeholder={
                    newBookingData.serviceType === "apartments"
                      ? locale === "fr"
                        ? "ex. 2 chambres, Wi-Fi, transfert KGL"
                        : "e.g. 2 bedrooms, Wi-Fi, plus KGL pickup"
                      : db.newBookingModal.dropoffLocationPlaceholder
                  }
                  value={newBookingData.dropoffLocation}
                  onChange={(e) =>
                    setNewBookingData({
                      ...newBookingData,
                      dropoffLocation: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {newBookingData.serviceType === "airport-transfer" && (
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    {db.newBookingModal.flightNumber}
                  </label>
                  <input
                    type="text"
                    placeholder={db.newBookingModal.flightNumberPlaceholder}
                    value={newBookingData.flightNumber}
                    onChange={(e) =>
                      setNewBookingData({
                        ...newBookingData,
                        flightNumber: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {db.newBookingModal.quotedPriceRwf}
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder={db.newBookingModal.quotedPricePlaceholder}
                  value={newBookingData.quotedPriceRwf}
                  onChange={(e) =>
                    setNewBookingData({
                      ...newBookingData,
                      quotedPriceRwf: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Fleet & Driver */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F284E] block">
                {db.newBookingModal.section3}
              </span>
              {newBookingData.serviceType === "chauffeur-service" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                  <UserCheck className="h-3 w-3 text-emerald-600" />
                  <span>
                    {locale === "fr"
                      ? "Attribution d’un chauffeur vérifié"
                      : "Vetted Driver Assignment"}
                  </span>
                </span>
              )}
              {newBookingData.serviceType === "apartments" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                  <span>
                    {locale === "fr"
                      ? "Optionnel pour les séjours meublés"
                      : "Optional for Apartment Stays"}
                  </span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {db.newBookingModal.assignVehicle}
                </label>
                <select
                  value={newBookingData.assignedVehicleName}
                  onChange={(e) => {
                    const name = e.target.value;
                    const found = vehicles.find((v) => v.name === name);
                    setNewBookingData({
                      ...newBookingData,
                      assignedVehicleName: name,
                      assignedVehicleId: found ? found.id : "",
                    });
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                >
                  <option value="">{db.newBookingModal.noVehicleYet}</option>
                  {vehicles.map((rawV) => {
                    const v = localizeVehicle(rawV, locale);
                    return (
                      <option key={rawV.id} value={rawV.name}>
                        {v.name}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {db.newBookingModal.driverName}
                </label>
                <input
                  type="text"
                  placeholder={db.newBookingModal.driverNamePlaceholder}
                  value={newBookingData.driverName}
                  onChange={(e) =>
                    setNewBookingData({
                      ...newBookingData,
                      driverName: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {db.newBookingModal.driverPhone}
                </label>
                <input
                  type="text"
                  placeholder="+250 788 000 000"
                  value={newBookingData.driverPhone}
                  onChange={(e) =>
                    setNewBookingData({
                      ...newBookingData,
                      driverPhone: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                {db.newBookingModal.notesLabel}
              </label>
              <textarea
                rows={2}
                placeholder={db.newBookingModal.notesPlaceholder}
                value={newBookingData.customerNotes}
                onChange={(e) =>
                  setNewBookingData({
                    ...newBookingData,
                    customerNotes: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsNewBookingModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              {db.newBookingModal.cancel}
            </button>
            <button
              type="submit"
              disabled={isSubmittingNewBooking}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] px-5 py-2.5 font-bold text-white disabled:opacity-50 cursor-pointer"
            >
              {isSubmittingNewBooking && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              <span>
                {isSubmittingNewBooking
                  ? db.newBookingModal.recording
                  : db.newBookingModal.submit}
              </span>
            </button>
          </div>
        </form>
      </AdminModal>

      {/* INVOICE MODAL */}
      {invoiceToView && (
        <InvoiceModal
          key={invoiceToView.id}
          invoice={invoiceToView}
          isOpen={Boolean(invoiceToView)}
          onClose={() => setInvoiceToView(null)}
          onUpdateInvoice={(updated) => setInvoiceToView(updated)}
        />
      )}
    </div>
  );
}
