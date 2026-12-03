import fs from "fs";
import path from "path";
import {
  cert,
  getApp,
  getApps,
  initializeApp,
  type App,
} from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import {
  getFirebaseServiceAccount,
  parseServiceAccountJson,
  type FirebaseServiceAccountConfig,
} from "./config";

const ADMIN_APP_NAME = "travel-rwanda-admin";

let firestoreInitialized = false;

function resolveServiceAccount(): FirebaseServiceAccountConfig | null {
  const fromEnv = getFirebaseServiceAccount();
  if (fromEnv) return fromEnv;

  const filePath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim();
  if (filePath) {
    try {
      const resolved = path.isAbsolute(filePath)
        ? filePath
        : path.join(/* turbopackIgnore: true */ process.cwd(), filePath);
      if (fs.existsSync(resolved)) {
        const raw = fs.readFileSync(
          /* turbopackIgnore: true */ resolved,
          "utf-8"
        );
        return parseServiceAccountJson(raw);
      }
    } catch (error) {
      console.error("[Firebase Admin] Failed to read service account file:", error);
    }
  }

  return null;
}

export function isFirebaseServerReady(): boolean {
  return resolveServiceAccount() !== null;
}

export function getFirebaseAdminApp(): App | null {
  const existing = getApps().find((app) => app.name === ADMIN_APP_NAME);
  if (existing) return existing;

  const serviceAccount = resolveServiceAccount();
  if (!serviceAccount) return null;

  return initializeApp(
    {
      credential: cert({
        projectId: serviceAccount.projectId,
        clientEmail: serviceAccount.clientEmail,
        privateKey: serviceAccount.privateKey,
      }),
      projectId: serviceAccount.projectId,
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || undefined,
    },
    ADMIN_APP_NAME
  );
}

export function getAdminAuth(): Auth | null {
  const app = getFirebaseAdminApp();
  if (!app) return null;
  return getAuth(app);
}

export function getAdminDb(): Firestore | null {
  const app = getFirebaseAdminApp();
  if (!app) return null;

  const db = getFirestore(app);
  if (!firestoreInitialized) {
    try {
      db.settings({ ignoreUndefinedProperties: true });
    } catch {
      // Firestore settings may already be locked on hot reload
    }
    firestoreInitialized = true;
  }
  return db;
}

export function getNamedFirebaseAdminApp(): App {
  return getApp(ADMIN_APP_NAME);
}
