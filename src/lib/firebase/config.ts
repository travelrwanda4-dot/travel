export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

export interface FirebaseServiceAccountConfig {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

function isRealValue(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("your-") ||
    lower.startsWith("replace-with-") ||
    lower.includes("your-project") ||
    lower.includes("example-private-key")
  ) {
    return false;
  }
  return true;
}

export function getFirebaseWebConfig(): FirebaseWebConfig | null {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "";
  const messagingSenderId =
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "";
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;
  const measurementId = process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID;

  if (
    !isRealValue(apiKey) ||
    !isRealValue(authDomain) ||
    !isRealValue(projectId) ||
    !isRealValue(appId)
  ) {
    return null;
  }

  return {
    apiKey: apiKey.trim(),
    authDomain: authDomain.trim(),
    projectId: projectId.trim(),
    storageBucket: storageBucket.trim(),
    messagingSenderId: messagingSenderId.trim(),
    appId: appId.trim(),
    ...(isRealValue(measurementId) ? { measurementId: measurementId.trim() } : {}),
  };
}

export function isFirebaseWebConfigured(): boolean {
  return getFirebaseWebConfig() !== null;
}

export function normalizePrivateKey(rawKey: string): string {
  const unquoted = rawKey.trim().replace(/^["']|["']$/g, "");
  return unquoted.replace(/\\n/g, "\n");
}

export function parseServiceAccountJson(
  raw: string
): FirebaseServiceAccountConfig | null {
  const trimmed = raw.trim();
  if (!isRealValue(trimmed)) return null;

  let jsonText = trimmed;
  if (!trimmed.startsWith("{")) {
    try {
      jsonText = Buffer.from(trimmed, "base64").toString("utf-8").trim();
    } catch {
      return null;
    }
  }

  try {
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    const projectId =
      typeof parsed.project_id === "string"
        ? parsed.project_id
        : typeof parsed.projectId === "string"
          ? parsed.projectId
          : "";
    const clientEmail =
      typeof parsed.client_email === "string"
        ? parsed.client_email
        : typeof parsed.clientEmail === "string"
          ? parsed.clientEmail
          : "";
    const privateKey =
      typeof parsed.private_key === "string"
        ? parsed.private_key
        : typeof parsed.privateKey === "string"
          ? parsed.privateKey
          : "";

    if (
      !isRealValue(projectId) ||
      !isRealValue(clientEmail) ||
      !isRealValue(privateKey)
    ) {
      return null;
    }

    return {
      projectId: projectId.trim(),
      clientEmail: clientEmail.trim(),
      privateKey: normalizePrivateKey(privateKey),
    };
  } catch {
    return null;
  }
}

export function getFirebaseServiceAccount(): FirebaseServiceAccountConfig | null {
  if (process.env.DATA_BACKEND?.trim().toLowerCase() === "local") {
    return null;
  }

  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (rawJson) {
    const parsed = parseServiceAccountJson(rawJson);
    if (parsed) return parsed;
  }

  const projectId =
    process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (
    isRealValue(projectId) &&
    isRealValue(clientEmail) &&
    isRealValue(privateKey)
  ) {
    return {
      projectId: projectId.trim(),
      clientEmail: clientEmail.trim(),
      privateKey: normalizePrivateKey(privateKey),
    };
  }

  return null;
}

export function isFirebaseAdminConfigured(): boolean {
  return getFirebaseServiceAccount() !== null;
}

export function getAllowedAdminEmails(): string[] {
  const configured = new Set<string>();

  const list = process.env.ADMIN_ALLOWED_EMAILS || "";
  for (const entry of list.split(",")) {
    const normalized = entry.trim().toLowerCase();
    if (normalized) configured.add(normalized);
  }

  const setupEmail = process.env.ADMIN_SETUP_EMAIL?.trim().toLowerCase();
  if (setupEmail) {
    configured.add(setupEmail);
  }

  return Array.from(configured);
}
