import { NextRequest, NextResponse } from "next/server";
import {
  createFirebaseAdminSession,
  setLocalAdminSession,
  verifyLocalAdminCredentials,
} from "@/lib/auth";
import { isFirebaseServerReady } from "@/lib/firebase/admin";
import { getFirebaseWebConfig } from "@/lib/firebase/config";
import { getDictionary, resolveApiLocale } from "@/lib/i18n";

const loginRateLimits = new Map<string, { count: number; expiresAt: number }>();

function isHttpsRequest(req: NextRequest): boolean {
  const forwardedProto = req.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  return (
    forwardedProto === "https" ||
    (forwardedProto !== "http" && req.nextUrl.protocol === "https:")
  );
}

async function signInWithFirebasePasswordRest(
  email: string,
  password: string,
  apiKey: string
): Promise<string | null> {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        returnSecureToken: true,
      }),
    }
  );

  if (!res.ok) {
    return null;
  }

  const data = (await res.json()) as { idToken?: unknown };
  return typeof data.idToken === "string" ? data.idToken : null;
}

export async function POST(req: NextRequest) {
  let locale = resolveApiLocale(req);

  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local-ip";
    const now = Date.now();
    const rate = loginRateLimits.get(ip);

    if (rate && rate.expiresAt > now) {
      if (rate.count >= 15) {
        return NextResponse.json(
          { error: getDictionary(locale).admin.apiErrors.authError },
          { status: 429 }
        );
      }
      rate.count += 1;
    } else {
      loginRateLimits.set(ip, { count: 1, expiresAt: now + 10 * 60 * 1000 });
    }

    const body = (await req.json().catch(() => ({}))) as {
      idToken?: unknown;
      email?: unknown;
      password?: unknown;
      locale?: unknown;
    };
    locale = resolveApiLocale(req, body?.locale);
    const dict = getDictionary(locale);
    const isHttps = isHttpsRequest(req);

    // 1. Firebase Auth Mode (when Firebase Admin credentials are configured)
    if (isFirebaseServerReady()) {
      let idToken =
        typeof body.idToken === "string" ? body.idToken.trim() : "";

      if (!idToken) {
        const email =
          typeof body.email === "string" ? body.email.trim() : "";
        const password =
          typeof body.password === "string" ? body.password : "";
        const webConfig = getFirebaseWebConfig();

        if (!email || !password || !webConfig?.apiKey) {
          return NextResponse.json(
            { error: dict.admin.apiErrors.invalidCredentials },
            { status: 401 }
          );
        }

        const restToken = await signInWithFirebasePasswordRest(
          email,
          password,
          webConfig.apiKey
        );
        if (!restToken) {
          return NextResponse.json(
            { error: dict.admin.apiErrors.invalidCredentials },
            { status: 401 }
          );
        }
        idToken = restToken;
      }

      const sessionResult = await createFirebaseAdminSession(idToken, isHttps);
      if (!sessionResult.ok) {
        if (sessionResult.code === "forbidden") {
          return NextResponse.json(
            { error: dict.admin.apiErrors.unauthorized },
            { status: 403 }
          );
        }
        return NextResponse.json(
          { error: dict.admin.apiErrors.invalidCredentials },
          { status: 401 }
        );
      }

      return NextResponse.json({
        success: true,
        email: sessionResult.user.email,
        role: sessionResult.user.role,
        authProvider: "firebase",
      });
    }

    // 2. Local Pre-Firebase Mode (strict constant-time env credential check + HMAC session)
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password || !verifyLocalAdminCredentials(email, password)) {
      return NextResponse.json(
        { error: dict.admin.apiErrors.invalidCredentials },
        { status: 401 }
      );
    }

    const user = await setLocalAdminSession(email, isHttps);
    return NextResponse.json({
      success: true,
      email: user.email,
      role: user.role,
      authProvider: "local",
    });
  } catch (error) {
    console.error("[Admin Login API] Error:", error);
    return NextResponse.json(
      { error: getDictionary(locale).admin.apiErrors.authError },
      { status: 500 }
    );
  }
}
