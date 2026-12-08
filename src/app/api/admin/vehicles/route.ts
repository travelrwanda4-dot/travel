import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import { repository } from "@/lib/repository";
import type { Vehicle } from "@/lib/seed-data";
import { VehicleInputSchema } from "@/lib/validations/vehicle";

function slugifyName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `vehicle-${Date.now()}`;
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const vehicles = await repository.getVehicles();
  return NextResponse.json({ vehicles });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = VehicleInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    const message = parsed.error.issues.map((i) => i.message).join(", ");
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const data = parsed.data;
  const baseSlug = slugifyName(data.name);
  const existingBySlug = await repository.getVehicleBySlug(baseSlug);
  const uniqueSuffix = Math.random().toString(36).substring(2, 6);
  const slug = existingBySlug ? `${baseSlug}-${uniqueSuffix}` : baseSlug;
  const nowIso = new Date().toISOString();

  const imageUrl = data.imageUrl?.trim() || null;
  const primaryAssetSlot =
    data.primaryAssetSlot?.trim() || imageUrl || "fleet-txl-main";

  const newVehicle: Vehicle = {
    id: `veh-${Date.now()}-${uniqueSuffix}`,
    slug,
    name: data.name,
    subtitle:
      data.subtitle ||
      "Executive vehicle prepared for Kigali and nationwide Rwanda transport.",
    description:
      data.description ||
      data.subtitle ||
      `${data.name} available for chauffeur-driven transport, airport transfers, and private hire across Rwanda.`,
    categoryIds: data.categoryIds,
    passengerCapacity: data.passengerCapacity,
    luggageCapacity: data.luggageCapacity,
    transmission: data.transmission || null,
    fuelType: data.fuelType || null,
    dailyRateRwf: data.dailyRateRwf,
    suitableUses: data.suitableUses,
    confirmedServices:
      data.confirmedServices.length > 0
        ? data.confirmedServices
        : ["car-rental", "airport-transfer"],
    includedItems:
      data.includedItems.length > 0
        ? data.includedItems
        : ["Pre-dispatch inspection", "24/7 dispatch coordinator support"],
    excludedItems:
      data.excludedItems.length > 0 ? data.excludedItems : ["Fuel"],
    primaryAssetSlot,
    imageUrl,
    cloudinaryPublicId: data.cloudinaryPublicId || null,
    isPublished: data.isPublished,
    isFeatured: data.isFeatured,
    isArchived: false,
    isDemoSample: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const saved = await repository.saveVehicle(newVehicle);
  revalidatePath("/");
  revalidatePath("/fleet");
  revalidatePath("/vehicles");
  revalidatePath("/plan-your-journey");
  revalidatePath("/services");
  revalidatePath(`/fleet/${saved.slug}`);
  return NextResponse.json({ success: true, vehicle: saved }, { status: 201 });
}
