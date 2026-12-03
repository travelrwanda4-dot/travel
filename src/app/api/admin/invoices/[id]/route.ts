import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { repository } from "@/lib/repository";
import {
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

function normalizeItems(rawItems: unknown[]): InvoiceLineItem[] {
  const result: InvoiceLineItem[] = [];
  for (let i = 0; i < rawItems.length; i += 1) {
    const entry = rawItems[i];
    if (!entry || typeof entry !== "object") continue;
    const rec = entry as Record<string, unknown>;
    const quantity = Math.max(1, Number(rec.quantity) || 1);
    const unitPriceRwf = Math.max(0, Number(rec.unitPriceRwf) || 0);
    result.push({
      id:
        typeof rec.id === "string" && rec.id.trim()
          ? rec.id.trim()
          : `item-${Date.now()}-${i + 1}`,
      description:
        typeof rec.description === "string" ? rec.description.trim() : "",
      quantity,
      unitPriceRwf,
      totalRwf: quantity * unitPriceRwf,
    });
  }
  return result;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const invoice = await repository.getInvoiceById(id);
  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  return NextResponse.json({ invoice });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await repository.getInvoiceById(id);
  if (!existing) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const updates: Partial<InvoiceRecord> = {};

  if (body.status !== undefined) {
    if (!isInvoiceStatus(body.status)) {
      return NextResponse.json(
        { error: "Invalid invoice status" },
        { status: 400 }
      );
    }
    updates.status = body.status;
  }

  if (typeof body.issueDate === "string" && body.issueDate.trim())
    updates.issueDate = body.issueDate.trim();
  if (typeof body.dueDate === "string" && body.dueDate.trim())
    updates.dueDate = body.dueDate.trim();
  if (typeof body.clientName === "string")
    updates.clientName = body.clientName.trim();
  if (body.clientCompany === null || typeof body.clientCompany === "string")
    updates.clientCompany = body.clientCompany;
  if (typeof body.clientPhone === "string")
    updates.clientPhone = body.clientPhone.trim();
  if (body.clientEmail === null || typeof body.clientEmail === "string")
    updates.clientEmail = body.clientEmail;
  if (body.clientAddress === null || typeof body.clientAddress === "string")
    updates.clientAddress = body.clientAddress;
  if (body.clientTin === null || typeof body.clientTin === "string")
    updates.clientTin = body.clientTin;
  if (body.serviceType === null || typeof body.serviceType === "string")
    updates.serviceType = body.serviceType;
  if (body.pickupLocation === null || typeof body.pickupLocation === "string")
    updates.pickupLocation = body.pickupLocation;
  if (body.dropoffLocation === null || typeof body.dropoffLocation === "string")
    updates.dropoffLocation = body.dropoffLocation;
  if (body.pickupDate === null || typeof body.pickupDate === "string")
    updates.pickupDate = body.pickupDate;
  if (body.pickupTime === null || typeof body.pickupTime === "string")
    updates.pickupTime = body.pickupTime;
  if (body.returnDate === null || typeof body.returnDate === "string")
    updates.returnDate = body.returnDate;
  if (body.returnTime === null || typeof body.returnTime === "string")
    updates.returnTime = body.returnTime;
  if (body.vehicleName === null || typeof body.vehicleName === "string")
    updates.vehicleName = body.vehicleName;
  if (body.driverName === null || typeof body.driverName === "string")
    updates.driverName = body.driverName;
  if (body.driverPhone === null || typeof body.driverPhone === "string")
    updates.driverPhone = body.driverPhone;
  if (body.flightNumber === null || typeof body.flightNumber === "string")
    updates.flightNumber = body.flightNumber;
  if (body.notes === null || typeof body.notes === "string")
    updates.notes = body.notes;
  if (
    body.termsAndConditions === null ||
    typeof body.termsAndConditions === "string"
  ) {
    updates.termsAndConditions = body.termsAndConditions;
  }
  if (body.paymentMethod === null || typeof body.paymentMethod === "string")
    updates.paymentMethod = body.paymentMethod;
  if (
    body.paymentReference === null ||
    typeof body.paymentReference === "string"
  ) {
    updates.paymentReference = body.paymentReference;
  }

  const shouldRecalc =
    Array.isArray(body.items) ||
    body.taxRatePercent !== undefined ||
    body.discountRwf !== undefined;

  if (shouldRecalc) {
    const items = Array.isArray(body.items)
      ? normalizeItems(body.items)
      : existing.items;
    const subtotal = items.reduce((sum, it) => sum + it.totalRwf, 0);
    const taxRate =
      body.taxRatePercent !== undefined
        ? Math.max(0, Number(body.taxRatePercent) || 0)
        : existing.taxRatePercent;
    const discount =
      body.discountRwf !== undefined
        ? Math.max(0, Number(body.discountRwf) || 0)
        : existing.discountRwf;
    const taxAmount = Math.round((subtotal * taxRate) / 100);
    const total = Math.max(0, subtotal + taxAmount - discount);

    updates.items = items;
    updates.subtotalRwf = subtotal;
    updates.taxRatePercent = taxRate;
    updates.taxAmountRwf = taxAmount;
    updates.discountRwf = discount;
    updates.totalRwf = total;
  }

  const updated = await repository.updateInvoice(id, updates);
  if (!updated) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, invoice: updated });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const success = await repository.deleteInvoice(id);
  if (!success) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
