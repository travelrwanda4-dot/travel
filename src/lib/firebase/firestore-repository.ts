import type { Firestore } from "firebase-admin/firestore";
import { getAdminDb } from "./admin";
import { FIRESTORE_COLLECTIONS, SITE_SETTINGS_DOC_ID } from "./collections";
import {
  type AdminProfile,
  type Category,
  DEFAULT_SITE_SETTINGS,
  type EnquiryNoteItem,
  type EnquiryRecord,
  type EnquiryStatus,
  type InvoiceRecord,
  type NotificationLogItem,
  SEED_CATEGORIES,
  SEED_SERVICES,
  SEED_VEHICLES,
  type ServiceItem,
  type SiteSettings,
  type StatusHistoryItem,
  type Vehicle,
} from "../seed-data";
import {
  type DataRepository,
  type EnquiryFilter,
  type InvoiceFilter,
  type VehicleQueryOptions,
  buildInvoiceFromEnquiry,
  generateRecordId,
  sortVehiclesForDisplay,
} from "../repository-types";

let bootstrapPromise: Promise<void> | null = null;

function requireDb(): Firestore {
  const db = getAdminDb();
  if (!db) {
    throw new Error(
      "Firebase Admin Firestore is not configured. Check your FIREBASE_* environment variables."
    );
  }
  return db;
}

/**
 * Ensures initial catalog documents (settings, categories, services, vehicles)
 * exist in a brand-new Firestore database once per server cold start.
 */
async function ensureCatalogSeeded(db: Firestore): Promise<void> {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const [settingsSnap, categoriesSnap, servicesSnap, vehiclesSnap] =
        await Promise.all([
          db
            .collection(FIRESTORE_COLLECTIONS.settings)
            .doc(SITE_SETTINGS_DOC_ID)
            .get(),
          db.collection(FIRESTORE_COLLECTIONS.categories).limit(1).get(),
          db.collection(FIRESTORE_COLLECTIONS.services).get(),
          db.collection(FIRESTORE_COLLECTIONS.vehicles).limit(1).get(),
        ]);

      const batch = db.batch();
      let hasWrites = false;

      if (!settingsSnap.exists) {
        batch.set(
          db
            .collection(FIRESTORE_COLLECTIONS.settings)
            .doc(SITE_SETTINGS_DOC_ID),
          { ...DEFAULT_SITE_SETTINGS }
        );
        hasWrites = true;
      }

      if (categoriesSnap.empty) {
        for (const cat of SEED_CATEGORIES) {
          batch.set(
            db.collection(FIRESTORE_COLLECTIONS.categories).doc(cat.id),
            cat
          );
        }
        hasWrites = true;
      }

      const existingServices = new Map<string, ServiceItem>();
      for (const doc of servicesSnap.docs) {
        existingServices.set(doc.id, {
          id: doc.id,
          ...(doc.data() as Omit<ServiceItem, "id">),
        });
      }

      for (const srv of SEED_SERVICES) {
        const docRef = db.collection(FIRESTORE_COLLECTIONS.services).doc(srv.id);
        const existing = existingServices.get(srv.id);
        if (!existing) {
          batch.set(docRef, srv);
          hasWrites = true;
        } else if (
          srv.id === "srv-chauffeur-service" &&
          existing.isEnabled === false &&
          existing.requiresOwnerConfirmation === true &&
          existing.shortSummary?.startsWith("Unpublished")
        ) {
          batch.set(docRef, srv, { merge: true });
          hasWrites = true;
        }
      }

      if (vehiclesSnap.empty) {
        for (const veh of SEED_VEHICLES) {
          batch.set(
            db.collection(FIRESTORE_COLLECTIONS.vehicles).doc(veh.id),
            veh
          );
        }
        hasWrites = true;
      }

      if (hasWrites) {
        await batch.commit();
      }
    })().catch((error) => {
      bootstrapPromise = null;
      throw error;
    });
  }

  await bootstrapPromise;
}

export const firestoreRepository: DataRepository = {
  // Settings
  async getSettings(): Promise<SiteSettings> {
    const db = requireDb();
    await ensureCatalogSeeded(db);

    const doc = await db
      .collection(FIRESTORE_COLLECTIONS.settings)
      .doc(SITE_SETTINGS_DOC_ID)
      .get();

    if (!doc.exists) {
      return { ...DEFAULT_SITE_SETTINGS };
    }

    const merged: SiteSettings = {
      ...DEFAULT_SITE_SETTINGS,
      ...(doc.data() as Partial<SiteSettings>),
    };

    const digits = (val: string | undefined) => (val || "").replace(/[^\d]/g, "");
    const primaryDigits = digits(merged.phonePrimary);
    const secondaryDigits = digits(merged.phoneSecondary);
    const whatsappDigits = digits(merged.whatsappNumber);

    return {
      ...merged,
      phonePrimary:
        !primaryDigits || primaryDigits.endsWith("784129579")
          ? "+250 781 782 882"
          : merged.phonePrimary,
      phoneSecondary:
        !secondaryDigits ||
        secondaryDigits.endsWith("784129579") ||
        secondaryDigits === (primaryDigits.endsWith("784129579") ? "250781782882" : primaryDigits)
          ? ""
          : merged.phoneSecondary,
      whatsappNumber:
        !whatsappDigits || whatsappDigits.endsWith("784129579")
          ? "250781782882"
          : merged.whatsappNumber,
    };
  },

  async updateSettings(newSettings: Partial<SiteSettings>): Promise<SiteSettings> {
    const db = requireDb();
    await ensureCatalogSeeded(db);

    const ref = db
      .collection(FIRESTORE_COLLECTIONS.settings)
      .doc(SITE_SETTINGS_DOC_ID);
    const current = await this.getSettings();
    const updated: SiteSettings = { ...current, ...newSettings };
    await ref.set(updated, { merge: true });
    return updated;
  },

  // Categories
  async getCategories(): Promise<Category[]> {
    const db = requireDb();
    await ensureCatalogSeeded(db);

    const snap = await db.collection(FIRESTORE_COLLECTIONS.categories).get();
    return snap.docs
      .map((doc) => ({ id: doc.id, ...(doc.data() as Omit<Category, "id">) }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  },

  // Services
  async getServices(onlyEnabled = true): Promise<ServiceItem[]> {
    const db = requireDb();
    await ensureCatalogSeeded(db);

    const snap = await db.collection(FIRESTORE_COLLECTIONS.services).get();
    let list = snap.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<ServiceItem, "id">),
    }));

    if (onlyEnabled) {
      list = list.filter((s) => s.isEnabled);
    }

    return list.sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async updateService(
    id: string,
    updates: Partial<ServiceItem>
  ): Promise<ServiceItem | null> {
    const db = requireDb();
    await ensureCatalogSeeded(db);

    const ref = db.collection(FIRESTORE_COLLECTIONS.services).doc(id);
    const snap = await ref.get();
    if (!snap.exists) return null;

    const updated: ServiceItem = {
      ...(snap.data() as ServiceItem),
      ...updates,
      id,
    };
    await ref.set(updated, { merge: true });
    return updated;
  },

  // Vehicles
  async getVehicles(options: VehicleQueryOptions = {}): Promise<Vehicle[]> {
    const db = requireDb();
    await ensureCatalogSeeded(db);

    const snap = await db.collection(FIRESTORE_COLLECTIONS.vehicles).get();
    let result = snap.docs
      .map((doc) => ({ id: doc.id, ...(doc.data() as Omit<Vehicle, "id">) }))
      .filter((v) => !v.isArchived);

    if (options.onlyPublished) {
      result = result.filter((v) => v.isPublished);
    }

    if (options.categorySlug) {
      const categories = await this.getCategories();
      const category = categories.find((c) => c.slug === options.categorySlug);
      if (category) {
        result = result.filter((v) => v.categoryIds.includes(category.id));
      } else {
        return [];
      }
    }

    if (options.minCapacity !== undefined && options.minCapacity > 0) {
      result = result.filter(
        (v) =>
          v.passengerCapacity !== null &&
          v.passengerCapacity >= options.minCapacity!
      );
    }

    return sortVehiclesForDisplay(result);
  },

  async getVehicleBySlug(slug: string): Promise<Vehicle | null> {
    const db = requireDb();
    await ensureCatalogSeeded(db);

    const snap = await db
      .collection(FIRESTORE_COLLECTIONS.vehicles)
      .where("slug", "==", slug)
      .limit(5)
      .get();

    for (const doc of snap.docs) {
      const vehicle = { id: doc.id, ...(doc.data() as Omit<Vehicle, "id">) };
      if (!vehicle.isArchived) return vehicle;
    }

    return null;
  },

  async getVehicleById(id: string): Promise<Vehicle | null> {
    const db = requireDb();
    await ensureCatalogSeeded(db);

    const snap = await db.collection(FIRESTORE_COLLECTIONS.vehicles).doc(id).get();
    if (!snap.exists) return null;
    return { id: snap.id, ...(snap.data() as Omit<Vehicle, "id">) };
  },

  async saveVehicle(vehicle: Vehicle): Promise<Vehicle> {
    const db = requireDb();
    await ensureCatalogSeeded(db);

    await db
      .collection(FIRESTORE_COLLECTIONS.vehicles)
      .doc(vehicle.id)
      .set(vehicle, { merge: true });
    return vehicle;
  },

  async deleteVehicle(id: string): Promise<boolean> {
    const db = requireDb();
    await ensureCatalogSeeded(db);

    const ref = db.collection(FIRESTORE_COLLECTIONS.vehicles).doc(id);
    const snap = await ref.get();
    if (!snap.exists) return false;
    await ref.delete();
    return true;
  },

  // Enquiries
  async getEnquiries(filter?: EnquiryFilter): Promise<EnquiryRecord[]> {
    const db = requireDb();
    const snap = await db.collection(FIRESTORE_COLLECTIONS.enquiries).get();

    let result = snap.docs
      .map((doc) => ({ id: doc.id, ...(doc.data() as Omit<EnquiryRecord, "id">) }))
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

    if (filter?.status && filter.status !== "all") {
      result = result.filter(
        (e) => e.status.toLowerCase() === filter.status?.toLowerCase()
      );
    }

    if (filter?.search) {
      const query = filter.search.toLowerCase().trim();
      result = result.filter(
        (e) =>
          e.referenceCode.toLowerCase().includes(query) ||
          e.customerName.toLowerCase().includes(query) ||
          e.customerEmail.toLowerCase().includes(query) ||
          e.customerPhone.toLowerCase().includes(query)
      );
    }

    return result;
  },

  async getEnquiryById(id: string): Promise<EnquiryRecord | null> {
    const db = requireDb();
    const snap = await db
      .collection(FIRESTORE_COLLECTIONS.enquiries)
      .doc(id)
      .get();
    if (!snap.exists) return null;
    return { id: snap.id, ...(snap.data() as Omit<EnquiryRecord, "id">) };
  },

  async getEnquiryByIdempotencyKey(key: string): Promise<EnquiryRecord | null> {
    const db = requireDb();
    const snap = await db
      .collection(FIRESTORE_COLLECTIONS.enquiries)
      .where("idempotencyKey", "==", key)
      .limit(1)
      .get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    return { id: doc.id, ...(doc.data() as Omit<EnquiryRecord, "id">) };
  },

  async createEnquiry(enquiry: EnquiryRecord): Promise<EnquiryRecord> {
    const db = requireDb();
    const existing = await this.getEnquiryByIdempotencyKey(
      enquiry.idempotencyKey
    );
    if (existing) {
      return existing;
    }

    const historyItem: StatusHistoryItem = {
      id: generateRecordId("hist"),
      enquiryId: enquiry.id,
      previousStatus: "None",
      newStatus: enquiry.status || "New",
      changedByEmail: "System / Online Visitor",
      note: "Initial booking request submitted online.",
      createdAt: new Date().toISOString(),
    };

    const batch = db.batch();
    batch.set(
      db.collection(FIRESTORE_COLLECTIONS.enquiries).doc(enquiry.id),
      enquiry
    );
    batch.set(
      db.collection(FIRESTORE_COLLECTIONS.statusHistory).doc(historyItem.id),
      historyItem
    );
    await batch.commit();

    return enquiry;
  },

  async updateEnquiryStatus(
    id: string,
    newStatus: EnquiryStatus,
    changedByEmail: string,
    note: string
  ): Promise<EnquiryRecord | null> {
    const db = requireDb();
    const ref = db.collection(FIRESTORE_COLLECTIONS.enquiries).doc(id);
    const snap = await ref.get();
    if (!snap.exists) return null;

    const current = { id: snap.id, ...(snap.data() as Omit<EnquiryRecord, "id">) };
    const nowIso = new Date().toISOString();
    const updated: EnquiryRecord = {
      ...current,
      status: newStatus,
      updatedAt: nowIso,
    };

    const historyItem: StatusHistoryItem = {
      id: generateRecordId("hist"),
      enquiryId: id,
      previousStatus: current.status,
      newStatus,
      changedByEmail,
      note,
      createdAt: nowIso,
    };

    const batch = db.batch();
    batch.set(ref, updated, { merge: true });
    batch.set(
      db.collection(FIRESTORE_COLLECTIONS.statusHistory).doc(historyItem.id),
      historyItem
    );
    await batch.commit();

    return updated;
  },

  async assignVehicleToEnquiry(
    id: string,
    vehicleId: string,
    vehicleName: string,
    changedByEmail: string,
    driverName?: string,
    driverPhone?: string,
    note?: string
  ): Promise<EnquiryRecord | null> {
    const db = requireDb();
    const ref = db.collection(FIRESTORE_COLLECTIONS.enquiries).doc(id);
    const snap = await ref.get();
    if (!snap.exists) return null;

    const current = { id: snap.id, ...(snap.data() as Omit<EnquiryRecord, "id">) };
    const nowIso = new Date().toISOString();
    const updated: EnquiryRecord = {
      ...current,
      assignedVehicleId: vehicleId,
      assignedVehicleName: vehicleName,
      ...(driverName !== undefined ? { driverName } : {}),
      ...(driverPhone !== undefined ? { driverPhone } : {}),
      updatedAt: nowIso,
    };

    const historyItem: StatusHistoryItem = {
      id: generateRecordId("hist"),
      enquiryId: id,
      previousStatus: current.status,
      newStatus: current.status,
      changedByEmail,
      note:
        note ||
        `Vehicle assigned: ${vehicleName}${driverName ? ` (Driver: ${driverName})` : ""}`,
      createdAt: nowIso,
    };

    const batch = db.batch();
    batch.set(ref, updated, { merge: true });
    batch.set(
      db.collection(FIRESTORE_COLLECTIONS.statusHistory).doc(historyItem.id),
      historyItem
    );
    await batch.commit();

    return updated;
  },

  async updateEnquiry(
    id: string,
    updates: Partial<EnquiryRecord>,
    changedByEmail?: string,
    auditNote?: string
  ): Promise<EnquiryRecord | null> {
    const db = requireDb();
    const ref = db.collection(FIRESTORE_COLLECTIONS.enquiries).doc(id);
    const snap = await ref.get();
    if (!snap.exists) return null;

    const current = { id: snap.id, ...(snap.data() as Omit<EnquiryRecord, "id">) };
    const nowIso = new Date().toISOString();
    const updated: EnquiryRecord = {
      ...current,
      ...updates,
      id,
      updatedAt: nowIso,
    };

    const batch = db.batch();
    batch.set(ref, updated, { merge: true });

    if (auditNote && changedByEmail) {
      const historyItem: StatusHistoryItem = {
        id: generateRecordId("hist"),
        enquiryId: id,
        previousStatus: current.status,
        newStatus: updated.status,
        changedByEmail,
        note: auditNote,
        createdAt: nowIso,
      };
      batch.set(
        db.collection(FIRESTORE_COLLECTIONS.statusHistory).doc(historyItem.id),
        historyItem
      );
    }

    await batch.commit();
    return updated;
  },

  async deleteEnquiry(id: string): Promise<boolean> {
    const db = requireDb();
    const ref = db.collection(FIRESTORE_COLLECTIONS.enquiries).doc(id);
    const snap = await ref.get();
    if (!snap.exists) return false;

    const [notesSnap, historySnap, notifsSnap] = await Promise.all([
      db
        .collection(FIRESTORE_COLLECTIONS.notes)
        .where("enquiryId", "==", id)
        .get(),
      db
        .collection(FIRESTORE_COLLECTIONS.statusHistory)
        .where("enquiryId", "==", id)
        .get(),
      db
        .collection(FIRESTORE_COLLECTIONS.notifications)
        .where("enquiryId", "==", id)
        .get(),
    ]);

    const refsToDelete = [
      ref,
      ...notesSnap.docs.map((d) => d.ref),
      ...historySnap.docs.map((d) => d.ref),
      ...notifsSnap.docs.map((d) => d.ref),
    ];

    // Commit in safe chunks below Firestore's 500-operation batch limit
    for (let i = 0; i < refsToDelete.length; i += 400) {
      const batch = db.batch();
      for (const docRef of refsToDelete.slice(i, i + 400)) {
        batch.delete(docRef);
      }
      await batch.commit();
    }

    return true;
  },

  // Notes
  async getNotesForEnquiry(enquiryId: string): Promise<EnquiryNoteItem[]> {
    const db = requireDb();
    const snap = await db
      .collection(FIRESTORE_COLLECTIONS.notes)
      .where("enquiryId", "==", enquiryId)
      .get();

    return snap.docs
      .map((doc) => ({ id: doc.id, ...(doc.data() as Omit<EnquiryNoteItem, "id">) }))
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  },

  async addNoteToEnquiry(
    enquiryId: string,
    authorEmail: string,
    body: string
  ): Promise<EnquiryNoteItem> {
    const db = requireDb();
    const note: EnquiryNoteItem = {
      id: generateRecordId("note"),
      enquiryId,
      authorEmail,
      body,
      createdAt: new Date().toISOString(),
    };
    await db.collection(FIRESTORE_COLLECTIONS.notes).doc(note.id).set(note);
    return note;
  },

  // Status History
  async getStatusHistoryForEnquiry(
    enquiryId: string
  ): Promise<StatusHistoryItem[]> {
    const db = requireDb();
    const snap = await db
      .collection(FIRESTORE_COLLECTIONS.statusHistory)
      .where("enquiryId", "==", enquiryId)
      .get();

    return snap.docs
      .map((doc) => ({
        id: doc.id,
        ...(doc.data() as Omit<StatusHistoryItem, "id">),
      }))
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  },

  // Notification Logs
  async getNotificationLogsForEnquiry(
    enquiryId: string
  ): Promise<NotificationLogItem[]> {
    const db = requireDb();
    const snap = await db
      .collection(FIRESTORE_COLLECTIONS.notifications)
      .where("enquiryId", "==", enquiryId)
      .get();

    return snap.docs
      .map((doc) => ({
        id: doc.id,
        ...(doc.data() as Omit<NotificationLogItem, "id">),
      }))
      .sort(
        (a, b) =>
          new Date(b.lastAttemptAt).getTime() -
          new Date(a.lastAttemptAt).getTime()
      );
  },

  async addNotificationLog(
    item: Omit<NotificationLogItem, "id">
  ): Promise<NotificationLogItem> {
    const db = requireDb();
    const record: NotificationLogItem = {
      id: generateRecordId("notif"),
      ...item,
    };
    await db
      .collection(FIRESTORE_COLLECTIONS.notifications)
      .doc(record.id)
      .set(record);
    return record;
  },

  // Invoices & Billing
  async getInvoices(filter?: InvoiceFilter): Promise<InvoiceRecord[]> {
    const db = requireDb();
    const snap = await db.collection(FIRESTORE_COLLECTIONS.invoices).get();

    let result = snap.docs
      .map((doc) => ({ id: doc.id, ...(doc.data() as Omit<InvoiceRecord, "id">) }))
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

    if (filter?.status && filter.status !== "all") {
      result = result.filter(
        (i) => i.status.toLowerCase() === filter.status?.toLowerCase()
      );
    }

    if (filter?.search) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (i) =>
          i.invoiceNumber.toLowerCase().includes(q) ||
          (i.referenceCode && i.referenceCode.toLowerCase().includes(q)) ||
          i.clientName.toLowerCase().includes(q) ||
          i.clientPhone.toLowerCase().includes(q) ||
          (i.clientEmail && i.clientEmail.toLowerCase().includes(q)) ||
          (i.clientCompany && i.clientCompany.toLowerCase().includes(q)) ||
          (i.vehicleName && i.vehicleName.toLowerCase().includes(q))
      );
    }

    return result;
  },

  async getInvoiceById(id: string): Promise<InvoiceRecord | null> {
    const db = requireDb();
    const snap = await db
      .collection(FIRESTORE_COLLECTIONS.invoices)
      .doc(id)
      .get();
    if (!snap.exists) return null;
    return { id: snap.id, ...(snap.data() as Omit<InvoiceRecord, "id">) };
  },

  async getInvoiceByNumber(invoiceNumber: string): Promise<InvoiceRecord | null> {
    const invoices = await this.getInvoices();
    return (
      invoices.find(
        (i) => i.invoiceNumber.toLowerCase() === invoiceNumber.toLowerCase()
      ) || null
    );
  },

  async getInvoiceByEnquiryId(enquiryId: string): Promise<InvoiceRecord | null> {
    const db = requireDb();
    const snap = await db
      .collection(FIRESTORE_COLLECTIONS.invoices)
      .where("enquiryId", "==", enquiryId)
      .limit(1)
      .get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    return { id: doc.id, ...(doc.data() as Omit<InvoiceRecord, "id">) };
  },

  async saveInvoice(invoice: InvoiceRecord): Promise<InvoiceRecord> {
    const db = requireDb();
    const toSave: InvoiceRecord = {
      ...invoice,
      updatedAt: new Date().toISOString(),
    };
    await db
      .collection(FIRESTORE_COLLECTIONS.invoices)
      .doc(invoice.id)
      .set(toSave, { merge: true });
    return toSave;
  },

  async updateInvoice(
    id: string,
    updates: Partial<InvoiceRecord>
  ): Promise<InvoiceRecord | null> {
    const db = requireDb();
    const ref = db.collection(FIRESTORE_COLLECTIONS.invoices).doc(id);
    const snap = await ref.get();
    if (!snap.exists) return null;

    const current = { id: snap.id, ...(snap.data() as Omit<InvoiceRecord, "id">) };
    const updated: InvoiceRecord = {
      ...current,
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };
    await ref.set(updated, { merge: true });
    return updated;
  },

  async deleteInvoice(id: string): Promise<boolean> {
    const db = requireDb();
    const ref = db.collection(FIRESTORE_COLLECTIONS.invoices).doc(id);
    const snap = await ref.get();
    if (!snap.exists) return false;
    await ref.delete();
    return true;
  },

  async generateInvoiceForEnquiry(
    enquiryId: string,
    authorEmail = "admin@travelrwanda.rw"
  ): Promise<InvoiceRecord | null> {
    const enquiry = await this.getEnquiryById(enquiryId);
    if (!enquiry) return null;

    const existing = await this.getInvoiceByEnquiryId(enquiryId);
    if (existing) return existing;

    const invoice = buildInvoiceFromEnquiry(enquiry, authorEmail);
    return this.saveInvoice(invoice);
  },

  // Admin Profiles
  async getAdminProfileByUid(uid: string): Promise<AdminProfile | null> {
    const db = requireDb();
    const snap = await db.collection(FIRESTORE_COLLECTIONS.admins).doc(uid).get();
    if (!snap.exists) return null;
    return { uid: snap.id, ...(snap.data() as Omit<AdminProfile, "uid">) };
  },

  async getAdminProfileByEmail(email: string): Promise<AdminProfile | null> {
    const db = requireDb();
    const normalized = email.trim().toLowerCase();
    const snap = await db
      .collection(FIRESTORE_COLLECTIONS.admins)
      .where("email", "==", normalized)
      .limit(1)
      .get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    return { uid: doc.id, ...(doc.data() as Omit<AdminProfile, "uid">) };
  },

  async upsertAdminProfile(profile: AdminProfile): Promise<AdminProfile> {
    const db = requireDb();
    const normalized: AdminProfile = {
      ...profile,
      email: profile.email.trim().toLowerCase(),
      updatedAt: new Date().toISOString(),
    };
    await db
      .collection(FIRESTORE_COLLECTIONS.admins)
      .doc(normalized.uid)
      .set(normalized, { merge: true });
    return normalized;
  },
};
