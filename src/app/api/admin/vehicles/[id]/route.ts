import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import { deleteImageFromCloudinary } from "@/lib/cloudinary";
import { repository } from "@/lib/repository";
import type { Vehicle } from "@/lib/seed-data";
import { VehicleUpdateSchema } from "@/lib/validations/vehicle";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await repository.getVehicleById(id);
  if (!existing) {
    return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
  }

  let rawBody: Record<string, unknown>;
  try {
    rawBody = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = VehicleUpdateSchema.safeParse(rawBody);
  if (!parsed.success) {
    const message = parsed.error.issues.map((i) => i.message).join(", ");
    return NextResponse.json({ error: message }, { status: 400 });
  }

  // Only keep explicitly defined keys so partial updates never clobber existing data
  const definedUpdates: Partial<Vehicle> = {};
  for (const [key, value] of Object.entries(parsed.data)) {
    if (value !== undefined) {
      (definedUpdates as Record<string, unknown>)[key] = value;
    }
  }

  const previousPublicId = existing.cloudinaryPublicId;

  const nextPrimaryAssetSlot =
    typeof definedUpdates.imageUrl === "string" &&
    definedUpdates.imageUrl.trim().length > 0
      ? definedUpdates.imageUrl.trim()
      : typeof definedUpdates.primaryAssetSlot === "string" &&
          definedUpdates.primaryAssetSlot.trim().length > 0
        ? definedUpdates.primaryAssetSlot.trim()
        : existing.primaryAssetSlot;

  const updatedVehicle: Vehicle = {
    ...existing,
    ...definedUpdates,
    id: existing.id,
    slug: existing.slug,
    primaryAssetSlot: nextPrimaryAssetSlot,
    updatedAt: new Date().toISOString(),
  };

  const saved = await repository.saveVehicle(updatedVehicle);

  revalidatePath("/");
  revalidatePath("/fleet");
  revalidatePath("/vehicles");
  revalidatePath("/plan-your-journey");
  revalidatePath("/services");
  revalidatePath(`/fleet/${saved.slug}`);

  // Clean up replaced Cloudinary asset only when cloudinaryPublicId was explicitly changed
  if (
    previousPublicId &&
    definedUpdates.cloudinaryPublicId !== undefined &&
    definedUpdates.cloudinaryPublicId !== previousPublicId
  ) {
    await deleteImageFromCloudinary(previousPublicId);
  }

  return NextResponse.json({ success: true, vehicle: saved });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await repository.getVehicleById(id);
  if (!existing) {
    return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
  }

  const deleted = await repository.deleteVehicle(id);
  if (!deleted) {
    return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
  }

  revalidatePath("/");
  revalidatePath("/fleet");
  revalidatePath("/vehicles");
  revalidatePath("/plan-your-journey");
  revalidatePath("/services");
  revalidatePath(`/fleet/${existing.slug}`);

  if (existing.cloudinaryPublicId) {
    await deleteImageFromCloudinary(existing.cloudinaryPublicId);
  }

  return NextResponse.json({ success: true });
}
