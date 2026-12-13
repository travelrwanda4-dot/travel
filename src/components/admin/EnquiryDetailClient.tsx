"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  EnquiryRecord,
  StatusHistoryItem,
  EnquiryNoteItem,
  NotificationLogItem,
  Vehicle,
  InvoiceRecord,
  isContactMessageEnquiry,
} from "@/lib/seed-data";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { getServiceLabelBySlug } from "@/lib/i18n";
import { localizeVehicle } from "@/lib/i18n/catalog";
import { InvoiceModal } from "./InvoiceModal";
import { AdminServiceBadge } from "./AdminServiceBadge";
import {
  AdminToast,
  ConfirmDialog,
  useAdminToast,
  useSyncedState,
} from "./AdminUi";
import {
  AlertTriangle,
  RotateCcw,
  MessageSquare,
  Send,
  UserCheck,
  Car,
  Receipt,
  Edit3,
  Trash2,
  Phone,
  Mail,
  Loader2,
  Check,
  X,
  Clock,
  MapPin,
} from "lucide-react";

interface Props {
  enquiry: EnquiryRecord;
  history: StatusHistoryItem[];
  notes: EnquiryNoteItem[];
  notifications: NotificationLogItem[];
  adminEmail: string;
  vehicles?: Vehicle[];
}

const CUSTOM_VEHICLE_SENTINEL = "__custom__";

function formatServiceDataKey(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatServiceDataValue(value: unknown): string {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.join(", ");
  if (value === null || value === undefined) return "";
  return String(value);
}

export function EnquiryDetailClient({
  enquiry: initialEnquiry,
  history: initialHistory,
  notes: initialNotes,
  notifications: initialNotifications,
  adminEmail,
  vehicles = [],
}: Props) {
  const router = useRouter();
  const { locale, dict } = useI18n();
  const fr = locale === "fr";
  const ed = dict.admin.enquiryDetailClient;
  const statusesMap: Record<string, string> =
    dict.admin.bookingsDashboard.statuses;
  const getStatusLabel = (status: string) => statusesMap[status] || status;
  const dateLocale = locale === "fr" ? "fr-FR" : "en-US";
  const { toast, showToast, dismissToast } = useAdminToast();

  // Live local state synced with server props
  const [enquiry, setEnquiry] = useSyncedState<EnquiryRecord>(initialEnquiry);
  const [history, setHistory] = useSyncedState<StatusHistoryItem[]>(initialHistory);
  const [notes, setNotes] = useSyncedState<EnquiryNoteItem[]>(initialNotes);
  const [notifications] = useSyncedState<NotificationLogItem[]>(initialNotifications);

  // Inline Edit Booking State
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [isSavingDetails, setIsSavingDetails] = useState(false);
  const [editDetails, setEditDetails] = useState({
    serviceType: initialEnquiry.serviceType,
    customerName: initialEnquiry.customerName,
    customerPhone: initialEnquiry.customerPhone,
    customerEmail: initialEnquiry.customerEmail,
    pickupLocation: initialEnquiry.pickupLocation,
    dropoffLocation: initialEnquiry.dropoffLocation || "",
    pickupDate: initialEnquiry.pickupDate,
    pickupTime: initialEnquiry.pickupTime,
    returnDate: initialEnquiry.returnDate || "",
    returnTime: initialEnquiry.returnTime || "",
    passengerCount: initialEnquiry.passengerCount,
    customerNotes: initialEnquiry.customerNotes || "",
  });

  // Status Workflow State
  const [selectedStatus, setSelectedStatus] = useState<EnquiryRecord["status"]>(
    initialEnquiry.status
  );
  const [statusNote, setStatusNote] = useState("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Fleet & Driver Allocation State (fixes broken Other Partner Vehicle input!)
  const initialMatchedVehicle = vehicles.find(
    (v) => v.name === initialEnquiry.assignedVehicleName
  );
  const [vehicleChoice, setVehicleChoice] = useState<string>(() => {
    if (!initialEnquiry.assignedVehicleName) return "";
    return initialMatchedVehicle
      ? initialMatchedVehicle.name
      : CUSTOM_VEHICLE_SENTINEL;
  });
  const [customVehicleName, setCustomVehicleName] = useState<string>(() =>
    initialEnquiry.assignedVehicleName && !initialMatchedVehicle
      ? initialEnquiry.assignedVehicleName
      : ""
  );
  const [assignedVehicleId, setAssignedVehicleId] = useState(
    initialEnquiry.assignedVehicleId || ""
  );
  const [driverName, setDriverName] = useState(initialEnquiry.driverName || "");
  const [driverPhone, setDriverPhone] = useState(
    initialEnquiry.driverPhone || ""
  );
  const [quotedPrice, setQuotedPrice] = useState(
    initialEnquiry.quotedPriceRwf !== null &&
      initialEnquiry.quotedPriceRwf !== undefined
      ? String(initialEnquiry.quotedPriceRwf)
      : ""
  );
  const [isSavingFleet, setIsSavingFleet] = useState(false);

  // Notes & Email Retry
  const [newNoteBody, setNewNoteBody] = useState("");
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [isRetryingEmail, setIsRetryingEmail] = useState(false);

  // Invoice & Delete State
  const [invoiceToView, setInvoiceToView] = useState<InvoiceRecord | null>(
    null
  );
  const [isLoadingInvoice, setIsLoadingInvoice] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const openEditDetails = () => {
    setEditDetails({
      serviceType: enquiry.serviceType,
      customerName: enquiry.customerName,
      customerPhone: enquiry.customerPhone,
      customerEmail: enquiry.customerEmail,
      pickupLocation: enquiry.pickupLocation,
      dropoffLocation: enquiry.dropoffLocation || "",
      pickupDate: enquiry.pickupDate,
      pickupTime: enquiry.pickupTime,
      returnDate: enquiry.returnDate || "",
      returnTime: enquiry.returnTime || "",
      passengerCount: enquiry.passengerCount,
      customerNotes: enquiry.customerNotes || "",
    });
    setIsEditingDetails(true);
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingDetails(true);
    try {
      const res = await fetch(`/api/admin/enquiries/${enquiry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceType: editDetails.serviceType,
          customerName: editDetails.customerName.trim(),
          customerPhone: editDetails.customerPhone.trim(),
          customerEmail: editDetails.customerEmail.trim(),
          pickupLocation: editDetails.pickupLocation.trim(),
          dropoffLocation: editDetails.dropoffLocation.trim(),
          pickupDate: editDetails.pickupDate,
          pickupTime: editDetails.pickupTime,
          returnDate: editDetails.returnDate || null,
          returnTime: editDetails.returnDate
            ? editDetails.returnTime || null
            : null,
          passengerCount: Math.max(1, Number(editDetails.passengerCount) || 1),
          customerNotes: editDetails.customerNotes.trim() || null,
          auditNote: fr
            ? "Détails client / trajet modifiés par l’administrateur"
            : "Customer & journey details updated by admin",
          locale,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        enquiry?: EnquiryRecord;
        error?: string;
      };
      if (!res.ok || !data.enquiry) {
        throw new Error(data.error || "Failed to save booking details");
      }
      setEnquiry(data.enquiry);
      setIsEditingDetails(false);
      showToast(
        fr ? "Détails de réservation mis à jour." : "Booking details saved."
      );
      router.refresh();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to save booking details",
        "error"
      );
    } finally {
      setIsSavingDetails(false);
    }
  };

  const handleOpenInvoice = async () => {
    setIsLoadingInvoice(true);
    try {
      const res = await fetch("/api/admin/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enquiryId: enquiry.id, action: "generate" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate invoice");
      setInvoiceToView(data.invoice);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to generate invoice";
      showToast(msg, "error");
    } finally {
      setIsLoadingInvoice(false);
    }
  };

  const handleStatusChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdatingStatus(true);

    try {
      const label = getStatusLabel(selectedStatus);
      const noteText = statusNote.trim() || `${ed.autoStatusNotePrefix}${label}`;
      const res = await fetch(`/api/admin/enquiries/${enquiry.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: selectedStatus,
          note: noteText,
          locale,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        enquiry?: EnquiryRecord;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || ed.failedUpdateStatus);

      const previousStatus = enquiry.status;
      setEnquiry((prev) => ({
        ...prev,
        ...(data.enquiry || {}),
        status: selectedStatus,
      }));
      setHistory((prev) => [
        {
          id: `local-hist-${Date.now()}`,
          enquiryId: enquiry.id,
          previousStatus,
          newStatus: selectedStatus,
          changedByEmail: adminEmail,
          note: noteText,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setStatusNote("");
      showToast(`${ed.statusUpdatedPrefix}${label}`);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : ed.failedUpdateStatus;
      showToast(ed.errorUpdatingStatus + msg, "error");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteBody.trim()) return;

    setIsAddingNote(true);
    try {
      const res = await fetch(`/api/admin/enquiries/${enquiry.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: newNoteBody.trim(), locale }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        note?: EnquiryNoteItem;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || ed.failedAddNote);

      if (data.note) {
        setNotes((prev) => [data.note!, ...prev]);
      }
      setNewNoteBody("");
      showToast(fr ? "Note interne ajoutée." : "Staff note added.");
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : ed.failedAddNote;
      showToast(ed.errorAddingNote + msg, "error");
    } finally {
      setIsAddingNote(false);
    }
  };

  // Fixed Fleet, Driver & Pricing save (works with vehicle, custom vehicle, unassigned, or price-only update!)
  const handleSaveFleetAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingFleet(true);

    try {
      const resolvedVehicleName =
        vehicleChoice === CUSTOM_VEHICLE_SENTINEL
          ? customVehicleName.trim()
          : vehicleChoice.trim();

      const resolvedVehicleId = !resolvedVehicleName
        ? null
        : vehicleChoice === CUSTOM_VEHICLE_SENTINEL
          ? "custom"
          : assignedVehicleId || "custom";

      const parsedPrice =
        quotedPrice.trim() === "" ? null : Number(quotedPrice.trim());
      if (parsedPrice !== null && (!Number.isFinite(parsedPrice) || parsedPrice < 0)) {
        throw new Error(
          fr ? "Le tarif indiqué est invalide." : "Please enter a valid price."
        );
      }

      const matched = vehicles.find((v) => v.name === resolvedVehicleName);
      const displayVehicleName = matched
        ? localizeVehicle(matched, locale).name
        : resolvedVehicleName;

      const auditParts: string[] = [];
      if (resolvedVehicleName) {
        auditParts.push(
          `${ed.assignNotePrefix}${displayVehicleName}${
            driverName.trim()
              ? ` (${ed.assignNoteDriverPrefix}${driverName.trim()})`
              : ""
          }`
        );
      } else if (enquiry.assignedVehicleName) {
        auditParts.push(
          fr ? "Attribution véhicule retirée" : "Vehicle assignment cleared"
        );
      }
      if (parsedPrice !== null) {
        auditParts.push(
          `${fr ? "Tarif :" : "Price:"} ${parsedPrice.toLocaleString()} RWF`
        );
      }

      const res = await fetch(`/api/admin/enquiries/${enquiry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignedVehicleId: resolvedVehicleId,
          assignedVehicleName: resolvedVehicleName || null,
          driverName: driverName.trim() || null,
          driverPhone: driverPhone.trim() || null,
          quotedPriceRwf: parsedPrice,
          auditNote: auditParts.join(" · ") || ed.fleetSavedMsg,
          locale,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        enquiry?: EnquiryRecord;
        error?: string;
      };
      if (!res.ok || !data.enquiry) {
        throw new Error(data.error || ed.failedAssignVehicle);
      }

      setEnquiry(data.enquiry);
      showToast(ed.fleetSavedMsg);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : ed.failedAssignVehicle;
      showToast(ed.errorSavingFleet + msg, "error");
    } finally {
      setIsSavingFleet(false);
    }
  };

  const handleRetryNotification = async () => {
    setIsRetryingEmail(true);
    try {
      const res = await fetch(
        `/api/admin/enquiries/${enquiry.id}/retry-notification`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ locale }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || ed.retryFailed);
      showToast(ed.retryTriggeredMsg, "info");
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : ed.retryFailed;
      showToast(ed.retryErrorPrefix + msg, "error");
    } finally {
      setIsRetryingEmail(false);
    }
  };

  const handleDeleteBooking = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/enquiries/${enquiry.id}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to delete booking");
      router.push("/admin");
      router.refresh();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to delete booking",
        "error"
      );
      setIsDeleting(false);
      setIsDeleteConfirmOpen(false);
    }
  };

  const cleanPhone = enquiry.customerPhone.replace(/[^0-9]/g, "");
  const waText = `${ed.whatsappEnquiryGreeting}${enquiry.customerName}${ed.whatsappEnquiryMid}${enquiry.referenceCode}]:`;
  const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(waText)}`;
  const preferredContactLabel =
    dict.contact.form.replyMethods[
      enquiry.preferredContactMethod as "whatsapp" | "phone" | "email"
    ] || enquiry.preferredContactMethod;

  const isContactMsg = isContactMessageEnquiry(enquiry);
  const contactMessageBody =
    typeof enquiry.serviceSpecificData?.message === "string" &&
    enquiry.serviceSpecificData.message.trim()
      ? enquiry.serviceSpecificData.message.trim()
      : (enquiry.customerNotes || "")
          .replace(/^\[Webform Message[^\]]*\]\s*\n?/i, "")
          .trim();
  const contactTopic =
    typeof enquiry.serviceSpecificData?.topic === "string" &&
    enquiry.serviceSpecificData.topic.trim()
      ? enquiry.serviceSpecificData.topic.trim()
      : enquiry.serviceType;

  const hiddenDetailKeys = new Set([
    "source",
    "topic",
    "message",
    "preferredVehicleSlug",
  ]);
  const serviceSpecificEntries = Object.entries(
    enquiry.serviceSpecificData || {}
  ).filter(([key, val]) => {
    if (hiddenDetailKeys.has(key)) return false;
    const formatted = formatServiceDataValue(val);
    return formatted.trim().length > 0;
  });

  const statusTone =
    enquiry.status === "Confirmed"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : enquiry.status === "New"
        ? "bg-amber-50 text-amber-900 border-amber-300"
        : enquiry.status === "Cancelled"
          ? "bg-rose-50 text-rose-800 border-rose-200"
          : enquiry.status === "Quoted"
            ? "bg-violet-50 text-violet-800 border-violet-200"
            : enquiry.status === "Contacted"
              ? "bg-sky-50 text-sky-800 border-sky-200"
              : "bg-slate-100 text-slate-700 border-slate-200";

  return (
    <div className="space-y-6">
      <AdminToast toast={toast} onDismiss={dismissToast} />

      {/* Quick Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F284E] text-[#FACC15]">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {isContactMsg && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  <Mail className="h-3 w-3 text-emerald-600" />
                  <span>{fr ? "Message contact" : "Contact Message"}</span>
                </span>
              )}
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${statusTone}`}
              >
                {getStatusLabel(enquiry.status)}
              </span>
              {!isContactMsg && enquiry.quotedPriceRwf ? (
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-mono font-bold text-emerald-800">
                  {enquiry.quotedPriceRwf.toLocaleString()} RWF
                </span>
              ) : null}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {enquiry.customerName} &bull;{" "}
              {isContactMsg
                ? contactTopic
                : getServiceLabelBySlug(enquiry.serviceType, dict)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 px-3.5 py-2 text-xs font-bold text-emerald-800 transition-colors"
          >
            <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
            <span>WhatsApp</span>
          </a>

          {!isContactMsg && (
            <button
              type="button"
              onClick={openEditDetails}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:border-[#0F284E] px-3.5 py-2 text-xs font-semibold text-[#0F284E] transition-colors cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>{fr ? "Modifier dossier" : "Edit Details"}</span>
            </button>
          )}

          {!isContactMsg && (
            <button
              type="button"
              onClick={handleOpenInvoice}
              disabled={isLoadingInvoice}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] text-white px-4 py-2 text-xs font-bold transition-colors shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isLoadingInvoice ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FACC15]" />
              ) : (
                <Receipt className="h-3.5 w-3.5 text-[#FACC15]" />
              )}
              <span>
                {isLoadingInvoice
                  ? fr
                    ? "Génération..."
                    : "Loading..."
                  : fr
                    ? "Facture officielle"
                    : "Official Invoice"}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsDeleteConfirmOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-600 transition-colors cursor-pointer"
            title={fr ? "Supprimer la réservation" : "Delete Booking"}
            aria-label={fr ? "Supprimer la réservation" : "Delete Booking"}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Col: Customer, Journey & Audit Trail */}
        <div className="lg:col-span-7 space-y-6">
          {isEditingDetails ? (
            <form
              onSubmit={handleSaveDetails}
              className="rounded-2xl border-2 border-[#0F284E]/30 bg-white p-6 shadow-sm space-y-4 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-display text-lg font-bold text-[#0F284E]">
                  {fr
                    ? "Modifier les informations client & trajet"
                    : "Edit Customer & Journey Details"}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsEditingDetails(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {ed.fullName} *
                  </label>
                  <input
                    type="text"
                    required
                    value={editDetails.customerName}
                    onChange={(e) =>
                      setEditDetails({
                        ...editDetails,
                        customerName: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {ed.contactPhoneWhatsapp} *
                  </label>
                  <input
                    type="text"
                    required
                    value={editDetails.customerPhone}
                    onChange={(e) =>
                      setEditDetails({
                        ...editDetails,
                        customerPhone: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {ed.email}
                  </label>
                  <input
                    type="email"
                    value={editDetails.customerEmail}
                    onChange={(e) =>
                      setEditDetails({
                        ...editDetails,
                        customerEmail: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  {ed.serviceType}
                </label>
                <select
                  value={editDetails.serviceType}
                  onChange={(e) =>
                    setEditDetails({
                      ...editDetails,
                      serviceType: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                >
                  <option value="car-rental">
                    {dict.admin.bookingsDashboard.filters.serviceOptions.carRental}
                  </option>
                  <option value="airport-transfer">
                    {dict.admin.bookingsDashboard.filters.serviceOptions.airportTransfer}
                  </option>
                  <option value="chauffeur-service">
                    {dict.admin.bookingsDashboard.filters.serviceOptions.chauffeurService}
                  </option>
                  <option value="apartments">
                    {dict.admin.bookingsDashboard.filters.serviceOptions.apartments}
                  </option>
                  <option value="wedding-event">
                    {dict.admin.bookingsDashboard.filters.serviceOptions.weddingEvent}
                  </option>
                  <option value="group-transport">
                    {dict.admin.bookingsDashboard.filters.serviceOptions.groupTransport}
                  </option>
                  <option value="corporate-transport">
                    {dict.admin.bookingsDashboard.filters.serviceOptions.corporateTransport}
                  </option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {editDetails.serviceType === "apartments"
                      ? fr
                        ? "Quartier / Appartement *"
                        : "Preferred Area / Apartment *"
                      : `${ed.pickupLocation} *`}
                  </label>
                  <input
                    type="text"
                    required
                    value={editDetails.pickupLocation}
                    onChange={(e) =>
                      setEditDetails({
                        ...editDetails,
                        pickupLocation: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {ed.dropoffDestination}
                  </label>
                  <input
                    type="text"
                    value={editDetails.dropoffLocation}
                    onChange={(e) =>
                      setEditDetails({
                        ...editDetails,
                        dropoffLocation: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="col-span-2 sm:col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">
                    {fr ? "Date départ" : "Pickup Date"}
                  </label>
                  <input
                    type="date"
                    required
                    value={editDetails.pickupDate}
                    onChange={(e) =>
                      setEditDetails({
                        ...editDetails,
                        pickupDate: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {fr ? "Heure" : "Time"}
                  </label>
                  <input
                    type="time"
                    required
                    value={editDetails.pickupTime}
                    onChange={(e) =>
                      setEditDetails({
                        ...editDetails,
                        pickupTime: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {fr ? "Retour" : "Return Date"}
                  </label>
                  <input
                    type="date"
                    value={editDetails.returnDate}
                    onChange={(e) =>
                      setEditDetails({
                        ...editDetails,
                        returnDate: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {ed.passengers}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={editDetails.passengerCount}
                    onChange={(e) =>
                      setEditDetails({
                        ...editDetails,
                        passengerCount: Math.max(
                          1,
                          Number(e.target.value) || 1
                        ),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  {ed.customerNotesRequests}
                </label>
                <textarea
                  rows={2}
                  value={editDetails.customerNotes}
                  onChange={(e) =>
                    setEditDetails({
                      ...editDetails,
                      customerNotes: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditingDetails(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  {fr ? "Annuler" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={isSavingDetails}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] px-5 py-2 font-bold text-white cursor-pointer disabled:opacity-50"
                >
                  {isSavingDetails ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5 text-[#FACC15]" />
                  )}
                  <span>{fr ? "Enregistrer" : "Save Changes"}</span>
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Card 1: Customer Info */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-display text-lg font-bold text-[#0F284E]">
                    {ed.customerInfoTitle}
                  </h3>
                  <div className="flex items-center gap-2">
                    <a
                      href={`tel:${enquiry.customerPhone}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                    >
                      <Phone className="h-3 w-3 text-[#0F284E]" />
                      <span>{fr ? "Appeler" : "Call"}</span>
                    </a>
                    {enquiry.customerEmail && (
                      <a
                        href={`mailto:${enquiry.customerEmail}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                      >
                        <Mail className="h-3 w-3 text-[#0F284E]" />
                        <span>Email</span>
                      </a>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 uppercase font-bold block text-[10px]">
                      {ed.fullName}
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      {enquiry.customerName}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 uppercase font-bold block text-[10px]">
                      {ed.contactPhoneWhatsapp}
                    </span>
                    <span className="text-sm font-mono font-bold text-[#0F284E]">
                      {enquiry.customerPhone}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 uppercase font-bold block text-[10px]">
                      {ed.email}
                    </span>
                    <span className="text-xs text-slate-700">
                      {enquiry.customerEmail}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 uppercase font-bold block text-[10px]">
                      {ed.preferredChannel}
                    </span>
                    <span className="inline-flex rounded-md bg-[#0F284E]/8 px-2 py-0.5 text-[11px] font-bold text-[#0F284E] mt-0.5">
                      {preferredContactLabel}
                    </span>
                  </div>
                </div>

                {enquiry.bookingForSomeoneElse && (
                  <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5 text-xs space-y-1">
                    <strong className="text-amber-950 flex items-center gap-1.5">
                      <UserCheck className="h-3.5 w-3.5 text-amber-600" />
                      {ed.thirdPartyTitle}
                    </strong>
                    <p className="text-slate-700">
                      {ed.travellerName}{" "}
                      <strong>{enquiry.travellerName || ed.notSpecified}</strong>
                    </p>
                    <p className="text-slate-700">
                      {ed.travellerPhone}{" "}
                      <strong>
                        {enquiry.travellerPhone || ed.notSpecified}
                      </strong>
                    </p>
                  </div>
                )}
              </div>

              {/* Card 2: Contact Message Details OR Journey / Stay Logistics */}
              {isContactMsg ? (
                <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-2xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <h3 className="font-display text-lg font-bold text-[#065F46] flex items-center gap-2">
                      <Mail className="h-4 w-4 text-emerald-600" />
                      <span>
                        {fr ? "Message du visiteur" : "Contact Message Details"}
                      </span>
                    </h3>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800">
                      {contactTopic}
                    </span>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 border-l-4 border-l-emerald-500 p-4 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {contactMessageBody || ed.notSpecified}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <h3 className="font-display text-lg font-bold text-[#0F284E]">
                      {enquiry.serviceType === "apartments"
                        ? fr
                          ? "Détails du séjour & arrivée"
                          : "Apartment Stay & Arrival Details"
                        : ed.journeyLogisticsTitle}
                    </h3>
                    <AdminServiceBadge
                      serviceType={enquiry.serviceType}
                      label={getServiceLabelBySlug(enquiry.serviceType, dict)}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-slate-400 uppercase font-bold block text-[10px]">
                        {ed.serviceType}
                      </span>
                      <span className="text-sm font-bold text-[#0F284E]">
                        {getServiceLabelBySlug(enquiry.serviceType, dict)}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-400 uppercase font-bold block text-[10px]">
                        {enquiry.serviceType === "apartments"
                          ? fr
                            ? "Occupants"
                            : "Guests"
                          : ed.passengers}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {enquiry.passengerCount}
                        {enquiry.serviceType === "apartments"
                          ? fr
                            ? " personne(s)"
                            : " guest(s)"
                          : ed.personsSuffix}
                      </span>
                    </div>

                    {enquiry.serviceType !== "apartments" && (
                      <>
                        <div>
                          <span className="text-slate-400 uppercase font-bold block text-[10px]">
                            {dict.booking.wizard.driverOptionLabel}
                          </span>
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold mt-1 ${
                              enquiry.serviceSpecificData?.driverOption ===
                              "self-drive"
                                ? "bg-amber-100 text-amber-900"
                                : "bg-emerald-100 text-emerald-900"
                            }`}
                          >
                            {enquiry.serviceSpecificData?.driverOption ===
                            "self-drive"
                              ? dict.booking.wizard.selfDrive
                              : dict.booking.wizard.withDriver}
                          </span>
                        </div>

                        <div>
                          <span className="text-slate-400 uppercase font-bold block text-[10px]">
                            {dict.booking.wizard.vehicleCountLabel}
                          </span>
                          <span className="text-sm font-bold text-[#0F284E] mt-0.5 block">
                            {enquiry.serviceSpecificData?.vehicleCount || 1}{" "}
                            {(enquiry.serviceSpecificData?.vehicleCount || 1) ===
                            1
                              ? dict.booking.wizard.carSingular
                              : dict.booking.wizard.carPlural}
                          </span>
                        </div>
                      </>
                    )}

                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                      <span className="text-slate-400 uppercase font-bold flex items-center gap-1 text-[10px]">
                        <MapPin className="h-3 w-3 text-emerald-600" />
                        {enquiry.serviceType === "apartments"
                          ? fr
                            ? "Quartier / Appartement à Kigali"
                            : "Preferred Kigali Area / Apartment"
                          : ed.pickupLocation}
                      </span>
                      <span className="text-xs font-bold text-slate-900 mt-1 block">
                        {enquiry.pickupLocation}
                      </span>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                      <span className="text-slate-400 uppercase font-bold flex items-center gap-1 text-[10px]">
                        <MapPin className="h-3 w-3 text-[#0F284E]" />
                        {enquiry.serviceType === "apartments"
                          ? fr
                            ? "Préférences / Accueil KGL en option"
                            : "Stay Preferences / Optional KGL Pickup"
                          : ed.dropoffDestination}
                      </span>
                      <span className="text-xs font-semibold text-slate-700 mt-1 block">
                        {enquiry.dropoffLocation || ed.notSpecified}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-400 uppercase font-bold block text-[10px]">
                        {enquiry.serviceType === "apartments"
                          ? fr
                            ? "Date & heure d’arrivée (Afrique/Kigali)"
                            : "Check-in Date & Time (Africa/Kigali)"
                          : ed.pickupDateTimeLabel}
                      </span>
                      <span className="text-xs font-mono font-bold text-[#0F284E]">
                        {enquiry.pickupDate} {ed.utcAtWord} {enquiry.pickupTime}
                      </span>
                    </div>

                    {enquiry.returnDate && (
                      <div>
                        <span className="text-slate-400 uppercase font-bold block text-[10px]">
                          {enquiry.serviceType === "apartments"
                            ? fr
                              ? "Date & heure de départ"
                              : "Check-out Date & Time"
                            : ed.returnDateTimeLabel}
                        </span>
                        <span className="text-xs font-mono font-semibold text-slate-800">
                          {enquiry.returnDate} {ed.utcAtWord}{" "}
                          {enquiry.returnTime || dict.common.notApplicable}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Human-readable Service-Specific Details (no ugly raw JSON!) */}
                  {serviceSpecificEntries.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        {ed.serviceSpecificDetails}
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {serviceSpecificEntries.map(([key, value]) => (
                          <div
                            key={key}
                            className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2 text-xs"
                          >
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              {formatServiceDataKey(key)}
                            </span>
                            <span className="font-semibold text-slate-800 break-words">
                              {formatServiceDataValue(value)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {enquiry.customerNotes && (
                    <div className="pt-3 border-t border-slate-100">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1.5">
                        {ed.customerNotesRequests}
                      </span>
                      <p className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 text-xs text-slate-700 italic leading-relaxed">
                        &ldquo;{enquiry.customerNotes}&rdquo;
                      </p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Status History Audit Trail */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="font-display text-lg font-bold text-[#0F284E] flex items-center gap-2 border-b border-slate-100 pb-3">
              <Clock className="h-4 w-4 text-[#0F284E]" />
              <span>{ed.auditTrailTitle}</span>
            </h3>
            <div className="space-y-3">
              {history.length === 0 ? (
                <p className="text-xs text-slate-400 italic">
                  {fr ? "Aucun historique." : "No status changes yet."}
                </p>
              ) : (
                history.map((hist) => (
                  <div
                    key={hist.id}
                    className="flex items-start gap-3 border-l-2 border-[#0F284E]/25 pl-4 text-xs"
                  >
                    <div>
                      <span className="font-mono text-[10px] text-slate-400 block">
                        {new Date(hist.createdAt).toLocaleString(dateLocale)} ·{" "}
                        {ed.changedByPrefix}
                        {hist.changedByEmail}
                      </span>
                      <p className="text-[#0F284E] font-bold mt-0.5">
                        {hist.previousStatus
                          ? getStatusLabel(hist.previousStatus)
                          : dict.common.notApplicable}{" "}
                        &rarr; {getStatusLabel(hist.newStatus)}
                      </p>
                      <p className="text-slate-600 mt-0.5">{hist.note}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Col: Fleet Allocation, Status Workflow, Staff Notes & Email Logs */}
        <div className="lg:col-span-5 space-y-6">
          {/* Vehicle, Driver & Agreed Price Card (Bookings only) */}
          {!isContactMsg && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="font-display text-lg font-bold text-[#0F284E] border-b border-slate-100 pb-3 flex items-center justify-between gap-2">
              <span>
                {enquiry.serviceType === "apartments"
                  ? fr
                    ? "Véhicule & chauffeur vérifié (optionnel)"
                    : "Optional Vehicle & Vetted Driver"
                  : enquiry.serviceType === "chauffeur-service"
                    ? fr
                      ? "Attribution véhicule & chauffeur vérifié"
                      : "Vehicle & Vetted Driver Allocation"
                    : ed.fleetAllocationTitle}
              </span>
              {enquiry.serviceType === "chauffeur-service" ? (
                <UserCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <Car className="h-4 w-4 text-amber-500 shrink-0" />
              )}
            </h3>

            <form
              onSubmit={handleSaveFleetAllocation}
              className="space-y-3.5 text-xs"
            >
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  {ed.assignedVehicle}
                </label>
                <select
                  value={vehicleChoice}
                  onChange={(e) => {
                    const val = e.target.value;
                    setVehicleChoice(val);
                    if (val === CUSTOM_VEHICLE_SENTINEL) {
                      setAssignedVehicleId("custom");
                    } else if (!val) {
                      setAssignedVehicleId("");
                    } else {
                      const v = vehicles.find((item) => item.name === val);
                      setAssignedVehicleId(v ? v.id : "");
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-[#0F284E] focus:bg-white focus:border-[#0F284E] focus:outline-none"
                >
                  <option value="">{ed.noVehicleAssigned}</option>
                  {vehicles.map((rawV) => {
                    const v = localizeVehicle(rawV, locale);
                    return (
                      <option key={rawV.id} value={rawV.name}>
                        {v.name} (
                        {v.passengerCapacity
                          ? `${v.passengerCapacity} ${dict.common.seatsLabel.toLowerCase()}`
                          : ed.customLabel}
                        )
                      </option>
                    );
                  })}
                  <option value={CUSTOM_VEHICLE_SENTINEL}>
                    {ed.otherPartnerVehicle}
                  </option>
                </select>
              </div>

              {vehicleChoice === CUSTOM_VEHICLE_SENTINEL && (
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                    {ed.customVehicleName}
                  </label>
                  <input
                    type="text"
                    value={customVehicleName}
                    placeholder={
                      dict.admin.bookingsDashboard.assignModal
                        .customVehiclePlaceholder
                    }
                    onChange={(e) => setCustomVehicleName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                    {ed.driverName}
                  </label>
                  <input
                    type="text"
                    placeholder={
                      dict.admin.bookingsDashboard.newBookingModal
                        .driverNamePlaceholder
                    }
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                    {ed.driverPhone}
                  </label>
                  <input
                    type="text"
                    placeholder="+250 788 000 000"
                    value={driverPhone}
                    onChange={(e) => setDriverPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  {ed.agreedPriceRwf}
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder={
                    dict.admin.bookingsDashboard.newBookingModal
                      .quotedPricePlaceholder
                  }
                  value={quotedPrice}
                  onChange={(e) => setQuotedPrice(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono font-bold text-[#0F284E] focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSavingFleet}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] py-2.5 text-xs font-bold text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSavingFleet && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>
                  {isSavingFleet ? ed.saving : ed.saveFleetAllocation}
                </span>
              </button>
            </form>
          </div>
          )}

          {/* Status Workflow Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="font-display text-lg font-bold text-[#0F284E] border-b border-slate-100 pb-3">
              {ed.statusWorkflowTitle}
            </h3>

            {selectedStatus === "Confirmed" && !enquiry.assignedVehicleName && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <strong>{ed.manualCheckPrefix}</strong>
                  {ed.manualCheckBody}
                </div>
              </div>
            )}

            <form onSubmit={handleStatusChange} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  {ed.updateStatus}
                </label>
                <select
                  value={selectedStatus}
                  onChange={(e) =>
                    setSelectedStatus(
                      e.target.value as EnquiryRecord["status"]
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-[#0F284E] focus:bg-white focus:border-[#0F284E] focus:outline-none"
                >
                  <option value="New">
                    {dict.admin.bookingsDashboard.statuses.New}
                  </option>
                  <option value="Contacted">
                    {dict.admin.bookingsDashboard.statuses.Contacted}
                  </option>
                  <option value="Quoted">
                    {dict.admin.bookingsDashboard.statuses.Quoted}
                  </option>
                  <option value="Confirmed">{ed.confirmedWithVehicle}</option>
                  <option value="Completed">
                    {dict.admin.bookingsDashboard.statuses.Completed}
                  </option>
                  <option value="Cancelled">
                    {dict.admin.bookingsDashboard.statuses.Cancelled}
                  </option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  {ed.auditNoteLabel}
                </label>
                <input
                  type="text"
                  placeholder={ed.auditNotePlaceholder}
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isUpdatingStatus}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] py-2.5 text-xs font-bold text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                {isUpdatingStatus && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>{ed.saveStatusChange}</span>
              </button>
            </form>
          </div>

          {/* Private Staff Notes */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="font-display text-lg font-bold text-[#0F284E]">
                {ed.privateNotesTitle}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {ed.privateNotesDesc}
              </p>
            </div>

            <form onSubmit={handleAddNote} className="space-y-2.5">
              <textarea
                rows={2}
                placeholder={ed.privateNotePlaceholder}
                value={newNoteBody}
                onChange={(e) => setNewNoteBody(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
              <button
                type="submit"
                disabled={isAddingNote || !newNoteBody.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F284E]/10 hover:bg-[#0F284E] px-3.5 py-2 text-xs font-bold text-[#0F284E] hover:text-white transition-colors cursor-pointer disabled:opacity-40"
              >
                {isAddingNote ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>{ed.addNote}</span>
              </button>
            </form>

            <div className="space-y-2 pt-2">
              {notes.length === 0 ? (
                <p className="text-xs text-slate-400 italic">
                  {ed.noInternalNotes}
                </p>
              ) : (
                notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-slate-200/80 p-3 bg-slate-50 text-xs"
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                      <span className="font-mono">{n.authorEmail}</span>
                      <span>
                        {new Date(n.createdAt).toLocaleDateString(dateLocale)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {n.body}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Email Notification Logs */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-base font-bold text-[#0F284E]">
                {ed.emailLogsTitle}
              </h3>
              <button
                type="button"
                onClick={handleRetryNotification}
                disabled={isRetryingEmail}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#0F284E] hover:bg-slate-50 cursor-pointer disabled:opacity-50"
              >
                <RotateCcw
                  className={`h-3 w-3 ${isRetryingEmail ? "animate-spin" : ""}`}
                />
                <span>{ed.retryEmails}</span>
              </button>
            </div>

            {notifications.length === 0 ? (
              <p className="text-xs text-slate-400 italic">{ed.noEmailLogs}</p>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="uppercase font-bold text-[#0F284E]">
                      {ed.recipientTypes[
                        notif.recipientType as "staff" | "customer"
                      ] || notif.recipientType}
                    </span>
                    <span
                      className={`font-bold ${
                        notif.status === "sent"
                          ? "text-emerald-700"
                          : notif.status === "unconfigured"
                            ? "text-amber-700"
                            : "text-rose-600"
                      }`}
                    >
                      {ed.emailStatuses[
                        notif.status as "sent" | "unconfigured" | "failed"
                      ] || notif.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 font-mono">
                    {notif.recipientEmail}
                  </p>
                  {notif.errorMessage && (
                    <p className="text-[10px] text-rose-600">
                      {notif.errorMessage}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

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

      {/* DELETE BOOKING CONFIRM */}
      <ConfirmDialog
        isOpen={isDeleteConfirmOpen}
        title={fr ? "Supprimer cette réservation ?" : "Delete this booking?"}
        description={
          fr
            ? `La réservation ${enquiry.referenceCode} (${enquiry.customerName}) ainsi que son historique et ses notes seront définitivement supprimés.`
            : `Booking ${enquiry.referenceCode} (${enquiry.customerName}), along with its notes and status history, will be permanently deleted.`
        }
        confirmLabel={fr ? "Supprimer" : "Delete Booking"}
        cancelLabel={fr ? "Annuler" : "Cancel"}
        isLoading={isDeleting}
        onConfirm={handleDeleteBooking}
        onCancel={() => setIsDeleteConfirmOpen(false)}
      />
    </div>
  );
}
