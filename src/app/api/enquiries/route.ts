import { NextRequest, NextResponse } from "next/server";
import { createEnquirySchema } from "@/lib/validations/enquiry";
import { repository } from "@/lib/repository";
import { sendEnquiryNotifications } from "@/lib/email";
import { getDictionary, resolveApiLocale } from "@/lib/i18n";

// In-memory rate limiting map
const ipRateLimits = new Map<string, { count: number; expiresAt: number }>();

export async function POST(req: NextRequest) {
  let locale = resolveApiLocale(req);
  try {
    // 1. IP Rate Limiting (10 requests per 10 minutes)
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local-ip";
    const now = Date.now();
    const rateData = ipRateLimits.get(ip);

    if (rateData && rateData.expiresAt > now) {
      if (rateData.count >= 10) {
        return NextResponse.json(
          { error: getDictionary(locale).api.tooManyRequestsEnquiry },
          { status: 429 }
        );
      }
      rateData.count += 1;
    } else {
      ipRateLimits.set(ip, { count: 1, expiresAt: now + 10 * 60 * 1000 });
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: getDictionary(locale).api.serverErrorEnquiry },
        { status: 400 }
      );
    }

    locale = resolveApiLocale(req, body?.locale);

    // 2. Honeypot Check (Spam Bot Protection)
    if (
      typeof body.website_url === "string" &&
      body.website_url.trim().length > 0
    ) {
      return NextResponse.json({
        success: true,
        referenceCode: "TRW-SPAM-PROTECTED",
      });
    }

    // 3. Schema Validation
    const schema = createEnquirySchema(locale);
    const parseResult = schema.safeParse(body);
    if (!parseResult.success) {
      const issues = parseResult.error.issues.map((i) => i.message).join(", ");
      return NextResponse.json({ error: issues }, { status: 400 });
    }

    const data = parseResult.data;

    // 4. Server-Side Idempotency Check
    const existing = await repository.getEnquiryByIdempotencyKey(
      data.idempotencyKey
    );
    if (existing) {
      return NextResponse.json({
        success: true,
        referenceCode: existing.referenceCode,
        isDuplicate: true,
      });
    }

    // 5. Generate Non-sequential Reference Code (e.g. TRW-20261105-8F3K)
    const dateStamp = data.pickupDate.replace(/-/g, "");
    const randomSuffix = Math.random()
      .toString(36)
      .substring(2, 6)
      .toUpperCase();
    const referenceCode = `TRW-${dateStamp}-${randomSuffix}`;
    const nowIso = new Date().toISOString();

    const newEnquiry = await repository.createEnquiry({
      id: `enq-${Date.now()}-${randomSuffix.toLowerCase()}`,
      referenceCode,
      idempotencyKey: data.idempotencyKey,
      serviceType: data.serviceType,
      status: "New",
      pickupLocation: data.pickupLocation,
      dropoffLocation: data.dropoffLocation,
      pickupDate: data.pickupDate,
      pickupTime: data.pickupTime,
      returnDate: data.returnDate,
      returnTime: data.returnTime,
      passengerCount: data.passengerCount,
      serviceSpecificData: {
        preferredVehicleSlug: data.preferredVehicleSlug,
        airportDirection: data.airportDirection,
        flightNumber: data.flightNumber,
        flightDateTime: data.flightDateTime,
        eventDate: data.eventDate,
        venues: data.venues,
        approximateGuests: data.approximateGuests,
        requestedVehicleCategories: data.requestedVehicleCategories,
        decorationRequested: data.decorationRequested,
        routeItinerarySummary: data.routeItinerarySummary,
        luggageTransportNotes: data.luggageTransportNotes,
      },
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      customerPhone: data.customerPhone,
      preferredContactMethod: data.preferredContactMethod,
      bookingForSomeoneElse: data.bookingForSomeoneElse,
      travellerName: data.travellerName,
      travellerPhone: data.travellerPhone,
      customerNotes: data.customerNotes,
      privacyAccepted: Boolean(data.privacyAccepted),
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    // 6. Trigger Notifications (Email failure will not prevent enquiry save)
    try {
      await sendEnquiryNotifications(newEnquiry, locale);
    } catch (e) {
      console.error("Non-fatal email notification error:", e);
    }

    return NextResponse.json(
      {
        success: true,
        referenceCode: newEnquiry.referenceCode,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error("Enquiry submission error:", err);
    return NextResponse.json(
      { error: getDictionary(locale).api.serverErrorEnquiry },
      { status: 500 }
    );
  }
}
