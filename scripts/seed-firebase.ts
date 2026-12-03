import fs from "fs";
import path from "path";
import { getAdminAuth, getAdminDb } from "../src/lib/firebase/admin";
import {
  FIRESTORE_COLLECTIONS,
  SITE_SETTINGS_DOC_ID,
} from "../src/lib/firebase/collections";
import {
  type AdminProfile,
  DEFAULT_SITE_SETTINGS,
  SEED_CATEGORIES,
  SEED_SERVICES,
  SEED_VEHICLES,
  type EnquiryNoteItem,
  type EnquiryRecord,
  type InvoiceRecord,
  type NotificationLogItem,
  type StatusHistoryItem,
} from "../src/lib/seed-data";

function loadEnvFile(filename: string) {
  const filePath = path.join(process.cwd(), filename);
  if (!fs.existsSync(filePath)) return;

  const content = fs.readFileSync(filePath, "utf-8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

async function seedCatalogAndOptionalLocalData(migrateLocal: boolean) {
  const db = getAdminDb();
  const auth = getAdminAuth();

  if (!db || !auth) {
    throw new Error(
      "Firebase Admin credentials are missing. Populate FIREBASE_SERVICE_ACCOUNT_KEY (or FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY) in .env.local first."
    );
  }

  console.log("=== Travel Rwanda — Firebase Firestore & Auth Bootstrap ===");

  // 1. Seed Settings, Categories, Services, Vehicles (idempotent merge)
  const batch = db.batch();
  batch.set(
    db.collection(FIRESTORE_COLLECTIONS.settings).doc(SITE_SETTINGS_DOC_ID),
    { ...DEFAULT_SITE_SETTINGS },
    { merge: true }
  );

  for (const category of SEED_CATEGORIES) {
    batch.set(
      db.collection(FIRESTORE_COLLECTIONS.categories).doc(category.id),
      category,
      { merge: true }
    );
  }

  for (const service of SEED_SERVICES) {
    batch.set(
      db.collection(FIRESTORE_COLLECTIONS.services).doc(service.id),
      service,
      { merge: true }
    );
  }

  for (const vehicle of SEED_VEHICLES) {
    batch.set(
      db.collection(FIRESTORE_COLLECTIONS.vehicles).doc(vehicle.id),
      vehicle,
      { merge: true }
    );
  }

  await batch.commit();
  console.log(
    `[OK] Seeded settings, ${SEED_CATEGORIES.length} categories, ${SEED_SERVICES.length} services, and ${SEED_VEHICLES.length} vehicles.`
  );

  // 2. Optionally migrate existing local data/store.json enquiries, notes, history, logs & invoices
  if (migrateLocal) {
    const localStorePath = path.join(process.cwd(), "data", "store.json");
    if (fs.existsSync(localStorePath)) {
      const localData = JSON.parse(
        fs.readFileSync(localStorePath, "utf-8")
      ) as {
        enquiries?: EnquiryRecord[];
        notes?: EnquiryNoteItem[];
        statusHistory?: StatusHistoryItem[];
        notifications?: NotificationLogItem[];
        invoices?: InvoiceRecord[];
      };

      const writeCollection = async <T extends { id: string }>(
        collectionName: string,
        items: T[] = []
      ) => {
        for (let i = 0; i < items.length; i += 400) {
          const chunkBatch = db.batch();
          for (const item of items.slice(i, i + 400)) {
            chunkBatch.set(db.collection(collectionName).doc(item.id), item, {
              merge: true,
            });
          }
          await chunkBatch.commit();
        }
        return items.length;
      };

      const [enqCount, noteCount, histCount, notifCount, invCount] =
        await Promise.all([
          writeCollection(FIRESTORE_COLLECTIONS.enquiries, localData.enquiries),
          writeCollection(FIRESTORE_COLLECTIONS.notes, localData.notes),
          writeCollection(
            FIRESTORE_COLLECTIONS.statusHistory,
            localData.statusHistory
          ),
          writeCollection(
            FIRESTORE_COLLECTIONS.notifications,
            localData.notifications
          ),
          writeCollection(FIRESTORE_COLLECTIONS.invoices, localData.invoices),
        ]);

      console.log(
        `[OK] Migrated local store: ${enqCount} enquiries, ${noteCount} notes, ${histCount} status logs, ${notifCount} notifications, ${invCount} invoices.`
      );
    } else {
      console.log("[INFO] No local data/store.json found to migrate.");
    }
  }

  // 3. Create or update initial Admin user in Firebase Auth + Firestore admins collection
  const adminEmail = (
    process.env.ADMIN_SETUP_EMAIL || "admin@travelrwanda.rw"
  )
    .trim()
    .toLowerCase();
  const adminPassword = process.env.ADMIN_SETUP_PASSWORD?.trim();

  if (!adminPassword || adminPassword.length < 6) {
    console.log(
      "[SKIP] ADMIN_SETUP_PASSWORD is not set (or < 6 chars); skipped creating initial Firebase Auth admin account."
    );
    return;
  }

  let uid: string;
  try {
    const existingUser = await auth.getUserByEmail(adminEmail);
    uid = existingUser.uid;
    await auth.updateUser(uid, {
      password: adminPassword,
      emailVerified: true,
      disabled: false,
    });
    console.log(`[OK] Updated existing Firebase Auth admin user: ${adminEmail}`);
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "auth/user-not-found") {
      const created = await auth.createUser({
        email: adminEmail,
        password: adminPassword,
        displayName: "Travel Rwanda Admin",
        emailVerified: true,
        disabled: false,
      });
      uid = created.uid;
      console.log(`[OK] Created Firebase Auth admin user: ${adminEmail}`);
    } else {
      throw err;
    }
  }

  await auth.setCustomUserClaims(uid, { admin: true, role: "superadmin" });

  const nowIso = new Date().toISOString();
  const adminProfile: AdminProfile = {
    uid,
    email: adminEmail,
    displayName: "Travel Rwanda Admin",
    role: "superadmin",
    isActive: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await db
    .collection(FIRESTORE_COLLECTIONS.admins)
    .doc(uid)
    .set(adminProfile, { merge: true });

  console.log(
    `[OK] Synced custom claim { admin: true } and Firestore admins/${uid} record.`
  );
  console.log("\n>>> Firebase database & admin auth setup complete. <<<");
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const migrateLocal = process.argv.includes("--migrate-local");

seedCatalogAndOptionalLocalData(migrateLocal).catch((err) => {
  console.error("Firebase bootstrap failed:", err);
  process.exit(1);
});
