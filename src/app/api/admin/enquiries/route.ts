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
import { sendEnquiryNotifications } from "@/lib/email";

function isEnquiryStatus(value: unknown): value is EnquiryStatus {
  return (
    typeof value === "string" &&
    (ENQUIRY_STATUSES as readonly string[]).includes(value)
  );
}

export async function GET(req: NextRequest) {
  const dict = getDictionary(resolveApiLocale(req));
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: dict.admin.apiErrors.unauthorized },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || undefined;
  const search = searchParams.get("search") || undefined;

  const enquiries = await repository.getEnquiries({ status, search });
  return NextResponse.json({ enquiries });
}

export async function POST(req: NextRequest) {
  let locale = resolveApiLocale(req);
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: getDictionary(locale).admin.apiErrors.unauthorized },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    locale = resolveApiLocale(req, body?.locale);
    const dict = getDictionary(locale);

    const customerName =
      typeof body.customerName === "string" ? body.customerName.trim() : "";
    const customerPhone =
      typeof body.customerPhone === "string" ? body.customerPhone.trim() : "";
    const pickupLocation =
      typeof body.pickupLocation === "string" ? body.pickupLocation.trim() : "";
    const pickupDate =
      typeof body.pickupDate === "string" ? body.pickupDate.trim() : "";

    if (!customerName || !customerPhone || !pickupLocation || !pickupDate) {
      return NextResponse.json(
        { error: dict.admin.apiErrors.missingRequiredBookingFields },
        { status: 400 }
      );
    }

    const dateStamp = pickupDate.replace(/-/g, "");
    const randomSuffix = Math.random()
      .toString(36)
      .substring(2, 6)
      .toUpperCase();
    const referenceCode = `TRW-${dateStamp}-${randomSuffix}`;
    const nowIso = new Date().toISOString();

    const rawContact = body.preferredContactMethod;
    const preferredContactMethod: "whatsapp" | "phone" | "email" =
      rawContact === "phone" || rawContact === "email" ? rawContact : "whatsapp";

    const status: EnquiryStatus = isEnquiryStatus(body.status)
      ? body.status
      : "Confirmed";

    const assignedVehicleId =
      typeof body.assignedVehicleId === "string" && body.assignedVehicleId.trim()
        ? body.assignedVehicleId.trim()
        : null;
    const assignedVehicleName =
      typeof body.assignedVehicleName === "string" &&
      body.assignedVehicleName.trim()
        ? body.assignedVehicleName.trim()
        : null;
    const driverName =
      typeof body.driverName === "string" && body.driverName.trim()
        ? body.driverName.trim()
        : null;
    const driverPhone =
      typeof body.driverPhone === "string" && body.driverPhone.trim()
        ? body.driverPhone.trim()
        : null;

    const serviceType =
      typeof body.serviceType === "string" && body.serviceType.trim()
        ? body.serviceType.trim()
        : "car-rental";
    const rawSpecificData: ServiceSpecificData =
      body.serviceSpecificData &&
      typeof body.serviceSpecificData === "object" &&
      !Array.isArray(body.serviceSpecificData)
        ? { ...(body.serviceSpecificData as ServiceSpecificData) }
        : {};
    if (serviceType !== "apartments") {
      if (!rawSpecificData.driverOption) {
        rawSpecificData.driverOption = "with-driver";
      }
      if (!rawSpecificData.vehicleCount) {
        rawSpecificData.vehicleCount = 1;
      }
    }

    const newRecord: EnquiryRecord = {
      id: `enq-${Date.now()}-${randomSuffix.toLowerCase()}`,
      referenceCode,
      idempotencyKey:
        typeof body.idempotencyKey === "string" && body.idempotencyKey.trim()
          ? body.idempotencyKey.trim()
          : `admin-${Date.now()}-${randomSuffix}`,
      serviceType,
      status,
      pickupLocation,
      dropoffLocation:
        typeof body.dropoffLocation === "string" ? body.dropoffLocation.trim() : "",
      pickupDate,
      pickupTime:
        typeof body.pickupTime === "string" && body.pickupTime.trim()
          ? body.pickupTime.trim()
          : "09:00",
      returnDate:
        typeof body.returnDate === "string" && body.returnDate.trim()
          ? body.returnDate.trim()
          : null,
      returnTime:
        typeof body.returnTime === "string" && body.returnTime.trim()
          ? body.returnTime.trim()
          : null,
      passengerCount: Math.max(1, Number(body.passengerCount) || 1),
      serviceSpecificData: rawSpecificData,
      customerName,
      customerEmail:
        typeof body.customerEmail === "string" && body.customerEmail.trim()
          ? body.customerEmail.trim()
          : "walkin@travelrwanda.rw",
      customerPhone,
      preferredContactMethod,
      bookingForSomeoneElse: Boolean(body.bookingForSomeoneElse),
      travellerName:
        typeof body.travellerName === "string" && body.travellerName.trim()
          ? body.travellerName.trim()
          : null,
      travellerPhone:
        typeof body.travellerPhone === "string" && body.travellerPhone.trim()
          ? body.travellerPhone.trim()
          : null,
      customerNotes:
        typeof body.customerNotes === "string" && body.customerNotes.trim()
          ? body.customerNotes.trim()
          : null,
      privacyAccepted: true,
      assignedVehicleId,
      assignedVehicleName,
      driverName,
      driverPhone,
      quotedPriceRwf:
        body.quotedPriceRwf !== undefined &&
        body.quotedPriceRwf !== null &&
        body.quotedPriceRwf !== ""
          ? Number(body.quotedPriceRwf)
          : null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const saved = await repository.createEnquiry(newRecord);
    let finalEnquiry = saved;

    if (assignedVehicleName) {
      const assigned = await repository.assignVehicleToEnquiry(
        saved.id,
        assignedVehicleId || "custom",
        assignedVehicleName,
        session.email,
        driverName || undefined,
        driverPhone || undefined,
        `${dict.admin.apiErrors.bookingCreatedNotePrefix}${assignedVehicleName}`
      );
      if (assigned) {
        finalEnquiry = assigned;
      }
    }

    const hasRealCustomerEmail =
      Boolean(finalEnquiry.customerEmail) &&
      finalEnquiry.customerEmail !== "walkin@travelrwanda.rw";
    try {
      await sendEnquiryNotifications(finalEnquiry, locale, {
        skipCustomerEmail: !hasRealCustomerEmail,
      });
    } catch (e) {
      console.error("Non-fatal owner notification error on manual booking:", e);
    }

    return NextResponse.json({ success: true, enquiry: finalEnquiry });
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : getDictionary(locale).admin.apiErrors.failedCreateBooking;
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
