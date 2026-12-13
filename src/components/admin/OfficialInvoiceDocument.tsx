"use client";

import React from "react";
import Image from "next/image";
import { InvoiceRecord, COMPANY_INVOICE_DETAILS } from "@/lib/seed-data";
import { formatOfficialServiceLabel } from "./AdminServiceBadge";
import { Car, Building2, CreditCard, MapPin, Phone, Mail, Plane } from "lucide-react";

interface Props {
  invoice: InvoiceRecord;
  className?: string;
  showWatermark?: boolean;
}

export function OfficialInvoiceDocument({
  invoice,
  className = "",
  showWatermark = true,
}: Props) {
  const isPaid = invoice.status === "Paid";
  const isIssued = invoice.status === "Issued";
  const isOverdue = invoice.status === "Overdue";

  // Approximate USD conversion rate (1 USD ≈ 1,380 RWF)
  const usdTotal = Math.round(invoice.totalRwf / 1380);

  return (
    <div
      id={`invoice-doc-${invoice.id}`}
      className={`relative mx-auto w-full max-w-[850px] bg-white p-6 sm:p-11 text-slate-900 shadow-sm print:shadow-none print:p-6 print:max-w-none print:w-full font-sans border border-slate-200 print:border-none rounded-xl print:rounded-none overflow-hidden ${className}`}
      style={{
        color: "#0F172A",
        backgroundColor: "#FFFFFF",
      }}
    >
      {/* Decorative Top Accent Bar */}
      <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-[#0F284E] via-[#10B981] to-[#FACC15]" />

      {/* PAID Watermark */}
      {showWatermark && isPaid && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.06] select-none overflow-hidden">
          <span className="text-[110px] font-black uppercase tracking-[0.3em] text-emerald-800 rotate-[-24deg] border-[10px] border-emerald-800 px-12 py-4 rounded-3xl">
            PAID
          </span>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row items-start justify-between gap-6 pb-6 border-b-2 border-[#0F284E]/15">
        {/* Company Identity */}
        <div className="flex items-start gap-4">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 ring-1 ring-[#0F284E]/15 shadow-xs overflow-hidden">
            <Image
              src="/logo.png"
              alt="Travel Rwanda"
              width={56}
              height={56}
              unoptimized
              className="object-contain max-h-full max-w-full"
            />
          </div>

          <div className="space-y-0.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-600 block">
              Republic of Rwanda &bull; Official Transport Voucher
            </span>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#0F284E] uppercase font-display leading-tight">
              {COMPANY_INVOICE_DETAILS.name}
            </h1>
            <p className="text-xs font-semibold text-emerald-800">
              {COMPANY_INVOICE_DETAILS.descriptor}
            </p>
            <div className="pt-1 text-[11px] text-slate-600 space-y-0.5 font-mono">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3 w-3 text-[#0F284E] shrink-0" />
                <span>{COMPANY_INVOICE_DETAILS.address}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3 w-3 text-[#0F284E]" />
                  {COMPANY_INVOICE_DETAILS.phonePrimary}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3 w-3 text-[#0F284E]" />
                  {COMPANY_INVOICE_DETAILS.email}
                </span>
                <span className="font-bold text-[#0F284E]">
                  TIN: {COMPANY_INVOICE_DETAILS.tin}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Invoice Header Badge & Meta */}
        <div className="sm:text-right shrink-0 space-y-1.5 w-full sm:w-auto">
          <div className="inline-block bg-[#0F284E] text-white px-3.5 py-1 rounded-md text-xs font-bold uppercase tracking-[0.18em]">
            Tax Invoice / Facture
          </div>

          <div className="font-mono text-base sm:text-lg font-black text-[#0F284E] tracking-tight block">
            {invoice.invoiceNumber}
          </div>

          {invoice.referenceCode && (
            <div className="text-[11px] font-mono text-slate-500">
              Booking Ref:{" "}
              <strong className="text-[#0F284E]">
                {invoice.referenceCode}
              </strong>
            </div>
          )}

          {/* Status Badge */}
          <div className="pt-1 flex sm:justify-end">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider border ${
                isPaid
                  ? "bg-emerald-50 text-emerald-900 border-emerald-300"
                  : isIssued
                    ? "bg-sky-50 text-sky-900 border-sky-300"
                    : isOverdue
                      ? "bg-rose-50 text-rose-900 border-rose-300"
                      : "bg-slate-100 text-slate-700 border-slate-300"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isPaid
                    ? "bg-emerald-600"
                    : isIssued
                      ? "bg-sky-600"
                      : isOverdue
                        ? "bg-rose-600"
                        : "bg-slate-400"
                }`}
              />
              {invoice.status}
            </span>
          </div>
        </div>
      </div>

      {/* METADATA STRIP */}
      <div className="my-5 grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-400 block">
            Date Issued
          </span>
          <span className="font-mono font-bold text-[#0F284E]">
            {invoice.issueDate}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-400 block">
            Due Date
          </span>
          <span className="font-mono font-bold text-slate-800">
            {invoice.dueDate}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-400 block">
            Payment Mode
          </span>
          <span className="font-medium text-slate-800 truncate block">
            {invoice.paymentMethod || "MoMo / Wire Transfer"}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-400 block">
            Currency
          </span>
          <span className="font-mono font-bold text-[#0F284E]">
            {invoice.currency} (Rwandan Franc)
          </span>
        </div>
      </div>

      {/* CLIENT & JOURNEY LOGISTICS DUAL GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6 text-xs">
        <div className="rounded-xl border border-slate-200 p-4 bg-white space-y-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Billed To (Client / Organization)
            </span>
            <Building2 className="h-3.5 w-3.5 text-[#0F284E]" />
          </div>

          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-[#0F284E]">
              {invoice.clientName}
            </h3>

            {invoice.clientCompany && (
              <div className="font-semibold text-xs text-emerald-800">
                {invoice.clientCompany}
              </div>
            )}

            <div className="text-[11px] text-slate-600 space-y-0.5">
              <div>
                Phone:{" "}
                <strong className="text-slate-900 font-mono">
                  {invoice.clientPhone}
                </strong>
              </div>
              {invoice.clientEmail && <div>Email: {invoice.clientEmail}</div>}
              {invoice.clientAddress && (
                <div>Address: {invoice.clientAddress}</div>
              )}
              {invoice.clientTin && (
                <div>
                  Client TIN:{" "}
                  <strong className="font-mono text-[#0F284E]">
                    {invoice.clientTin}
                  </strong>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/70 space-y-2">
          <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F284E]">
              {invoice.serviceType === "apartments"
                ? "Apartment Stay & Service Voucher"
                : "Journey Logistics & Fleet Voucher"}
            </span>
            {invoice.serviceType === "apartments" ? (
              <Building2 className="h-3.5 w-3.5 text-amber-600" />
            ) : (
              <Car className="h-3.5 w-3.5 text-[#0F284E]" />
            )}
          </div>

          <div className="space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Service Category:</span>
              <span className="font-bold text-[#0F284E] text-right">
                {formatOfficialServiceLabel(invoice.serviceType)}
              </span>
            </div>

            <div className="flex items-start justify-between gap-2">
              <span className="text-slate-500 shrink-0">
                {invoice.serviceType === "apartments"
                  ? "Area / Location:"
                  : "Pickup:"}
              </span>
              <span className="font-medium text-right text-slate-900">
                {invoice.pickupLocation || "Kigali International Airport (KGL)"}
              </span>
            </div>

            {invoice.dropoffLocation && (
              <div className="flex items-start justify-between gap-2">
                <span className="text-slate-500 shrink-0">
                  {invoice.serviceType === "apartments"
                    ? "Preferences:"
                    : "Destination:"}
                </span>
                <span className="font-medium text-right text-slate-900">
                  {invoice.dropoffLocation}
                </span>
              </div>
            )}

            {invoice.pickupDate && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">
                  {invoice.serviceType === "apartments"
                    ? "Check-in:"
                    : "Schedule:"}
                </span>
                <span className="font-mono font-semibold text-[#0F284E]">
                  {invoice.pickupDate}{" "}
                  {invoice.pickupTime ? `at ${invoice.pickupTime}` : ""}
                </span>
              </div>
            )}

            {invoice.returnDate && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Return Date:</span>
                <span className="font-mono text-slate-900">
                  {invoice.returnDate}
                </span>
              </div>
            )}

            {invoice.vehicleName && (
              <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/70">
                <span className="text-slate-500">Allocated Vehicle:</span>
                <span className="font-bold text-emerald-800">
                  {invoice.vehicleName}
                </span>
              </div>
            )}

            {invoice.driverName && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Assigned Driver:</span>
                <span className="font-medium text-slate-900">
                  {invoice.driverName}{" "}
                  {invoice.driverPhone ? `(${invoice.driverPhone})` : ""}
                </span>
              </div>
            )}

            {invoice.flightNumber && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Flight Tracking:</span>
                <span className="inline-flex items-center gap-1 font-mono font-bold text-sky-800">
                  <Plane className="h-3 w-3" />
                  {invoice.flightNumber}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ITEMIZED TABLE */}
      <div className="mb-6 rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#0F284E] text-white font-mono uppercase text-[11px]">
            <tr>
              <th className="py-2.5 px-4 w-12 text-center">#</th>
              <th className="py-2.5 px-4">
                Description & Service Specification
              </th>
              <th className="py-2.5 px-4 text-center w-24">Qty / Days</th>
              <th className="py-2.5 px-4 text-right w-32">Rate (RWF)</th>
              <th className="py-2.5 px-4 text-right w-36">Total (RWF)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {invoice.items.map((item, idx) => (
              <tr key={item.id || idx} className="hover:bg-slate-50/50">
                <td className="py-3 px-4 font-mono text-center text-slate-400">
                  {idx + 1}
                </td>
                <td className="py-3 px-4">
                  <span className="font-bold text-[#0F284E] block">
                    {item.description}
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    Includes licensed commercial driver, comprehensive passenger
                    coverage & vehicle preparation.
                  </span>
                </td>
                <td className="py-3 px-4 text-center font-mono font-semibold">
                  {item.quantity}
                </td>
                <td className="py-3 px-4 text-right font-mono text-slate-700">
                  {item.unitPriceRwf.toLocaleString()}
                </td>
                <td className="py-3 px-4 text-right font-mono font-bold text-[#0F284E]">
                  {item.totalRwf.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* TOTALS & PAYMENT REMITTANCE */}
      <div className="flex flex-col sm:flex-row justify-between gap-6 mb-6 print-break-inside-avoid">
        <div className="flex-1 space-y-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F284E] flex items-center gap-1.5">
              <CreditCard className="h-3.5 w-3.5 text-amber-500" />
              Official Remittance & Payment Methods
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
              <div className="space-y-0.5">
                <strong className="text-[#0F284E] block">
                  {invoice.bankName || COMPANY_INVOICE_DETAILS.bankName}
                </strong>
                <div>
                  Account:{" "}
                  <span className="font-mono font-bold">
                    {invoice.bankAccountNumber ||
                      COMPANY_INVOICE_DETAILS.bankAccountNumber}
                  </span>
                </div>
                <div>
                  Name:{" "}
                  <span>
                    {invoice.bankAccountName ||
                      COMPANY_INVOICE_DETAILS.bankAccountName}
                  </span>
                </div>
                <div>
                  Swift Code:{" "}
                  <span className="font-mono">
                    {COMPANY_INVOICE_DETAILS.bankSwift}
                  </span>
                </div>
              </div>

              <div className="space-y-0.5">
                <strong className="text-[#0F284E] block">
                  MTN Mobile Money (MoMo Pay)
                </strong>
                <div>
                  Merchant Code:{" "}
                  <span className="font-mono font-bold text-amber-900 bg-amber-100 px-1.5 py-0.5 rounded">
                    {invoice.momoMerchantCode ||
                      COMPANY_INVOICE_DETAILS.momoMerchantCode}
                  </span>
                </div>
                <div className="text-[10px] text-slate-600 pt-0.5">
                  Dial:{" "}
                  <code className="font-mono">
                    {COMPANY_INVOICE_DETAILS.momoDialCode}
                  </code>
                </div>
              </div>
            </div>

            {invoice.paymentReference && (
              <div className="pt-1.5 border-t border-slate-200 text-[10px] text-slate-600">
                Payment Reference:{" "}
                <strong className="font-mono text-[#0F284E]">
                  {invoice.paymentReference}
                </strong>
              </div>
            )}
          </div>

          {invoice.notes && (
            <div className="text-[11px] text-slate-600 bg-white p-3 rounded-xl border border-slate-200 italic">
              <strong className="not-italic text-slate-800">Note:</strong>{" "}
              {invoice.notes}
            </div>
          )}
        </div>

        {/* Totals Box */}
        <div className="w-full sm:w-72 shrink-0 space-y-2 text-xs">
          <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/70 space-y-2">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span className="font-mono font-semibold text-slate-900">
                {invoice.subtotalRwf.toLocaleString()} RWF
              </span>
            </div>

            {invoice.taxRatePercent > 0 ? (
              <div className="flex justify-between text-slate-600">
                <span>VAT ({invoice.taxRatePercent}%):</span>
                <span className="font-mono font-semibold text-slate-900">
                  {invoice.taxAmountRwf.toLocaleString()} RWF
                </span>
              </div>
            ) : (
              <div className="flex justify-between text-slate-500 text-[11px]">
                <span>Rwanda VAT (18%):</span>
                <span className="font-semibold text-emerald-700">
                  Inclusive / Exempt
                </span>
              </div>
            )}

            {invoice.discountRwf > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount Applied:</span>
                <span className="font-mono font-semibold">
                  -{invoice.discountRwf.toLocaleString()} RWF
                </span>
              </div>
            )}

            <div className="border-t-2 border-[#0F284E] pt-2.5 flex justify-between items-baseline">
              <span className="font-bold text-sm uppercase text-[#0F284E]">
                Total Due:
              </span>
              <div className="text-right">
                <span className="font-mono font-black text-lg text-[#0F284E] block">
                  {invoice.totalRwf.toLocaleString()} RWF
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  Approx. ${usdTotal.toLocaleString()} USD
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER & STAMP */}
      <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-6 print-break-inside-avoid">
        <div className="text-[10px] text-slate-500 max-w-md space-y-1">
          <div className="font-bold uppercase tracking-wider text-[#0F284E]">
            Terms & Commercial Conditions:
          </div>
          <p className="leading-relaxed">
            {invoice.termsAndConditions || COMPANY_INVOICE_DETAILS.defaultTerms}
          </p>
          <p className="text-[9px] text-slate-400">
            Registered ground passenger transport service in the Republic of
            Rwanda. All journeys are monitored for safety and punctuality.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="relative flex flex-col items-center justify-center h-24 w-24 rounded-full border-2 border-dashed border-[#0F284E] text-[#0F284E] p-1 text-center select-none rotate-[-6deg] opacity-90">
            <span className="text-[7px] font-black uppercase tracking-wider block">
              ★ TRAVEL RWANDA ★
            </span>
            <div className="h-0.5 w-12 bg-[#0F284E]/25 my-0.5" />
            <span className="text-[9px] font-black uppercase tracking-widest text-[#0F284E]">
              OFFICIAL
            </span>
            <span className="text-[7px] font-bold text-emerald-700 uppercase">
              VALID VOUCHER
            </span>
            <div className="h-0.5 w-12 bg-[#0F284E]/25 my-0.5" />
            <span className="text-[6.5px] font-mono text-slate-500">
              KIGALI &bull; RWANDA
            </span>
          </div>

          <div className="text-center w-36 space-y-1">
            <div className="h-10 flex items-end justify-center pb-1">
              <span className="font-serif italic text-sm text-[#0F284E] font-bold">
                J. Mugenzi
              </span>
            </div>
            <div className="border-t border-slate-400 pt-1 text-[9px] font-bold uppercase tracking-wider text-slate-600">
              Operations Director
            </div>
            <div className="text-[8px] text-slate-400 font-mono">
              Travel Rwanda Ltd
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
