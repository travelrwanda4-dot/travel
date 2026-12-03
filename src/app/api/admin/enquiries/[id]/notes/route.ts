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

  let reqBody: Record<string, unknown>;
  try {
    reqBody = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  locale = resolveApiLocale(req, reqBody?.locale);
  const dict = getDictionary(locale);
  const body = typeof reqBody.body === "string" ? reqBody.body.trim() : "";

  if (!body) {
    return NextResponse.json(
      { error: dict.admin.apiErrors.noteEmpty },
      { status: 400 }
    );
  }

  const enquiry = await repository.getEnquiryById(id);
  if (!enquiry) {
    return NextResponse.json(
      { error: dict.admin.apiErrors.enquiryNotFound },
      { status: 404 }
    );
  }

  const note = await repository.addNoteToEnquiry(id, session.email, body);

  return NextResponse.json({ success: true, note });
}
