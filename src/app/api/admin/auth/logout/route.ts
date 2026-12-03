import { NextRequest, NextResponse } from "next/server";
import { clearAdminSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  await clearAdminSession();

  const accept = req.headers.get("accept") || "";
  if (accept.includes("text/html")) {
    const res = NextResponse.redirect(new URL("/admin/login", req.url), 303);
    res.headers.set("Cache-Control", "no-store");
    return res;
  }

  return NextResponse.json(
    { success: true },
    { headers: { "Cache-Control": "no-store" } }
  );
}
