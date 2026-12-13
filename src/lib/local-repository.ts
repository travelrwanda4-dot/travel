import fs from "fs";
import path from "path";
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
} from "./seed-data";
import {
  type DataRepository,
  type EnquiryFilter,
  type InvoiceFilter,
  type VehicleQueryOptions,
  buildInvoiceFromEnquiry,
  generateRecordId,
  sortVehiclesForDisplay,
} from "./repository-types";

interface StoreData {
  settings: SiteSettings;
  categories: Category[];
  services: ServiceItem[];
  vehicles: Vehicle[];
  enquiries: EnquiryRecord[];
  statusHistory: StatusHistoryItem[];
  notes: EnquiryNoteItem[];
  notifications: NotificationLogItem[];
  invoices: InvoiceRecord[];
  admins: AdminProfile[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");

function getInitialData(): StoreData {
  return {
    settings: { ...DEFAULT_SITE_SETTINGS },
    categories: [...SEED_CATEGORIES],
    services: [...SEED_SERVICES],
    vehicles: [...SEED_VEHICLES],
    enquiries: [],
    statusHistory: [],
    notes: [],
    notifications: [],
    invoices: [],
    admins: [],
  };
}

function readStore(): StoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_FILE)) {
      const initial = getInitialData();
      fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), "utf-8");
      return initial;
    }
    const raw = fs.readFileSync(STORE_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    const existingServices = Array.isArray(parsed.services)
      ? parsed.services
      : [...SEED_SERVICES];
    const existingServiceIds = new Set(existingServices.map((s) => s.id));
    const mergedServices = [
      ...existingServices,
      ...SEED_SERVICES.filter((s) => !existingServiceIds.has(s.id)),
    ];
    return {
      settings: { ...DEFAULT_SITE_SETTINGS, ...(parsed.settings || {}) },
      categories: Array.isArray(parsed.categories)
        ? parsed.categories
        : [...SEED_CATEGORIES],
      services: mergedServices,
      vehicles: Array.isArray(parsed.vehicles)
        ? parsed.vehicles
        : [...SEED_VEHICLES],
      enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : [],
      statusHistory: Array.isArray(parsed.statusHistory)
        ? parsed.statusHistory
        : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : [],
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
      admins: Array.isArray(parsed.admins) ? parsed.admins : [],
    };
  } catch (error) {
    console.error("Error reading store file, falling back to memory seed:", error);
    return getInitialData();
  }
}

function writeStore(data: StoreData) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing store file:", error);
  }
}

export const localRepository: DataRepository = {
  // Settings
  async getSettings(): Promise<SiteSettings> {
    const data = readStore();
    return data.settings || DEFAULT_SITE_SETTINGS;
  },

  async updateSettings(newSettings: Partial<SiteSettings>): Promise<SiteSettings> {
    const data = readStore();
    data.settings = { ...data.settings, ...newSettings };
    writeStore(data);
    return data.settings;
  },

  // Categories
  async getCategories(): Promise<Category[]> {
    const data = readStore();
    return [...data.categories].sort((a, b) => a.sortOrder - b.sortOrder);
  },

  // Services
  async getServices(onlyEnabled = true): Promise<ServiceItem[]> {
    const data = readStore();
    const list = onlyEnabled
      ? data.services.filter((s) => s.isEnabled)
      : [...data.services];
    return list.sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async updateService(
    id: string,
    updates: Partial<ServiceItem>
  ): Promise<ServiceItem | null> {
    const data = readStore();
    const index = data.services.findIndex((s) => s.id === id);
    if (index === -1) return null;
    data.services[index] = { ...data.services[index], ...updates };
    writeStore(data);
    return data.services[index];
  },

  // Vehicles
  async getVehicles(options: VehicleQueryOptions = {}): Promise<Vehicle[]> {
    const data = readStore();
    let result = data.vehicles.filter((v) => !v.isArchived);

    if (options.onlyPublished) {
      result = result.filter((v) => v.isPublished);
    }

    if (options.categorySlug) {
      const category = data.categories.find((c) => c.slug === options.categorySlug);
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
    const data = readStore();
    return data.vehicles.find((v) => v.slug === slug && !v.isArchived) || null;
  },

  async getVehicleById(id: string): Promise<Vehicle | null> {
    const data = readStore();
    return data.vehicles.find((v) => v.id === id) || null;
  },

  async saveVehicle(vehicle: Vehicle): Promise<Vehicle> {
    const data = readStore();
    const index = data.vehicles.findIndex((v) => v.id === vehicle.id);
    if (index >= 0) {
      data.vehicles[index] = vehicle;
    } else {
      data.vehicles.push(vehicle);
    }
    writeStore(data);
    return vehicle;
  },

  async deleteVehicle(id: string): Promise<boolean> {
    const data = readStore();
    const index = data.vehicles.findIndex((v) => v.id === id);
    if (index === -1) return false;
    data.vehicles.splice(index, 1);
    writeStore(data);
    return true;
  },

  // Enquiries
  async getEnquiries(filter?: EnquiryFilter): Promise<EnquiryRecord[]> {
    const data = readStore();
    let result = [...data.enquiries].sort(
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
    const data = readStore();
    return data.enquiries.find((e) => e.id === id) || null;
  },

  async getEnquiryByIdempotencyKey(key: string): Promise<EnquiryRecord | null> {
    const data = readStore();
    return data.enquiries.find((e) => e.idempotencyKey === key) || null;
  },

  async createEnquiry(enquiry: EnquiryRecord): Promise<EnquiryRecord> {
    const data = readStore();
    const existing = data.enquiries.find(
      (e) => e.idempotencyKey === enquiry.idempotencyKey
    );
    if (existing) {
      return existing;
    }

    data.enquiries.push(enquiry);
    data.statusHistory.push({
      id: generateRecordId("hist"),
      enquiryId: enquiry.id,
      previousStatus: "None",
      newStatus: enquiry.status || "New",
      changedByEmail: "System / Online Visitor",
      note: "Initial booking request submitted online.",
      createdAt: new Date().toISOString(),
    });

    writeStore(data);
    return enquiry;
  },

  async updateEnquiryStatus(
    id: string,
    newStatus: EnquiryStatus,
    changedByEmail: string,
    note: string
  ): Promise<EnquiryRecord | null> {
    const data = readStore();
    const index = data.enquiries.findIndex((e) => e.id === id);
    if (index === -1) return null;

    const prev = data.enquiries[index].status;
    data.enquiries[index].status = newStatus;
    data.enquiries[index].updatedAt = new Date().toISOString();

    data.statusHistory.push({
      id: generateRecordId("hist"),
      enquiryId: id,
      previousStatus: prev,
      newStatus,
      changedByEmail,
      note,
      createdAt: new Date().toISOString(),
    });

    writeStore(data);
    return data.enquiries[index];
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
    const data = readStore();
    const index = data.enquiries.findIndex((e) => e.id === id);
    if (index === -1) return null;

    data.enquiries[index].assignedVehicleId = vehicleId;
    data.enquiries[index].assignedVehicleName = vehicleName;
    if (driverName !== undefined) data.enquiries[index].driverName = driverName;
    if (driverPhone !== undefined) data.enquiries[index].driverPhone = driverPhone;
    data.enquiries[index].updatedAt = new Date().toISOString();

    data.statusHistory.push({
      id: generateRecordId("hist"),
      enquiryId: id,
      previousStatus: data.enquiries[index].status,
      newStatus: data.enquiries[index].status,
      changedByEmail,
      note:
        note ||
        `Vehicle assigned: ${vehicleName}${driverName ? ` (Driver: ${driverName})` : ""}`,
      createdAt: new Date().toISOString(),
    });

    writeStore(data);
    return data.enquiries[index];
  },

  async updateEnquiry(
    id: string,
    updates: Partial<EnquiryRecord>,
    changedByEmail?: string,
    auditNote?: string
  ): Promise<EnquiryRecord | null> {
    const data = readStore();
    const index = data.enquiries.findIndex((e) => e.id === id);
    if (index === -1) return null;

    const prevStatus = data.enquiries[index].status;
    data.enquiries[index] = {
      ...data.enquiries[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (auditNote && changedByEmail) {
      data.statusHistory.push({
        id: generateRecordId("hist"),
        enquiryId: id,
        previousStatus: prevStatus,
        newStatus: data.enquiries[index].status,
        changedByEmail,
        note: auditNote,
        createdAt: new Date().toISOString(),
      });
    }

    writeStore(data);
    return data.enquiries[index];
  },

  async deleteEnquiry(id: string): Promise<boolean> {
    const data = readStore();
    const index = data.enquiries.findIndex((e) => e.id === id);
    if (index === -1) return false;

    data.enquiries.splice(index, 1);
    data.notes = data.notes.filter((n) => n.enquiryId !== id);
    data.statusHistory = data.statusHistory.filter((h) => h.enquiryId !== id);
    data.notifications = data.notifications.filter((n) => n.enquiryId !== id);

    writeStore(data);
    return true;
  },

  // Notes
  async getNotesForEnquiry(enquiryId: string): Promise<EnquiryNoteItem[]> {
    const data = readStore();
    return data.notes
      .filter((n) => n.enquiryId === enquiryId)
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  },

  async addNoteToEnquiry(
    enquiryId: string,
    authorEmail: string,
    body: string
  ): Promise<EnquiryNoteItem> {
    const data = readStore();
    const note: EnquiryNoteItem = {
      id: generateRecordId("note"),
      enquiryId,
      authorEmail,
      body,
      createdAt: new Date().toISOString(),
    };
    data.notes.push(note);
    writeStore(data);
    return note;
  },

  // Status History
  async getStatusHistoryForEnquiry(
    enquiryId: string
  ): Promise<StatusHistoryItem[]> {
    const data = readStore();
    return data.statusHistory
      .filter((h) => h.enquiryId === enquiryId)
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  },

  // Notification Logs
  async getNotificationLogsForEnquiry(
    enquiryId: string
  ): Promise<NotificationLogItem[]> {
    const data = readStore();
    return data.notifications
      .filter((n) => n.enquiryId === enquiryId)
      .sort(
        (a, b) =>
          new Date(b.lastAttemptAt).getTime() -
          new Date(a.lastAttemptAt).getTime()
      );
  },

  async addNotificationLog(
    item: Omit<NotificationLogItem, "id">
  ): Promise<NotificationLogItem> {
    const data = readStore();
    const record: NotificationLogItem = {
      id: generateRecordId("notif"),
      ...item,
    };
    data.notifications.push(record);
    writeStore(data);
    return record;
  },

  // Invoices & Billing
  async getInvoices(filter?: InvoiceFilter): Promise<InvoiceRecord[]> {
    const data = readStore();
    let result = [...data.invoices].sort(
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
    const data = readStore();
    return data.invoices.find((i) => i.id === id) || null;
  },

  async getInvoiceByNumber(invoiceNumber: string): Promise<InvoiceRecord | null> {
    const data = readStore();
    return (
      data.invoices.find(
        (i) => i.invoiceNumber.toLowerCase() === invoiceNumber.toLowerCase()
      ) || null
    );
  },

  async getInvoiceByEnquiryId(enquiryId: string): Promise<InvoiceRecord | null> {
    const data = readStore();
    return data.invoices.find((i) => i.enquiryId === enquiryId) || null;
  },

  async saveInvoice(invoice: InvoiceRecord): Promise<InvoiceRecord> {
    const data = readStore();
    const index = data.invoices.findIndex((i) => i.id === invoice.id);
    if (index >= 0) {
      data.invoices[index] = { ...invoice, updatedAt: new Date().toISOString() };
      writeStore(data);
      return data.invoices[index];
    }
    data.invoices.push(invoice);
    writeStore(data);
    return invoice;
  },

  async updateInvoice(
    id: string,
    updates: Partial<InvoiceRecord>
  ): Promise<InvoiceRecord | null> {
    const data = readStore();
    const index = data.invoices.findIndex((i) => i.id === id);
    if (index === -1) return null;

    data.invoices[index] = {
      ...data.invoices[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    writeStore(data);
    return data.invoices[index];
  },

  async deleteInvoice(id: string): Promise<boolean> {
    const data = readStore();
    const index = data.invoices.findIndex((i) => i.id === id);
    if (index === -1) return false;

    data.invoices.splice(index, 1);
    writeStore(data);
    return true;
  },

  async generateInvoiceForEnquiry(
    enquiryId: string,
    authorEmail = "admin@travelrwanda.rw"
  ): Promise<InvoiceRecord | null> {
    const data = readStore();
    const enquiry = data.enquiries.find((e) => e.id === enquiryId);
    if (!enquiry) return null;

    const existing = data.invoices.find((i) => i.enquiryId === enquiryId);
    if (existing) return existing;

    const invoice = buildInvoiceFromEnquiry(enquiry, authorEmail);
    data.invoices.push(invoice);
    writeStore(data);
    return invoice;
  },

  // Admin Profiles
  async getAdminProfileByUid(uid: string): Promise<AdminProfile | null> {
    const data = readStore();
    return data.admins.find((a) => a.uid === uid) || null;
  },

  async getAdminProfileByEmail(email: string): Promise<AdminProfile | null> {
    const normalized = email.trim().toLowerCase();
    const data = readStore();
    return (
      data.admins.find((a) => a.email.trim().toLowerCase() === normalized) ||
      null
    );
  },

  async upsertAdminProfile(profile: AdminProfile): Promise<AdminProfile> {
    const data = readStore();
    const index = data.admins.findIndex((a) => a.uid === profile.uid);
    if (index >= 0) {
      data.admins[index] = { ...profile, updatedAt: new Date().toISOString() };
      writeStore(data);
      return data.admins[index];
    }
    data.admins.push(profile);
    writeStore(data);
    return profile;
  },
};
