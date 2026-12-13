"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  InvoiceRecord,
  Vehicle,
  ServiceItem,
  EnquiryRecord,
  COMPANY_INVOICE_DETAILS,
} from "@/lib/seed-data";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { getServiceLabelBySlug } from "@/lib/i18n";
import { AdminServiceBadge } from "./AdminServiceBadge";
import { InvoiceModal } from "./InvoiceModal";
import {
  AdminModal,
  AdminToast,
  ConfirmDialog,
  getKigaliDateAnchors,
  useAdminToast,
  useSyncedState,
} from "./AdminUi";
import {
  Receipt,
  Search,
  Plus,
  Printer,
  MessageSquare,
  X,
  CheckCircle2,
  Trash2,
  Loader2,
  Wallet,
  Clock,
  Building2,
  Car,
} from "lucide-react";

interface Props {
  initialInvoices: InvoiceRecord[];
  vehicles: Vehicle[];
  services: ServiceItem[];
  enquiries: EnquiryRecord[];
  adminEmail: string;
}

function createEmptyInvoiceForm(todayYmd: string) {
  return {
    enquiryId: "",
    referenceCode: "",
    clientName: "",
    clientCompany: "",
    clientPhone: "",
    clientEmail: "",
    clientAddress: "",
    clientTin: "",
    serviceType: "car-rental",
    pickupLocation: "Kigali International Airport (KGL)",
    dropoffLocation: "",
    pickupDate: todayYmd,
    pickupTime: "09:00",
    dueDate: todayYmd,
    returnDate: "",
    vehicleName: "",
    driverName: "",
    driverPhone: "",
    passengerCount: 1,
    unitPriceRwf: 50000,
    quantity: 1,
    description: "Executive Chauffeur & Vehicle Hire",
    taxRatePercent: 0,
    status: "Issued" as InvoiceRecord["status"],
    notes:
      "Official Transport Tax Invoice. Thank you for choosing Travel Rwanda.",
  };
}

export function AdminInvoicesClient({
  initialInvoices,
  vehicles,
  enquiries,
}: Props) {
  const router = useRouter();
  const { locale, dict } = useI18n();
  const fr = locale === "fr";
  const { toast, showToast, dismissToast } = useAdminToast();

  const [invoices, setInvoices] = useSyncedState<InvoiceRecord[]>(initialInvoices);
  const [dateAnchors] = useState(getKigaliDateAnchors);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(
    null
  );
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyInvoiceId, setBusyInvoiceId] = useState<string | null>(null);
  const [invoiceToDelete, setInvoiceToDelete] = useState<InvoiceRecord | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const [newInvoiceData, setNewInvoiceData] = useState(() =>
    createEmptyInvoiceForm(dateAnchors.today)
  );

  const openCreateModal = () => {
    setNewInvoiceData(createEmptyInvoiceForm(dateAnchors.today));
    setIsCreateModalOpen(true);
  };

  const handleSelectBooking = (enquiryId: string) => {
    const enq = enquiries.find((e) => e.id === enquiryId);
    if (!enq) {
      setNewInvoiceData((prev) => ({
        ...prev,
        enquiryId: "",
        referenceCode: "",
      }));
      return;
    }

    setNewInvoiceData((prev) => ({
      ...prev,
      enquiryId: enq.id,
      referenceCode: enq.referenceCode,
      clientName: enq.customerName,
      clientPhone: enq.customerPhone,
      clientEmail: enq.customerEmail || "",
      clientAddress: enq.pickupLocation,
      serviceType: enq.serviceType,
      pickupLocation: enq.pickupLocation,
      dropoffLocation: enq.dropoffLocation || "",
      pickupDate: enq.pickupDate,
      pickupTime: enq.pickupTime,
      dueDate: enq.pickupDate || dateAnchors.today,
      returnDate: enq.returnDate || "",
      vehicleName: enq.assignedVehicleName || "",
      driverName: enq.driverName || "",
      driverPhone: enq.driverPhone || "",
      passengerCount: enq.passengerCount,
      unitPriceRwf: enq.quotedPriceRwf || 50000,
      quantity: 1,
      description:
        enq.serviceType === "apartments"
          ? `${getServiceLabelBySlug(enq.serviceType, dict)} — ${enq.pickupLocation}${enq.dropoffLocation ? ` (${enq.dropoffLocation})` : ""}`
          : `${getServiceLabelBySlug(enq.serviceType, dict)} — ${enq.pickupLocation} to ${enq.dropoffLocation || "Kigali"}`,
    }));
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const qty = Math.max(1, Number(newInvoiceData.quantity) || 1);
      const rate = Math.max(0, Number(newInvoiceData.unitPriceRwf) || 0);
      const items = [
        {
          id: `item-${Date.now()}-1`,
          description: newInvoiceData.description,
          quantity: qty,
          unitPriceRwf: rate,
          totalRwf: qty * rate,
        },
      ];

      const res = await fetch("/api/admin/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newInvoiceData,
          items,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        invoice?: InvoiceRecord;
        error?: string;
      };
      if (!res.ok || !data.invoice) {
        throw new Error(data.error || "Failed to create invoice");
      }

      setInvoices((prev) => [data.invoice!, ...prev]);
      setIsCreateModalOpen(false);
      setSelectedInvoice(data.invoice);
      showToast(
        fr
          ? `Facture ${data.invoice.invoiceNumber} créée.`
          : `Created invoice ${data.invoice.invoiceNumber}.`
      );
      router.refresh();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to create invoice",
        "error"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickMarkPaid = async (inv: InvoiceRecord) => {
    setBusyInvoiceId(inv.id);
    try {
      const res = await fetch(`/api/admin/invoices/${inv.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Paid" }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        invoice?: InvoiceRecord;
        error?: string;
      };
      if (!res.ok || !data.invoice) {
        throw new Error(data.error || "Failed to mark invoice as paid");
      }
      setInvoices((prev) =>
        prev.map((item) => (item.id === inv.id ? data.invoice! : item))
      );
      showToast(
        fr
          ? `${inv.invoiceNumber} marquée comme payée.`
          : `${inv.invoiceNumber} marked as Paid.`
      );
      router.refresh();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to update invoice",
        "error"
      );
    } finally {
      setBusyInvoiceId(null);
    }
  };

  const confirmDeleteInvoice = async () => {
    if (!invoiceToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/invoices/${invoiceToDelete.id}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete invoice");
      }
      const deletedNum = invoiceToDelete.invoiceNumber;
      setInvoices((prev) => prev.filter((i) => i.id !== invoiceToDelete.id));
      if (selectedInvoice?.id === invoiceToDelete.id) {
        setSelectedInvoice(null);
      }
      setInvoiceToDelete(null);
      showToast(
        fr ? `Facture ${deletedNum} supprimée.` : `Deleted ${deletedNum}.`,
        "info"
      );
      router.refresh();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to delete invoice",
        "error"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredInvoices = useMemo(() => {
    let result = [...invoices];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (i) =>
          i.invoiceNumber.toLowerCase().includes(q) ||
          i.clientName.toLowerCase().includes(q) ||
          i.clientPhone.toLowerCase().includes(q) ||
          (i.clientEmail && i.clientEmail.toLowerCase().includes(q)) ||
          (i.clientCompany && i.clientCompany.toLowerCase().includes(q)) ||
          (i.referenceCode && i.referenceCode.toLowerCase().includes(q)) ||
          (i.vehicleName && i.vehicleName.toLowerCase().includes(q))
      );
    }

    if (statusFilter === "pending") {
      result = result.filter(
        (i) =>
          i.status === "Issued" ||
          i.status === "Draft" ||
          i.status === "Overdue" ||
          i.status === "Partially Paid"
      );
    } else if (statusFilter !== "all") {
      result = result.filter(
        (i) => i.status.toLowerCase() === statusFilter.toLowerCase()
      );
    }

    return result.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [invoices, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const totalCount = invoices.length;
    const paidCount = invoices.filter((i) => i.status === "Paid").length;
    const pendingList = invoices.filter(
      (i) =>
        i.status === "Issued" ||
        i.status === "Draft" ||
        i.status === "Overdue" ||
        i.status === "Partially Paid"
    );

    const totalInvoicedRwf = invoices
      .filter((i) => i.status !== "Cancelled")
      .reduce((sum, i) => sum + i.totalRwf, 0);

    const paidTotalRwf = invoices
      .filter((i) => i.status === "Paid")
      .reduce((sum, i) => sum + i.totalRwf, 0);

    const pendingTotalRwf = pendingList.reduce((sum, i) => sum + i.totalRwf, 0);

    return {
      totalCount,
      paidCount,
      pendingCount: pendingList.length,
      totalInvoicedRwf,
      paidTotalRwf,
      pendingTotalRwf,
    };
  }, [invoices]);

  const getStatusStyle = (status: InvoiceRecord["status"]) => {
    switch (status) {
      case "Paid":
        return {
          pill: "bg-emerald-50 text-emerald-800 border-emerald-200",
          dot: "bg-emerald-500",
        };
      case "Issued":
        return {
          pill: "bg-sky-50 text-sky-800 border-sky-200",
          dot: "bg-sky-500",
        };
      case "Overdue":
        return {
          pill: "bg-rose-50 text-rose-800 border-rose-200",
          dot: "bg-rose-500",
        };
      case "Partially Paid":
        return {
          pill: "bg-amber-50 text-amber-900 border-amber-200",
          dot: "bg-amber-500",
        };
      case "Cancelled":
        return {
          pill: "bg-slate-100 text-slate-500 border-slate-200",
          dot: "bg-slate-400",
        };
      default:
        return {
          pill: "bg-slate-100 text-slate-700 border-slate-200",
          dot: "bg-slate-400",
        };
    }
  };

  return (
    <div className="space-y-6">
      <AdminToast toast={toast} onDismiss={dismissToast} />

      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0F284E]/60">
            {fr ? "Facturation & Devis" : "Commercial & Billing Center"}
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F284E] tracking-tight">
            {fr
              ? "Factures & Bons Officiels"
              : "Official Tax Invoices & Vouchers"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            {fr
              ? `Générez, personnalisez et imprimez vos factures officielles avec NIF (${COMPANY_INVOICE_DETAILS.tin}) et MoMo Pay (${COMPANY_INVOICE_DETAILS.momoMerchantCode}).`
              : `Generate, edit, and print verified Travel Rwanda invoices with Rwanda TIN (${COMPANY_INVOICE_DETAILS.tin}) and MoMo Pay (${COMPANY_INVOICE_DETAILS.momoMerchantCode}).`}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] px-5 py-2.5 text-xs font-bold text-white shadow-sm shadow-[#0F284E]/20 transition-all cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4 text-[#FACC15]" />
          <span>{fr ? "Nouvelle facture" : "Create Invoice"}</span>
        </button>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
            statusFilter === "all"
              ? "border-[#0F284E] bg-white ring-2 ring-[#0F284E]/15 shadow-sm"
              : "border-slate-200 bg-white hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase font-bold tracking-wider text-slate-500">
              {fr ? "Total facturé" : "Total Invoiced"}
            </span>
            <Receipt className="h-4 w-4 text-[#0F284E]" />
          </div>
          <span className="font-mono text-lg sm:text-xl font-black text-[#0F284E] mt-1.5 block">
            {stats.totalInvoicedRwf.toLocaleString()} RWF
          </span>
          <span className="text-[11px] text-slate-500 block mt-0.5">
            {stats.totalCount} {fr ? "facture(s)" : "invoice(s)"}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter(statusFilter === "Paid" ? "all" : "Paid")
          }
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
            statusFilter === "Paid"
              ? "border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-400/25 shadow-sm"
              : "border-slate-200 bg-white hover:border-emerald-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase font-bold tracking-wider text-emerald-700">
              {fr ? "Encaissé & Payé" : "Collected & Paid"}
            </span>
            <Wallet className="h-4 w-4 text-emerald-600" />
          </div>
          <span className="font-mono text-lg sm:text-xl font-black text-emerald-800 mt-1.5 block">
            {stats.paidTotalRwf.toLocaleString()} RWF
          </span>
          <span className="text-[11px] text-emerald-700/80 block mt-0.5">
            {stats.paidCount} {fr ? "payée(s)" : "paid"}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter(statusFilter === "pending" ? "all" : "pending")
          }
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
            statusFilter === "pending"
              ? "border-amber-500 bg-amber-50/70 ring-2 ring-amber-400/25 shadow-sm"
              : "border-slate-200 bg-white hover:border-amber-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase font-bold tracking-wider text-amber-800">
              {fr ? "En attente / Dû" : "Outstanding / Due"}
            </span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <span className="font-mono text-lg sm:text-xl font-black text-amber-900 mt-1.5 block">
            {stats.pendingTotalRwf.toLocaleString()} RWF
          </span>
          <span className="text-[11px] text-amber-800/80 block mt-0.5">
            {stats.pendingCount} {fr ? "en attente" : "pending"}
          </span>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase font-bold tracking-wider text-slate-500">
              {fr ? "Infos fiscales" : "Official Details"}
            </span>
            <Building2 className="h-4 w-4 text-[#0F284E]" />
          </div>
          <div className="text-xs font-bold text-[#0F284E] mt-2 font-mono">
            TIN: {COMPANY_INVOICE_DETAILS.tin}
          </div>
          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
            MoMo Pay: {COMPANY_INVOICE_DETAILS.momoMerchantCode}
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              fr
                ? "Rechercher par n° facture, client, téléphone, société ou réf. TRW..."
                : "Search by invoice #, customer name, phone, company, or TRW ref..."
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-8 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:bg-white focus:border-[#0F284E] focus:outline-none"
        >
          <option value="all">
            {fr ? "Toutes les factures" : "All Invoices"} ({invoices.length})
          </option>
          <option value="pending">
            {fr ? "En attente / Impayées" : "Outstanding / Pending"} (
            {stats.pendingCount})
          </option>
          <option value="Issued">Issued</option>
          <option value="Paid">
            Paid ({stats.paidCount})
          </option>
          <option value="Partially Paid">Partially Paid</option>
          <option value="Draft">Draft</option>
          <option value="Overdue">Overdue</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {/* INVOICES TABLE */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        {filteredInvoices.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Receipt className="h-6 w-6" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#0F284E]">
              {fr ? "Aucune facture trouvée" : "No Invoices Found"}
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {fr
                ? "Aucune facture ne correspond à votre recherche. Créez-en une nouvelle ou générez-la depuis une réservation."
                : "No invoice matches your current filters. Create a new invoice or generate one directly from any booking."}
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] text-white px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-[#FACC15]" />
              <span>{fr ? "Nouvelle facture" : "Create Invoice"}</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-mono text-[10px]">
                <tr>
                  <th className="py-3 px-3">
                    {fr ? "Facture #" : "Invoice #"}
                  </th>
                  <th className="py-3 px-3">
                    {fr ? "Client / Société" : "Client"}
                  </th>
                  <th className="py-3 px-3">
                    {fr ? "Service" : "Service"}
                  </th>
                  <th className="py-3 px-3">
                    {fr ? "Dates" : "Dates"}
                  </th>
                  <th className="py-3 px-3 text-right">
                    {fr ? "Montant" : "Amount"}
                  </th>
                  <th className="py-3 px-3 text-center">
                    {fr ? "Statut" : "Status"}
                  </th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices.map((inv) => {
                  const isPaid = inv.status === "Paid";
                  const style = getStatusStyle(inv.status);
                  const cleanPhone = inv.clientPhone.replace(/[^0-9]/g, "");
                  const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                    `Hello ${inv.clientName}, regarding your Travel Rwanda Invoice [${inv.invoiceNumber}] for ${inv.totalRwf.toLocaleString()} RWF...`
                  )}`;

                  return (
                    <tr
                      key={inv.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedInvoice(inv)}
                          className="font-mono font-bold text-[#0F284E] hover:underline block cursor-pointer"
                        >
                          {inv.invoiceNumber}
                        </button>
                        {inv.referenceCode && (
                          <span className="text-[10px] font-mono text-slate-400 block">
                            {inv.referenceCode}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3 max-w-[165px]">
                        <strong className="text-slate-900 block truncate">
                          {inv.clientName}
                        </strong>
                        {inv.clientCompany && (
                          <span className="text-[11px] text-emerald-700 font-medium block truncate">
                            {inv.clientCompany}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-500 font-mono block truncate">
                          {inv.clientPhone}
                        </span>
                      </td>

                      <td className="py-3 px-3 max-w-[195px]">
                        <AdminServiceBadge
                          serviceType={inv.serviceType || "car-rental"}
                          label={getServiceLabelBySlug(
                            inv.serviceType || "car-rental",
                            dict
                          )}
                          size="xs"
                          className="max-w-full truncate"
                        />
                        {inv.vehicleName && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 max-w-full mt-1">
                            <Car className="h-3 w-3 text-[#0F284E] shrink-0" />
                            <span className="truncate">{inv.vehicleName}</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                        <div>{inv.issueDate}</div>
                        <div className="text-[10px] text-slate-400">
                          {fr ? "Éch. :" : "Due:"} {inv.dueDate}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-xs text-[#0F284E] whitespace-nowrap">
                        {inv.totalRwf.toLocaleString()}{" "}
                        <span className="text-[10px] font-semibold text-slate-400">
                          RWF
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold border ${style.pill}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
                          />
                          {inv.status}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {!isPaid && inv.status !== "Cancelled" && (
                            <button
                              type="button"
                              disabled={busyInvoiceId === inv.id}
                              onClick={() => handleQuickMarkPaid(inv)}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 transition-colors cursor-pointer disabled:opacity-50"
                              title={fr ? "Marquer payée" : "Mark as Paid"}
                              aria-label={fr ? "Marquer payée" : "Mark as Paid"}
                            >
                              {busyInvoiceId === inv.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedInvoice(inv)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0F284E] text-white hover:bg-[#1A3E72] px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer"
                            title={fr ? "Voir / Imprimer PDF" : "View / Print PDF"}
                          >
                            <Printer className="h-3 w-3 text-[#FACC15]" />
                            <span>{fr ? "Voir" : "View"}</span>
                          </button>

                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
                            title="WhatsApp"
                            aria-label="WhatsApp"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                          </a>

                          <button
                            type="button"
                            onClick={() => setInvoiceToDelete(inv)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                            title={fr ? "Supprimer" : "Delete Invoice"}
                            aria-label={fr ? "Supprimer" : "Delete Invoice"}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* VIEW / PRINT / EDIT INVOICE MODAL */}
      {selectedInvoice && (
        <InvoiceModal
          key={selectedInvoice.id}
          invoice={selectedInvoice}
          isOpen={Boolean(selectedInvoice)}
          onClose={() => setSelectedInvoice(null)}
          onUpdateInvoice={(updated) => {
            setInvoices((prev) =>
              prev.map((i) => (i.id === updated.id ? updated : i))
            );
            setSelectedInvoice(updated);
            router.refresh();
          }}
        />
      )}

      {/* CREATE NEW INVOICE MODAL */}
      <AdminModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        eyebrow={fr ? "Générateur de factures" : "Billing Generator"}
        title={fr ? "Créer une facture officielle" : "Create Official Tax Invoice"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleCreateInvoice} className="p-6 space-y-4 text-xs">
          {/* Autofill from booking */}
          <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 space-y-1.5">
            <label className="font-bold text-[#0F284E] block">
              {fr
                ? "Pré-remplir depuis une réservation (Optionnel)"
                : "Autofill from Existing Booking (Optional)"}
            </label>
            <select
              value={newInvoiceData.enquiryId}
              onChange={(e) => handleSelectBooking(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#0F284E] focus:outline-none"
            >
              <option value="">
                {fr
                  ? "-- Facture libre (ou choisir une réservation) --"
                  : "-- Custom Invoice (or pick a booking to autofill) --"}
              </option>
              {enquiries.map((enq) => (
                <option key={enq.id} value={enq.id}>
                  {enq.referenceCode} - {enq.customerName} ({enq.serviceType}{" "}
                  &bull; {enq.pickupDate})
                </option>
              ))}
            </select>
          </div>

          {/* Client */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                {fr ? "Nom complet *" : "Client Full Name *"}
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Dr. Sarah Lindqvist"
                value={newInvoiceData.clientName}
                onChange={(e) =>
                  setNewInvoiceData({
                    ...newInvoiceData,
                    clientName: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                {fr ? "Téléphone / WhatsApp *" : "Phone / WhatsApp *"}
              </label>
              <input
                type="text"
                required
                placeholder="+250 788 000 000"
                value={newInvoiceData.clientPhone}
                onChange={(e) =>
                  setNewInvoiceData({
                    ...newInvoiceData,
                    clientPhone: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                {fr ? "Société / Organisation" : "Company / Organization"}
              </label>
              <input
                type="text"
                placeholder="e.g. Global Health Initiative"
                value={newInvoiceData.clientCompany}
                onChange={(e) =>
                  setNewInvoiceData({
                    ...newInvoiceData,
                    clientCompany: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>
          </div>

          {/* Service & Vehicle */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                {fr ? "Type de service" : "Service Type"}
              </label>
              <select
                value={newInvoiceData.serviceType}
                onChange={(e) =>
                  setNewInvoiceData({
                    ...newInvoiceData,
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
                <option value="wedding-event">
                  {dict.admin.bookingsDashboard.filters.serviceOptions.weddingEvent}
                </option>
                <option value="group-transport">
                  {dict.admin.bookingsDashboard.filters.serviceOptions.groupTransport}
                </option>
                <option value="corporate-transport">
                  {dict.admin.bookingsDashboard.filters.serviceOptions.corporateTransport}
                </option>
                <option value="chauffeur-service">
                  {dict.admin.bookingsDashboard.filters.serviceOptions.chauffeurService}
                </option>
                <option value="apartments">
                  {dict.admin.bookingsDashboard.filters.serviceOptions.apartments}
                </option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                {fr ? "Véhicule attribué" : "Allocated Vehicle"}
              </label>
              <select
                value={newInvoiceData.vehicleName}
                onChange={(e) =>
                  setNewInvoiceData({
                    ...newInvoiceData,
                    vehicleName: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
              >
                <option value="">-- Choose fleet vehicle --</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.name}>
                    {v.name}
                  </option>
                ))}
                <option value="Other Partner Vehicle">
                  Other Partner Vehicle
                </option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                {fr ? "Statut initial" : "Initial Status"}
              </label>
              <select
                value={newInvoiceData.status}
                onChange={(e) =>
                  setNewInvoiceData({
                    ...newInvoiceData,
                    status: e.target.value as InvoiceRecord["status"],
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
              >
                <option value="Issued">Issued (Awaiting Payment)</option>
                <option value="Paid">Paid</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
          </div>

          {/* Route & Due Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                {fr ? "Lieu de départ" : "Pickup Location"}
              </label>
              <input
                type="text"
                value={newInvoiceData.pickupLocation}
                onChange={(e) =>
                  setNewInvoiceData({
                    ...newInvoiceData,
                    pickupLocation: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                {fr ? "Destination" : "Destination / Drop-off"}
              </label>
              <input
                type="text"
                placeholder="e.g. Kigali Marriott Hotel"
                value={newInvoiceData.dropoffLocation}
                onChange={(e) =>
                  setNewInvoiceData({
                    ...newInvoiceData,
                    dropoffLocation: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                {fr ? "Date d’échéance" : "Due Date"}
              </label>
              <input
                type="date"
                value={newInvoiceData.dueDate}
                onChange={(e) =>
                  setNewInvoiceData({
                    ...newInvoiceData,
                    dueDate: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>
          </div>

          {/* Line Item & Rate */}
          <div className="rounded-xl border border-slate-200 p-3.5 bg-slate-50/70 space-y-2.5">
            <span className="font-bold text-[#0F284E] block uppercase tracking-wider text-[10px]">
              {fr
                ? "Ligne de facturation & tarif (RWF)"
                : "Billing Line Item & Pricing (RWF)"}
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-7">
                <label className="font-semibold text-slate-600 block mb-0.5">
                  Description
                </label>
                <input
                  type="text"
                  required
                  value={newInvoiceData.description}
                  onChange={(e) =>
                    setNewInvoiceData({
                      ...newInvoiceData,
                      description: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-600 block mb-0.5">
                  {fr ? "Qté / J" : "Qty / Days"}
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={newInvoiceData.quantity}
                  onChange={(e) =>
                    setNewInvoiceData({
                      ...newInvoiceData,
                      quantity: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white p-2 text-center font-mono"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="font-semibold text-slate-600 block mb-0.5">
                  {fr ? "Tarif (RWF)" : "Rate (RWF)"}
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={newInvoiceData.unitPriceRwf}
                  onChange={(e) =>
                    setNewInvoiceData({
                      ...newInvoiceData,
                      unitPriceRwf: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white p-2 text-right font-mono font-bold"
                />
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-slate-200 text-xs font-bold">
              <span className="text-slate-500">
                {fr ? "Total estimé :" : "Estimated Total:"}
              </span>
              <span className="font-mono text-base text-[#0F284E]">
                {(
                  (newInvoiceData.quantity || 1) *
                  (newInvoiceData.unitPriceRwf || 0)
                ).toLocaleString()}{" "}
                RWF
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              {fr ? "Annuler" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] text-white px-5 py-2.5 font-bold disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>
                {isSubmitting
                  ? fr
                    ? "Génération..."
                    : "Generating..."
                  : fr
                    ? "Générer la facture"
                    : "Generate Official Invoice"}
              </span>
            </button>
          </div>
        </form>
      </AdminModal>

      {/* DELETE INVOICE CONFIRM */}
      <ConfirmDialog
        isOpen={Boolean(invoiceToDelete)}
        title={fr ? "Supprimer cette facture ?" : "Delete this invoice?"}
        description={
          invoiceToDelete
            ? fr
              ? `La facture ${invoiceToDelete.invoiceNumber} (${invoiceToDelete.clientName}) sera définitivement supprimée.`
              : `Invoice ${invoiceToDelete.invoiceNumber} (${invoiceToDelete.clientName}) will be permanently removed.`
            : ""
        }
        confirmLabel={fr ? "Supprimer" : "Delete Invoice"}
        cancelLabel={fr ? "Annuler" : "Cancel"}
        isLoading={isDeleting}
        onConfirm={confirmDeleteInvoice}
        onCancel={() => setInvoiceToDelete(null)}
      />
    </div>
  );
}
