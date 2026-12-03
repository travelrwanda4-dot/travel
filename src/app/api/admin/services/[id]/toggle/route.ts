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

  if (typeof body.isEnabled !== "boolean") {
    return NextResponse.json(
      { error: "isEnabled must be a boolean" },
      { status: 400 }
    );
  }

  const updated = await repository.updateService(id, {
    isEnabled: body.isEnabled,
  });
  if (!updated) {
    return NextResponse.json(
      { error: dict.admin.apiErrors.serviceNotFound },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, service: updated });
}
