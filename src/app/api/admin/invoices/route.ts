import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { repository } from "@/lib/repository";
import {
  COMPANY_INVOICE_DETAILS,
  INVOICE_STATUSES,
  type InvoiceLineItem,
  type InvoiceRecord,
  type InvoiceStatus,
} from "@/lib/seed-data";

function isInvoiceStatus(value: unknown): value is InvoiceStatus {
  return (
    typeof value === "string" &&
    (INVOICE_STATUSES as readonly string[]).includes(value)
  );
}

function normalizeLineItems(rawItems: unknown): InvoiceLineItem[] {
  if (!Array.isArray(rawItems)) return [];
  const items: InvoiceLineItem[] = [];
  for (let idx = 0; idx < rawItems.length; idx += 1) {
    const entry = rawItems[idx];
    if (!entry || typeof entry !== "object") continue;
    const rec = entry as Record<string, unknown>;
    const description =
      typeof rec.description === "string" && rec.description.trim()
        ? rec.description.trim()
        : "Ground Transport & Chauffeur Service";
    const quantity = Math.max(1, Number(rec.quantity) || 1);
    const unitPriceRwf = Math.max(0, Number(rec.unitPriceRwf) || 0);
    items.push({
      id:
        typeof rec.id === "string" && rec.id.trim()
          ? rec.id.trim()
          : `item-${Date.now()}-${idx + 1}`,
      description,
      quantity,
      unitPriceRwf,
      totalRwf: quantity * unitPriceRwf,
    });
  }
  return items;
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || undefined;
  const search = searchParams.get("search") || undefined;

  const invoices = await repository.getInvoices({ status, search });
  return NextResponse.json({ invoices });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;

    // If request asks to auto-generate for an enquiry
    if (typeof body.enquiryId === "string" && body.action === "generate") {
      const generated = await repository.generateInvoiceForEnquiry(
        body.enquiryId,
        session.email
      );
      if (!generated) {
        return NextResponse.json(
          { error: "Enquiry not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, invoice: generated });
    }

    const clientName =
      typeof body.clientName === "string" ? body.clientName.trim() : "";
    const clientPhone =
      typeof body.clientPhone === "string" ? body.clientPhone.trim() : "";

    if (!clientName || !clientPhone) {
      return NextResponse.json(
        { error: "Client Name and Phone are required." },
        { status: 400 }
      );
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const dateStamp = todayStr.replace(/-/g, "");
    const randomSuffix = Math.random()
      .toString(36)
      .substring(2, 6)
      .toUpperCase();
    const invoiceNumber =
      typeof body.invoiceNumber === "string" && body.invoiceNumber.trim()
        ? body.invoiceNumber.trim()
        : `INV-${dateStamp}-${randomSuffix}`;
    const nowIso = new Date().toISOString();

    const parsedItems = normalizeLineItems(body.items);
    const defaultQty = Math.max(1, Number(body.quantity) || 1);
    const defaultPrice = Math.max(
      0,
      Number(body.unitPriceRwf) || Number(body.totalRwf) || 50000
    );

    const items: InvoiceLineItem[] =
      parsedItems.length > 0
        ? parsedItems
        : [
            {
              id: `item-${Date.now()}-1`,
              description:
                typeof body.serviceDescription === "string" &&
                body.serviceDescription.trim()
                  ? body.serviceDescription.trim()
                  : "Ground Transport & Chauffeur Service",
              quantity: defaultQty,
              unitPriceRwf: defaultPrice,
              totalRwf: defaultQty * defaultPrice,
            },
          ];

    const subtotal = items.reduce((sum, it) => sum + it.totalRwf, 0);
    const taxRate = Math.max(0, Number(body.taxRatePercent) || 0);
    const taxAmount = Math.round((subtotal * taxRate) / 100);
    const discount = Math.max(0, Number(body.discountRwf) || 0);
    const total = Math.max(0, subtotal + taxAmount - discount);

    const status: InvoiceStatus = isInvoiceStatus(body.status)
      ? body.status
      : "Issued";
    const currency: "RWF" | "USD" = body.currency === "USD" ? "USD" : "RWF";

    const linkedEnquiryId =
      typeof body.enquiryId === "string" && body.enquiryId.trim()
        ? body.enquiryId.trim()
        : null;
    let resolvedRefCode =
      typeof body.referenceCode === "string" && body.referenceCode.trim()
        ? body.referenceCode.trim()
        : null;
    if (!resolvedRefCode && linkedEnquiryId) {
      const linkedEnq = await repository.getEnquiryById(linkedEnquiryId);
      if (linkedEnq) {
        resolvedRefCode = linkedEnq.referenceCode;
      }
    }

    const newInvoice: InvoiceRecord = {
      id:
        typeof body.id === "string" && body.id.trim()
          ? body.id.trim()
          : `inv-${Date.now()}-${randomSuffix.toLowerCase()}`,
      invoiceNumber,
      enquiryId: linkedEnquiryId,
      referenceCode: resolvedRefCode,
      issueDate:
        typeof body.issueDate === "string" && body.issueDate.trim()
          ? body.issueDate.trim()
          : todayStr,
      dueDate:
        typeof body.dueDate === "string" && body.dueDate.trim()
          ? body.dueDate.trim()
          : todayStr,
      status,
      clientName,
      clientCompany:
        typeof body.clientCompany === "string" && body.clientCompany.trim()
          ? body.clientCompany.trim()
          : null,
      clientPhone,
      clientEmail:
        typeof body.clientEmail === "string" && body.clientEmail.trim()
          ? body.clientEmail.trim()
          : null,
      clientAddress:
        typeof body.clientAddress === "string" && body.clientAddress.trim()
          ? body.clientAddress.trim()
          : null,
      clientTin:
        typeof body.clientTin === "string" && body.clientTin.trim()
          ? body.clientTin.trim()
          : null,
      serviceType:
        typeof body.serviceType === "string" && body.serviceType.trim()
          ? body.serviceType.trim()
          : "car-rental",
      pickupLocation:
        typeof body.pickupLocation === "string" && body.pickupLocation.trim()
          ? body.pickupLocation.trim()
          : null,
      dropoffLocation:
        typeof body.dropoffLocation === "string" && body.dropoffLocation.trim()
          ? body.dropoffLocation.trim()
          : null,
      pickupDate:
        typeof body.pickupDate === "string" && body.pickupDate.trim()
          ? body.pickupDate.trim()
          : null,
      pickupTime:
        typeof body.pickupTime === "string" && body.pickupTime.trim()
          ? body.pickupTime.trim()
          : null,
      returnDate:
        typeof body.returnDate === "string" && body.returnDate.trim()
          ? body.returnDate.trim()
          : null,
      returnTime:
        typeof body.returnTime === "string" && body.returnTime.trim()
          ? body.returnTime.trim()
          : null,
      vehicleName:
        typeof body.vehicleName === "string" && body.vehicleName.trim()
          ? body.vehicleName.trim()
          : null,
      driverName:
        typeof body.driverName === "string" && body.driverName.trim()
          ? body.driverName.trim()
          : null,
      driverPhone:
        typeof body.driverPhone === "string" && body.driverPhone.trim()
          ? body.driverPhone.trim()
          : null,
      passengerCount: Math.max(1, Number(body.passengerCount) || 1),
      flightNumber:
        typeof body.flightNumber === "string" && body.flightNumber.trim()
          ? body.flightNumber.trim()
          : null,
      items,
      subtotalRwf: subtotal,
      taxRatePercent: taxRate,
      taxAmountRwf: taxAmount,
      discountRwf: discount,
      totalRwf: total,
      currency,
      bankName:
        typeof body.bankName === "string" && body.bankName.trim()
          ? body.bankName.trim()
          : COMPANY_INVOICE_DETAILS.bankName,
      bankAccountNumber:
        typeof body.bankAccountNumber === "string" &&
        body.bankAccountNumber.trim()
          ? body.bankAccountNumber.trim()
          : COMPANY_INVOICE_DETAILS.bankAccountNumber,
      bankAccountName:
        typeof body.bankAccountName === "string" && body.bankAccountName.trim()
          ? body.bankAccountName.trim()
          : COMPANY_INVOICE_DETAILS.bankAccountName,
      momoMerchantCode:
        typeof body.momoMerchantCode === "string" &&
        body.momoMerchantCode.trim()
          ? body.momoMerchantCode.trim()
          : COMPANY_INVOICE_DETAILS.momoMerchantCode,
      paymentMethod:
        typeof body.paymentMethod === "string" && body.paymentMethod.trim()
          ? body.paymentMethod.trim()
          : "MTN Mobile Money / Bank Transfer",
      paymentReference:
        typeof body.paymentReference === "string" &&
        body.paymentReference.trim()
          ? body.paymentReference.trim()
          : invoiceNumber,
      notes:
        typeof body.notes === "string" && body.notes.trim()
          ? body.notes.trim()
          : "Official Transport Reservation Voucher & Tax Invoice. Thank you for choosing Travel Rwanda.",
      termsAndConditions:
        typeof body.termsAndConditions === "string" &&
        body.termsAndConditions.trim()
          ? body.termsAndConditions.trim()
          : COMPANY_INVOICE_DETAILS.defaultTerms,
      issuedByEmail: session.email,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const saved = await repository.saveInvoice(newInvoice);
    return NextResponse.json({ success: true, invoice: saved });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to create invoice";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
