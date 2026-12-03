import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { repository } from "@/lib/repository";
import {
  ENQUIRY_STATUSES,
  type EnquiryRecord,
  type EnquiryStatus,
  type ServiceSpecificData,
} from "@/lib/seed-data";
import { getDictionary, resolveApiLocale } from "@/lib/i18n";

function isEnquiryStatus(value: unknown): value is EnquiryStatus {
  return (
    typeof value === "string" &&
    (ENQUIRY_STATUSES as readonly string[]).includes(value)
  );
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const dict = getDictionary(resolveApiLocale(req));
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: dict.admin.apiErrors.unauthorized },
      { status: 401 }
    );
  }

  const { id } = await params;
  const enquiry = await repository.getEnquiryById(id);
  if (!enquiry) {
    return NextResponse.json(
      { error: dict.admin.apiErrors.bookingNotFound },
      { status: 404 }
    );
  }

  const [history, notes, notifications] = await Promise.all([
    repository.getStatusHistoryForEnquiry(id),
    repository.getNotesForEnquiry(id),
    repository.getNotificationLogsForEnquiry(id),
  ]);

  return NextResponse.json({ enquiry, history, notes, notifications });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  let locale = resolveApiLocale(req);
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: getDictionary(locale).admin.apiErrors.unauthorized },
      { status: 401 }
    );
  }

  const { id } = await params;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  locale = resolveApiLocale(req, body?.locale);
  const dict = getDictionary(locale);

  const allowedUpdates: Partial<EnquiryRecord> = {};

  if (body.status !== undefined) {
    if (!isEnquiryStatus(body.status)) {
      return NextResponse.json({ error: "Invalid booking status" }, { status: 400 });
    }
    allowedUpdates.status = body.status;
  }
  if (typeof body.serviceType === "string" && body.serviceType.trim())
    allowedUpdates.serviceType = body.serviceType.trim();
  if (typeof body.pickupLocation === "string")
    allowedUpdates.pickupLocation = body.pickupLocation.trim();
  if (typeof body.dropoffLocation === "string")
    allowedUpdates.dropoffLocation = body.dropoffLocation.trim();
  if (typeof body.pickupDate === "string")
    allowedUpdates.pickupDate = body.pickupDate.trim();
  if (typeof body.pickupTime === "string")
    allowedUpdates.pickupTime = body.pickupTime.trim();
  if (body.returnDate === null || typeof body.returnDate === "string")
    allowedUpdates.returnDate = body.returnDate;
  if (body.returnTime === null || typeof body.returnTime === "string")
    allowedUpdates.returnTime = body.returnTime;
  if (typeof body.passengerCount === "number" && Number.isFinite(body.passengerCount))
    allowedUpdates.passengerCount = Math.max(1, Math.round(body.passengerCount));
  if (typeof body.customerName === "string")
    allowedUpdates.customerName = body.customerName.trim();
  if (typeof body.customerEmail === "string")
    allowedUpdates.customerEmail = body.customerEmail.trim();
  if (typeof body.customerPhone === "string")
    allowedUpdates.customerPhone = body.customerPhone.trim();
  if (
    body.preferredContactMethod === "whatsapp" ||
    body.preferredContactMethod === "phone" ||
    body.preferredContactMethod === "email"
  ) {
    allowedUpdates.preferredContactMethod = body.preferredContactMethod;
  }
  if (typeof body.bookingForSomeoneElse === "boolean")
    allowedUpdates.bookingForSomeoneElse = body.bookingForSomeoneElse;
  if (body.travellerName === null || typeof body.travellerName === "string")
    allowedUpdates.travellerName = body.travellerName;
  if (body.travellerPhone === null || typeof body.travellerPhone === "string")
    allowedUpdates.travellerPhone = body.travellerPhone;
  if (body.customerNotes === null || typeof body.customerNotes === "string")
    allowedUpdates.customerNotes = body.customerNotes;
  if (body.assignedVehicleId === null || typeof body.assignedVehicleId === "string")
    allowedUpdates.assignedVehicleId = body.assignedVehicleId;
  if (body.assignedVehicleName === null || typeof body.assignedVehicleName === "string")
    allowedUpdates.assignedVehicleName = body.assignedVehicleName;
  if (body.driverName === null || typeof body.driverName === "string")
    allowedUpdates.driverName = body.driverName;
  if (body.driverPhone === null || typeof body.driverPhone === "string")
    allowedUpdates.driverPhone = body.driverPhone;
  if (body.quotedPriceRwf === null) {
    allowedUpdates.quotedPriceRwf = null;
  } else if (body.quotedPriceRwf !== undefined) {
    const parsedPrice = Number(body.quotedPriceRwf);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return NextResponse.json({ error: "Invalid quoted price" }, { status: 400 });
    }
    allowedUpdates.quotedPriceRwf = parsedPrice;
  }
  if (
    body.serviceSpecificData &&
    typeof body.serviceSpecificData === "object" &&
    !Array.isArray(body.serviceSpecificData)
  ) {
    allowedUpdates.serviceSpecificData =
      body.serviceSpecificData as ServiceSpecificData;
  }

  const auditNote =
    typeof body.auditNote === "string" && body.auditNote.trim()
      ? body.auditNote.trim()
      : dict.admin.apiErrors.bookingUpdatedNote;

  const updated = await repository.updateEnquiry(
    id,
    allowedUpdates,
    session.email,
    auditNote
  );

  if (!updated) {
    return NextResponse.json(
      { error: dict.admin.apiErrors.bookingNotFound },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, enquiry: updated });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const dict = getDictionary(resolveApiLocale(req));
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: dict.admin.apiErrors.unauthorized },
      { status: 401 }
    );
  }

  const { id } = await params;
  const success = await repository.deleteEnquiry(id);

  if (!success) {
    return NextResponse.json(
      { error: dict.admin.apiErrors.bookingNotFound },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true });
}
