import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { repository } from "@/lib/repository";
import { ENQUIRY_STATUSES, type EnquiryStatus } from "@/lib/seed-data";
import { getDictionary, resolveApiLocale } from "@/lib/i18n";

function isEnquiryStatus(value: unknown): value is EnquiryStatus {
  return (
    typeof value === "string" &&
    (ENQUIRY_STATUSES as readonly string[]).includes(value)
  );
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

  if (!isEnquiryStatus(body.status)) {
    return NextResponse.json(
      { error: "Invalid booking status" },
      { status: 400 }
    );
  }

  const status = body.status;
  const note = typeof body.note === "string" ? body.note.trim() : "";

  const statusesMap: Record<string, string> =
    dict.admin.bookingsDashboard.statuses;
  const statusLabel = statusesMap[status] || status;

  const updated = await repository.updateEnquiryStatus(
    id,
    status,
    session.email,
    note || `${dict.admin.enquiryDetailClient.autoStatusNotePrefix}${statusLabel}`
  );

  if (!updated) {
    return NextResponse.json(
      { error: dict.admin.apiErrors.enquiryNotFound },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, enquiry: updated });
}
