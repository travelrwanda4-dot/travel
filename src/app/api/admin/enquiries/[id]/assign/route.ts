import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { repository } from "@/lib/repository";
import { getDictionary, resolveApiLocale } from "@/lib/i18n";

export async function POST(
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

  const vehicleName =
    typeof body.vehicleName === "string" ? body.vehicleName.trim() : "";
  const vehicleId =
    typeof body.vehicleId === "string" && body.vehicleId.trim()
      ? body.vehicleId.trim()
      : "custom-veh";
  const driverName =
    typeof body.driverName === "string" ? body.driverName.trim() : undefined;
  const driverPhone =
    typeof body.driverPhone === "string" ? body.driverPhone.trim() : undefined;
  const note =
    typeof body.note === "string" && body.note.trim()
      ? body.note.trim()
      : `${dict.admin.apiErrors.assignedVehiclePrefix}${vehicleName}`;

  if (!vehicleName) {
    return NextResponse.json(
      { error: dict.admin.apiErrors.vehicleNameRequired },
      { status: 400 }
    );
  }

  const updated = await repository.assignVehicleToEnquiry(
    id,
    vehicleId,
    vehicleName,
    session.email,
    driverName,
    driverPhone,
    note
  );

  if (!updated) {
    return NextResponse.json(
      { error: dict.admin.apiErrors.enquiryNotFound },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, enquiry: updated });
}
