import crypto from "crypto";
import { cookies } from "next/headers";
import { getAdminAuth, isFirebaseServerReady } from "./firebase/admin";
import { getAllowedAdminEmails } from "./firebase/config";
import { repository } from "./repository";

const ADMIN_SESSION_COOKIE = "trw_admin_session";
const FIREBASE_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 5; // 5 days
const LOCAL_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AdminUser {
  uid: string;
  email: string;
  role: string;
  authProvider: "firebase" | "local";
}

interface LocalSessionPayload {
  uid: string;
  email: string;
  role: string;
  exp: number;
}

function getLocalSigningSecret(): Buffer {
  const configured =
    process.env.AUTH_SESSION_SECRET?.trim() ||
    process.env.ADMIN_SETUP_PASSWORD?.trim() ||
    "travel-rwanda-local-dev-secret";
  return crypto
    .createHash("sha256")
    .update(`trw-admin-session-v2:${configured}`)
    .digest();
}

function signLocalPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getLocalSigningSecret())
    .update(payloadB64)
    .digest("base64url");
}

function constantTimeEquals(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, "utf-8");
  const bBuf = Buffer.from(b, "utf-8");
  if (aBuf.length !== bBuf.length) {
    // Compare against itself to keep timing flat before returning false
    crypto.timingSafeEqual(aBuf, aBuf);
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function verifyLocalAdminCredentials(
  email: string,
  password: string
): boolean {
  const configuredEmail = (
    process.env.ADMIN_SETUP_EMAIL || "admin@travelrwanda.rw"
  )
    .trim()
    .toLowerCase();
  const configuredPassword = process.env.ADMIN_SETUP_PASSWORD?.trim() || "";

  if (!configuredPassword) {
    return false;
  }

  const normalizedInputEmail = email.trim().toLowerCase();
  const emailMatch = constantTimeEquals(normalizedInputEmail, configuredEmail);
  const passwordMatch = constantTimeEquals(password, configuredPassword);
  return emailMatch && passwordMatch;
}

async function resolveFirebaseAdminAuthorization(
  uid: string,
  email: string,
  claims: Record<string, unknown>
): Promise<{ authorized: boolean; role: string }> {
  const normalizedEmail = email.trim().toLowerCase();

  // 1. Custom claim check
  if (
    claims.admin === true ||
    claims.role === "admin" ||
    claims.role === "superadmin"
  ) {
    const role =
      typeof claims.role === "string" ? claims.role : "admin";
    return { authorized: true, role };
  }

  // 2. Firestore admins collection check
  try {
    const byUid = await repository.getAdminProfileByUid(uid);
    if (byUid && byUid.isActive) {
      return { authorized: true, role: byUid.role || "admin" };
    }

    if (normalizedEmail) {
      const byEmail = await repository.getAdminProfileByEmail(normalizedEmail);
      if (byEmail && byEmail.isActive) {
        return { authorized: true, role: byEmail.role || "admin" };
      }
    }
  } catch (error) {
    console.error("[Auth] Failed checking Firestore admin profile:", error);
  }

  // 3. Explicit environment allowlist check (bootstraps admin profile & custom claim)
  const allowedEmails = getAllowedAdminEmails();
  if (normalizedEmail && allowedEmails.includes(normalizedEmail)) {
    const nowIso = new Date().toISOString();
    try {
      await repository.upsertAdminProfile({
        uid,
        email: normalizedEmail,
        role: "admin",
        isActive: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      const auth = getAdminAuth();
      if (auth) {
        await auth.setCustomUserClaims(uid, { admin: true, role: "admin" });
      }
    } catch (error) {
      console.error("[Auth] Non-fatal error syncing allowlisted admin:", error);
    }
    return { authorized: true, role: "admin" };
  }

  return { authorized: false, role: "" };
}

export async function createFirebaseAdminSession(
  idToken: string,
  secureCookie?: boolean
): Promise<
  | { ok: true; user: AdminUser }
  | { ok: false; code: "invalid_token" | "forbidden" | "unconfigured" }
> {
  const auth = getAdminAuth();
  if (!auth) {
    return { ok: false, code: "unconfigured" };
  }

  let decoded: Awaited<ReturnType<typeof auth.verifyIdToken>>;
  try {
    decoded = await auth.verifyIdToken(idToken, true);
  } catch {
    return { ok: false, code: "invalid_token" };
  }

  const email = (decoded.email || "").trim().toLowerCase();
  const authz = await resolveFirebaseAdminAuthorization(
    decoded.uid,
    email,
    decoded as Record<string, unknown>
  );

  if (!authz.authorized) {
    return { ok: false, code: "forbidden" };
  }

  const expiresInMs = FIREBASE_SESSION_MAX_AGE_SECONDS * 1000;
  const sessionCookie = await auth.createSessionCookie(idToken, {
    expiresIn: expiresInMs,
  });

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, sessionCookie, {
    httpOnly: true,
    secure: secureCookie ?? process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: FIREBASE_SESSION_MAX_AGE_SECONDS,
  });

  return {
    ok: true,
    user: {
      uid: decoded.uid,
      email: email || decoded.uid,
      role: authz.role,
      authProvider: "firebase",
    },
  };
}

export async function setLocalAdminSession(
  email: string,
  secureCookie?: boolean
): Promise<AdminUser> {
  const normalizedEmail = email.trim().toLowerCase();
  const payload: LocalSessionPayload = {
    uid: `local:${normalizedEmail}`,
    email: normalizedEmail,
    role: "admin",
    exp: Date.now() + LOCAL_SESSION_MAX_AGE_SECONDS * 1000,
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  const signature = signLocalPayload(payloadB64);
  const token = `${payloadB64}.${signature}`;

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: secureCookie ?? process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: LOCAL_SESSION_MAX_AGE_SECONDS,
  });

  return {
    uid: payload.uid,
    email: payload.email,
    role: payload.role,
    authProvider: "local",
  };
}

export async function getAdminSession(): Promise<AdminUser | null> {
  const cookieStore = await cookies();
  const session = cookieStore.get(ADMIN_SESSION_COOKIE);

  if (!session?.value) {
    return null;
  }

  // Firebase Admin Mode: verify official Firebase session cookie
  if (isFirebaseServerReady()) {
    const auth = getAdminAuth();
    if (!auth) return null;

    try {
      const decoded = await auth.verifySessionCookie(session.value, true);
      const email = (decoded.email || "").trim().toLowerCase();
      const authz = await resolveFirebaseAdminAuthorization(
        decoded.uid,
        email,
        decoded as Record<string, unknown>
      );
      if (!authz.authorized) return null;

      return {
        uid: decoded.uid,
        email: email || decoded.uid,
        role: authz.role,
        authProvider: "firebase",
      };
    } catch {
      return null;
    }
  }

  // Local Mode: verify HMAC-SHA256 signed session token
  try {
    const parts = session.value.split(".");
    if (parts.length !== 2) return null;
    const [payloadB64, providedSig] = parts;
    if (!payloadB64 || !providedSig) return null;

    const expectedSig = signLocalPayload(payloadB64);
    if (!constantTimeEquals(providedSig, expectedSig)) {
      return null;
    }

    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf-8")
    ) as Partial<LocalSessionPayload>;

    if (
      parsed &&
      typeof parsed.email === "string" &&
      typeof parsed.exp === "number" &&
      parsed.exp > Date.now()
    ) {
      return {
        uid: typeof parsed.uid === "string" ? parsed.uid : `local:${parsed.email}`,
        email: parsed.email,
        role: typeof parsed.role === "string" ? parsed.role : "admin",
        authProvider: "local",
      };
    }
  } catch {
    return null;
  }

  return null;
}

export async function clearAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}
