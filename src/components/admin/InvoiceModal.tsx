"use client";

import React, { useEffect, useMemo, useState } from "react";
import { InvoiceRecord, InvoiceLineItem } from "@/lib/seed-data";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { OfficialInvoiceDocument } from "./OfficialInvoiceDocument";
import { AdminToast, useAdminToast } from "./AdminUi";
import {
  Printer,
  CheckCircle2,
  X,
  Edit3,
  Plus,
  Trash2,
  MessageSquare,
  Loader2,
  Eye,
} from "lucide-react";

interface Props {
  invoice: InvoiceRecord;
  isOpen: boolean;
  onClose: () => void;
  onUpdateInvoice?: (updated: InvoiceRecord) => void;
}

export function InvoiceModal({
  invoice: initialInvoice,
  isOpen,
  onClose,
  onUpdateInvoice,
}: Props) {
  const { locale } = useI18n();
  const fr = locale === "fr";
  const { toast, showToast, dismissToast } = useAdminToast();

  const [invoice, setInvoice] = useState<InvoiceRecord>(initialInvoice);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  const [editData, setEditData] = useState({
    status: invoice.status,
    issueDate: invoice.issueDate || "",
    dueDate: invoice.dueDate || "",
    clientName: invoice.clientName,
    clientCompany: invoice.clientCompany || "",
    clientPhone: invoice.clientPhone,
    clientEmail: invoice.clientEmail || "",
    clientAddress: invoice.clientAddress || "",
    clientTin: invoice.clientTin || "",
    pickupLocation: invoice.pickupLocation || "",
    dropoffLocation: invoice.dropoffLocation || "",
    pickupDate: invoice.pickupDate || "",
    pickupTime: invoice.pickupTime || "",
    vehicleName: invoice.vehicleName || "",
    driverName: invoice.driverName || "",
    driverPhone: invoice.driverPhone || "",
    taxRatePercent: invoice.taxRatePercent || 0,
    discountRwf: invoice.discountRwf || 0,
    notes: invoice.notes || "",
    termsAndConditions: invoice.termsAndConditions || "",
    items: [...invoice.items],
  });

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const cleanupPrint = () => {
      document.body.classList.remove("invoice-print-active");
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("afterprint", cleanupPrint);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("afterprint", cleanupPrint);
      document.body.classList.remove("invoice-print-active");
    };
  }, [isOpen, onClose]);

  const liveTotals = useMemo(() => {
    const subtotal = editData.items.reduce(
      (sum, it) =>
        sum + (Math.max(1, Number(it.quantity) || 1) * Math.max(0, Number(it.unitPriceRwf) || 0)),
      0
    );
    const taxRate = Math.max(0, Number(editData.taxRatePercent) || 0);
    const taxAmount = Math.round((subtotal * taxRate) / 100);
    const discount = Math.max(0, Number(editData.discountRwf) || 0);
    const total = Math.max(0, subtotal + taxAmount - discount);
    return { subtotal, taxAmount, discount, total };
  }, [editData.items, editData.taxRatePercent, editData.discountRwf]);

  if (!isOpen) return null;

  const handlePrint = () => {
    if (isEditMode) {
      setIsEditMode(false);
    }
    document.body.classList.add("invoice-print-active");
    setTimeout(() => {
      window.print();
    }, 60);
  };

  const handleShareWhatsApp = () => {
    const cleanPhone = invoice.clientPhone.replace(/[^0-9]/g, "");
    const text = encodeURIComponent(
      `Hello ${invoice.clientName},\n\n` +
        `Here is your official Travel Rwanda Tax Invoice [${invoice.invoiceNumber}] for ${
          invoice.serviceType?.replace(/-/g, " ") || "Transport Services"
        }.\n\n` +
        `Total Amount: ${invoice.totalRwf.toLocaleString()} RWF\n` +
        `Status: ${invoice.status.toUpperCase()}\n` +
        `Pickup: ${invoice.pickupLocation || "Kigali"} on ${
          invoice.pickupDate || invoice.issueDate
        } at ${invoice.pickupTime || "scheduled time"}\n\n` +
        `Payment Remittance:\n` +
        `- MTN MoMo Pay: *182*8*1*841295# (Travel Rwanda Ltd)\n` +
        `- Bank of Kigali: 00040-0698421-33\n\n` +
        `Thank you for choosing Travel Rwanda Transport Services!`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${text}`, "_blank");
  };

  const handleToggleStatus = async (newStatus: InvoiceRecord["status"]) => {
    setIsTogglingStatus(true);
    try {
      const res = await fetch(`/api/admin/invoices/${invoice.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        invoice?: InvoiceRecord;
        error?: string;
      };
      if (!res.ok || !data.invoice) {
        throw new Error(data.error || "Failed to update invoice status");
      }
      setInvoice(data.invoice);
      setEditData((prev) => ({ ...prev, status: newStatus }));
      onUpdateInvoice?.(data.invoice);
      showToast(
        newStatus === "Paid"
          ? fr
            ? "Facture marquée comme payée."
            : "Invoice marked as Paid."
          : fr
            ? `Statut mis à jour : ${newStatus}`
            : `Invoice marked as ${newStatus}.`
      );
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to update status",
        "error"
      );
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const handleSaveEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const res = await fetch(`/api/admin/invoices/${invoice.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editData),
      });

      const data = (await res.json().catch(() => ({}))) as {
        invoice?: InvoiceRecord;
        error?: string;
      };
      if (!res.ok || !data.invoice) {
        throw new Error(data.error || "Failed to update invoice");
      }

      setInvoice(data.invoice);
      setIsEditMode(false);
      onUpdateInvoice?.(data.invoice);
      showToast(fr ? "Facture enregistrée." : "Invoice changes saved.");
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to save invoice",
        "error"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddItem = () => {
    const newItem: InvoiceLineItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      description: "Additional Transport / Waiting Fee",
      quantity: 1,
      unitPriceRwf: 20000,
      totalRwf: 20000,
    };
    setEditData((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));
  };

  const handleUpdateItem = <K extends keyof InvoiceLineItem>(
    index: number,
    field: K,
    val: InvoiceLineItem[K]
  ) => {
    const updated = [...editData.items];
    updated[index] = { ...updated[index], [field]: val };
    if (field === "quantity" || field === "unitPriceRwf") {
      const q = field === "quantity" ? Number(val) : updated[index].quantity;
      const p =
        field === "unitPriceRwf" ? Number(val) : updated[index].unitPriceRwf;
      updated[index].totalRwf = Math.max(0, (q || 0) * (p || 0));
    }
    setEditData((prev) => ({ ...prev, items: updated }));
  };

  const handleRemoveItem = (index: number) => {
    if (editData.items.length <= 1) {
      showToast(
        fr
          ? "La facture doit contenir au moins une ligne."
          : "An invoice must contain at least one line item.",
        "error"
      );
      return;
    }
    setEditData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto print:static print:bg-white print:p-0 print:block"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <AdminToast toast={toast} onDismiss={dismissToast} />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Invoice ${invoice.invoiceNumber}`}
        className="relative w-full max-w-5xl rounded-2xl bg-slate-100 shadow-2xl overflow-hidden my-auto border border-slate-200 flex flex-col max-h-[92vh] print:max-h-none print:shadow-none print:border-none print:rounded-none print:bg-white"
      >
        {/* MODAL CONTROL HEADER (Hidden when printing) */}
        <div className="no-print shrink-0 bg-[#091A34] text-white px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono text-xs font-bold text-[#FACC15] bg-white/10 px-2.5 py-1 rounded-lg border border-white/15 shrink-0">
              {invoice.invoiceNumber}
            </span>
            <span className="text-xs text-slate-300 truncate">
              {fr ? "Client :" : "Client:"}{" "}
              <strong className="text-white">{invoice.clientName}</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {invoice.status !== "Paid" ? (
              <button
                type="button"
                disabled={isTogglingStatus}
                onClick={() => handleToggleStatus("Paid")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {isTogglingStatus ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                <span>{fr ? "Marquer payée" : "Mark Paid"}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isTogglingStatus}
                onClick={() => handleToggleStatus("Issued")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {isTogglingStatus && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>{fr ? "Marquer impayée" : "Mark Unpaid"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsEditMode(!isEditMode)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 text-xs font-semibold transition-colors border border-white/15 cursor-pointer"
            >
              {isEditMode ? (
                <>
                  <Eye className="h-3.5 w-3.5 text-[#FACC15]" />
                  <span>{fr ? "Aperçu" : "Preview"}</span>
                </>
              ) : (
                <>
                  <Edit3 className="h-3.5 w-3.5 text-[#FACC15]" />
                  <span>{fr ? "Modifier" : "Edit"}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700/90 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
              title="Share invoice summary on WhatsApp"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#091A34] px-3.5 py-1.5 text-xs font-extrabold transition-colors shadow-sm cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{fr ? "Imprimer / PDF" : "Print / PDF"}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice modal"
              className="rounded-xl p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* MODAL BODY */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100 print:p-0 print:bg-white print:overflow-visible">
          {isEditMode ? (
            <form
              onSubmit={handleSaveEdits}
              className="no-print max-w-4xl mx-auto bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-display text-lg font-bold text-[#0F284E]">
                  {fr
                    ? "Modifier les détails et montants"
                    : "Edit Invoice Details & Pricing"}
                </h3>
                <span className="font-mono text-xs text-[#0F284E] font-bold">
                  {invoice.invoiceNumber}
                </span>
              </div>

              {/* Status & Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {fr ? "Statut" : "Status"}
                  </label>
                  <select
                    value={editData.status}
                    onChange={(e) =>
                      setEditData({
                        ...editData,
                        status: e.target.value as InvoiceRecord["status"],
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Issued">Issued</option>
                    <option value="Paid">Paid</option>
                    <option value="Partially Paid">Partially Paid</option>
                    <option value="Overdue">Overdue</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {fr ? "Date d’émission" : "Issue Date"}
                  </label>
                  <input
                    type="date"
                    value={editData.issueDate}
                    onChange={(e) =>
                      setEditData({ ...editData, issueDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {fr ? "Date d’échéance" : "Due Date"}
                  </label>
                  <input
                    type="date"
                    value={editData.dueDate}
                    onChange={(e) =>
                      setEditData({ ...editData, dueDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {fr ? "NIF Client" : "Client TIN"}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 100 488 231"
                    value={editData.clientTin}
                    onChange={(e) =>
                      setEditData({ ...editData, clientTin: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>
              </div>

              {/* Client Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {fr ? "Nom complet *" : "Client Full Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={editData.clientName}
                    onChange={(e) =>
                      setEditData({ ...editData, clientName: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {fr ? "Téléphone *" : "Client Phone *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={editData.clientPhone}
                    onChange={(e) =>
                      setEditData({ ...editData, clientPhone: e.target.value })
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
                    value={editData.clientCompany}
                    onChange={(e) =>
                      setEditData({
                        ...editData,
                        clientCompany: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {fr ? "E-mail" : "Client Email"}
                  </label>
                  <input
                    type="email"
                    value={editData.clientEmail}
                    onChange={(e) =>
                      setEditData({ ...editData, clientEmail: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">
                    {fr ? "Adresse" : "Client Address"}
                  </label>
                  <input
                    type="text"
                    value={editData.clientAddress}
                    onChange={(e) =>
                      setEditData({
                        ...editData,
                        clientAddress: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>
              </div>

              {/* Journey & Fleet */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {fr ? "Véhicule attribué" : "Allocated Vehicle"}
                  </label>
                  <input
                    type="text"
                    value={editData.vehicleName}
                    onChange={(e) =>
                      setEditData({ ...editData, vehicleName: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {fr ? "Chauffeur" : "Driver Name"}
                  </label>
                  <input
                    type="text"
                    value={editData.driverName}
                    onChange={(e) =>
                      setEditData({ ...editData, driverName: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {fr ? "Tél. chauffeur" : "Driver Phone"}
                  </label>
                  <input
                    type="text"
                    value={editData.driverPhone}
                    onChange={(e) =>
                      setEditData({ ...editData, driverPhone: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {fr ? "Lieu de départ" : "Pickup Location"}
                  </label>
                  <input
                    type="text"
                    value={editData.pickupLocation}
                    onChange={(e) =>
                      setEditData({
                        ...editData,
                        pickupLocation: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {fr ? "Destination" : "Drop-off Location"}
                  </label>
                  <input
                    type="text"
                    value={editData.dropoffLocation}
                    onChange={(e) =>
                      setEditData({
                        ...editData,
                        dropoffLocation: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-[#0F284E] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      {fr ? "Date" : "Pickup Date"}
                    </label>
                    <input
                      type="date"
                      value={editData.pickupDate}
                      onChange={(e) =>
                        setEditData({ ...editData, pickupDate: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 font-mono focus:bg-white focus:border-[#0F284E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      {fr ? "Heure" : "Time"}
                    </label>
                    <input
                      type="time"
                      value={editData.pickupTime}
                      onChange={(e) =>
                        setEditData({ ...editData, pickupTime: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 font-mono focus:bg-white focus:border-[#0F284E] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Line Items */}
              <div className="space-y-2.5 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0F284E] uppercase tracking-wider text-[11px]">
                    {fr ? "Lignes de facturation" : "Itemized Charges"}
                  </span>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0F284E] text-white px-3 py-1.5 text-[11px] font-semibold hover:bg-[#1A3E72] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#FACC15]" />
                    <span>{fr ? "Ajouter une ligne" : "Add Line Item"}</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {editData.items.map((it, idx) => (
                    <div
                      key={it.id || idx}
                      className="flex flex-col sm:flex-row sm:items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200"
                    >
                      <div className="flex-1">
                        <input
                          type="text"
                          required
                          placeholder="Description..."
                          value={it.description}
                          onChange={(e) =>
                            handleUpdateItem(idx, "description", e.target.value)
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-[#0F284E] focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="1"
                          required
                          aria-label="Quantity"
                          value={it.quantity}
                          onChange={(e) =>
                            handleUpdateItem(
                              idx,
                              "quantity",
                              Math.max(1, Number(e.target.value) || 1)
                            )
                          }
                          className="w-16 rounded-lg border border-slate-200 bg-white p-1.5 text-xs text-center font-mono"
                        />

                        <input
                          type="number"
                          min="0"
                          required
                          aria-label="Unit rate"
                          value={it.unitPriceRwf}
                          onChange={(e) =>
                            handleUpdateItem(
                              idx,
                              "unitPriceRwf",
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-28 rounded-lg border border-slate-200 bg-white p-1.5 text-xs text-right font-mono"
                        />

                        <div className="w-28 text-right font-mono font-bold text-[#0F284E] px-1">
                          {it.totalRwf.toLocaleString()} RWF
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 cursor-pointer"
                          title="Remove Item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* VAT, Discount & Live Totals */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      {fr ? "TVA (%)" : "Tax Rate (VAT %)"}
                    </label>
                    <select
                      value={editData.taxRatePercent}
                      onChange={(e) =>
                        setEditData({
                          ...editData,
                          taxRatePercent: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                    >
                      <option value={0}>0% (Inclusive / Exempt)</option>
                      <option value={18}>18% (Rwanda VAT)</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      {fr ? "Remise (RWF)" : "Discount (RWF)"}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={editData.discountRwf}
                      onChange={(e) =>
                        setEditData({
                          ...editData,
                          discountRwf: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:bg-white focus:border-[#0F284E] focus:outline-none"
                    />
                  </div>

                  <div className="rounded-xl bg-[#0F284E]/5 border border-[#0F284E]/15 p-3 flex flex-col justify-center">
                    <div className="flex justify-between text-[11px] text-slate-600">
                      <span>{fr ? "Sous-total :" : "Subtotal:"}</span>
                      <span className="font-mono font-semibold">
                        {liveTotals.subtotal.toLocaleString()} RWF
                      </span>
                    </div>
                    {liveTotals.taxAmount > 0 && (
                      <div className="flex justify-between text-[11px] text-slate-600">
                        <span>VAT:</span>
                        <span className="font-mono font-semibold">
                          +{liveTotals.taxAmount.toLocaleString()} RWF
                        </span>
                      </div>
                    )}
                    {liveTotals.discount > 0 && (
                      <div className="flex justify-between text-[11px] text-emerald-700">
                        <span>{fr ? "Remise :" : "Discount:"}</span>
                        <span className="font-mono font-semibold">
                          -{liveTotals.discount.toLocaleString()} RWF
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-xs font-black text-[#0F284E] pt-1 mt-1 border-t border-[#0F284E]/15">
                      <span>TOTAL:</span>
                      <span className="font-mono">
                        {liveTotals.total.toLocaleString()} RWF
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  {fr ? "Notes de facture" : "Invoice Notes"}
                </label>
                <textarea
                  rows={2}
                  value={editData.notes}
                  onChange={(e) =>
                    setEditData({ ...editData, notes: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:bg-white focus:border-[#0F284E] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditMode(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  {fr ? "Annuler" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] text-white px-5 py-2 font-bold disabled:opacity-50 cursor-pointer"
                >
                  {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>
                    {isSaving
                      ? fr
                        ? "Enregistrement..."
                        : "Saving..."
                      : fr
                        ? "Enregistrer la facture"
                        : "Save Invoice"}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <div id="invoice-print-portal">
              <OfficialInvoiceDocument invoice={invoice} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
