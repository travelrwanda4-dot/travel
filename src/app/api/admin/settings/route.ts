import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import { repository } from "@/lib/repository";
import type { SiteSettings } from "@/lib/seed-data";
import { getDictionary, resolveApiLocale } from "@/lib/i18n";

export async function POST(req: NextRequest) {
  let locale = resolveApiLocale(req);
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: getDictionary(locale).admin.apiErrors.unauthorized },
      { status: 401 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  locale = resolveApiLocale(req, body?.locale);

  const allowedUpdates: Partial<SiteSettings> = {};
  if (typeof body.brandName === "string")
    allowedUpdates.brandName = body.brandName.trim();
  if (typeof body.brandDescriptor === "string")
    allowedUpdates.brandDescriptor = body.brandDescriptor.trim();
  if (typeof body.brandTagline === "string")
    allowedUpdates.brandTagline = body.brandTagline.trim();
  if (typeof body.corePromise === "string")
    allowedUpdates.corePromise = body.corePromise.trim();
  if (typeof body.locationDisplay === "string")
    allowedUpdates.locationDisplay = body.locationDisplay.trim();
  if (typeof body.phonePrimary === "string")
    allowedUpdates.phonePrimary = body.phonePrimary.trim();
  if (typeof body.phoneSecondary === "string")
    allowedUpdates.phoneSecondary = body.phoneSecondary.trim();
  if (typeof body.whatsappNumber === "string")
    allowedUpdates.whatsappNumber = body.whatsappNumber.trim();
  if (typeof body.contactEmail === "string")
    allowedUpdates.contactEmail = body.contactEmail.trim();
  if (typeof body.policiesApproved === "boolean")
    allowedUpdates.policiesApproved = body.policiesApproved;
  if (typeof body.demoModeActive === "boolean")
    allowedUpdates.demoModeActive = body.demoModeActive;

  const updated = await repository.updateSettings(allowedUpdates);
  revalidatePath("/", "layout");
  revalidatePath("/contact");
  revalidatePath("/privacy");
  revalidatePath("/terms");

  return NextResponse.json({ success: true, settings: updated });
}
