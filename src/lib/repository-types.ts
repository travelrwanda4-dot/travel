import {
  type AdminProfile,
  COMPANY_INVOICE_DETAILS,
  type Category,
  type EnquiryNoteItem,
  type EnquiryRecord,
  type EnquiryStatus,
  type InvoiceLineItem,
  type InvoiceRecord,
  type NotificationLogItem,
  SEED_VEHICLES,
  type ServiceItem,
  type SiteSettings,
  type StatusHistoryItem,
  type Vehicle,
} from "./seed-data";

export interface VehicleQueryOptions {
  onlyPublished?: boolean;
  categorySlug?: string;
  minCapacity?: number;
}

export interface EnquiryFilter {
  status?: string;
  search?: string;
}

export interface InvoiceFilter {
  status?: string;
  search?: string;
}

export interface DataRepository {
  // Settings
  getSettings(): Promise<SiteSettings>;
  updateSettings(newSettings: Partial<SiteSettings>): Promise<SiteSettings>;

  // Categories
  getCategories(): Promise<Category[]>;

  // Services
  getServices(onlyEnabled?: boolean): Promise<ServiceItem[]>;
  updateService(
    id: string,
    updates: Partial<ServiceItem>
  ): Promise<ServiceItem | null>;

  // Vehicles
  getVehicles(options?: VehicleQueryOptions): Promise<Vehicle[]>;
  getVehicleBySlug(slug: string): Promise<Vehicle | null>;
  getVehicleById(id: string): Promise<Vehicle | null>;
  saveVehicle(vehicle: Vehicle): Promise<Vehicle>;
  deleteVehicle(id: string): Promise<boolean>;

  // Enquiries
  getEnquiries(filter?: EnquiryFilter): Promise<EnquiryRecord[]>;
  getEnquiryById(id: string): Promise<EnquiryRecord | null>;
  getEnquiryByIdempotencyKey(key: string): Promise<EnquiryRecord | null>;
  createEnquiry(enquiry: EnquiryRecord): Promise<EnquiryRecord>;
  updateEnquiryStatus(
    id: string,
    newStatus: EnquiryStatus,
    changedByEmail: string,
    note: string
  ): Promise<EnquiryRecord | null>;
  assignVehicleToEnquiry(
    id: string,
    vehicleId: string,
    vehicleName: string,
    changedByEmail: string,
    driverName?: string,
    driverPhone?: string,
    note?: string
  ): Promise<EnquiryRecord | null>;
  updateEnquiry(
    id: string,
    updates: Partial<EnquiryRecord>,
    changedByEmail?: string,
    auditNote?: string
  ): Promise<EnquiryRecord | null>;
  deleteEnquiry(id: string): Promise<boolean>;

  // Notes
  getNotesForEnquiry(enquiryId: string): Promise<EnquiryNoteItem[]>;
  addNoteToEnquiry(
    enquiryId: string,
    authorEmail: string,
    body: string
  ): Promise<EnquiryNoteItem>;

  // Status History
  getStatusHistoryForEnquiry(enquiryId: string): Promise<StatusHistoryItem[]>;

  // Notification Logs
  getNotificationLogsForEnquiry(
    enquiryId: string
  ): Promise<NotificationLogItem[]>;
  addNotificationLog(
    item: Omit<NotificationLogItem, "id">
  ): Promise<NotificationLogItem>;

  // Invoices & Billing
  getInvoices(filter?: InvoiceFilter): Promise<InvoiceRecord[]>;
  getInvoiceById(id: string): Promise<InvoiceRecord | null>;
  getInvoiceByNumber(invoiceNumber: string): Promise<InvoiceRecord | null>;
  getInvoiceByEnquiryId(enquiryId: string): Promise<InvoiceRecord | null>;
  saveInvoice(invoice: InvoiceRecord): Promise<InvoiceRecord>;
  updateInvoice(
    id: string,
    updates: Partial<InvoiceRecord>
  ): Promise<InvoiceRecord | null>;
  deleteInvoice(id: string): Promise<boolean>;
  generateInvoiceForEnquiry(
    enquiryId: string,
    authorEmail?: string
  ): Promise<InvoiceRecord | null>;

  // Admin Profiles
  getAdminProfileByUid(uid: string): Promise<AdminProfile | null>;
  getAdminProfileByEmail(email: string): Promise<AdminProfile | null>;
  upsertAdminProfile(profile: AdminProfile): Promise<AdminProfile>;
}

const SEED_VEHICLE_ORDER = new Map(
  SEED_VEHICLES.map((v, idx) => [v.id, idx])
);

function getLeadingFleetPriority(vehicle: Vehicle): number {
  if (
    vehicle.id === "veh-toyota-coaster" ||
    /\bcoaster\b/i.test(vehicle.name) ||
    /coaster/i.test(vehicle.slug)
  ) {
    return 0;
  }
  if (
    vehicle.id === "veh-yutong-54-coach" ||
    /\byutong\b/i.test(vehicle.name) ||
    /yutong/i.test(vehicle.slug)
  ) {
    return 1;
  }
  return 2;
}

/**
 * Sorts vehicles consistently across Firestore and local JSON backends:
 * Coasters appear first and Yutong coaches appear second, followed by newly
 * added vehicles (newest `createdAt` first) and curated seed vehicles in their
 * display order.
 */
export function sortVehiclesForDisplay(vehicles: Vehicle[]): Vehicle[] {
  return [...vehicles].sort((a, b) => {
    const priorityDiff =
      getLeadingFleetPriority(a) - getLeadingFleetPriority(b);
    if (priorityDiff !== 0) return priorityDiff;

    const aSeedIdx = SEED_VEHICLE_ORDER.get(a.id);
    const bSeedIdx = SEED_VEHICLE_ORDER.get(b.id);
    const aIsNew = aSeedIdx === undefined;
    const bIsNew = bSeedIdx === undefined;

    if (aIsNew && !bIsNew) return -1;
    if (!aIsNew && bIsNew) return 1;

    if (aIsNew && bIsNew) {
      const aTime = a.createdAt ? Date.parse(a.createdAt) : 0;
      const bTime = b.createdAt ? Date.parse(b.createdAt) : 0;
      return bTime - aTime;
    }

    return (aSeedIdx ?? 0) - (bSeedIdx ?? 0);
  });
}

export function generateRecordId(prefix: string): string {
  const randomPart = Math.random().toString(36).substring(2, 8);
  return `${prefix}-${Date.now()}-${randomPart}`;
}

export function buildInvoiceFromEnquiry(
  enquiry: EnquiryRecord,
  authorEmail = "admin@travelrwanda.rw"
): InvoiceRecord {
  const todayStr = new Date().toISOString().slice(0, 10);
  const dateStamp = todayStr.replace(/-/g, "");
  const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  const invoiceNumber = `INV-${dateStamp}-${randomSuffix}`;

  let quantity = 1;
  if (enquiry.pickupDate && enquiry.returnDate) {
    const p = new Date(enquiry.pickupDate).getTime();
    const r = new Date(enquiry.returnDate).getTime();
    const diff = Math.ceil((r - p) / (1000 * 60 * 60 * 24));
    if (diff > 0) quantity = diff;
  }

  const unitPrice = enquiry.quotedPriceRwf
    ? Math.round(enquiry.quotedPriceRwf / quantity)
    : enquiry.serviceType === "airport-transfer"
      ? 40000
      : 85000;
  const subtotal = quantity * unitPrice;

  const serviceLabelMap: Record<string, string> = {
    "car-rental": "Car Rental",
    "airport-transfer": "Airport Transfers (KGL)",
    "wedding-event": "Weddings & Ceremonies",
    "group-transport": "Vans & Group Transport",
    "corporate-transport": "Corporate & Event Transport",
    "chauffeur-service": "Vetted Drivers & Chauffeur Service",
    apartments: "Furnished Apartments & Stays",
  };
  const serviceName =
    serviceLabelMap[enquiry.serviceType] ||
    enquiry.serviceType
      .replace(/-/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

  const isApartment = enquiry.serviceType === "apartments";

  const flightNumber =
    typeof enquiry.serviceSpecificData?.flightNumber === "string"
      ? enquiry.serviceSpecificData.flightNumber
      : null;
  const organizationName =
    typeof enquiry.serviceSpecificData?.organizationName === "string"
      ? enquiry.serviceSpecificData.organizationName
      : null;

  const items: InvoiceLineItem[] = [
    {
      id: `item-${Date.now()}-1`,
      description: isApartment
        ? `${serviceName} — Location: ${enquiry.pickupLocation}${
            enquiry.dropoffLocation ? ` (${enquiry.dropoffLocation})` : ""
          }${
            enquiry.assignedVehicleName
              ? ` [Vehicle: ${enquiry.assignedVehicleName}]`
              : ""
          }`
        : `${serviceName} - Route: ${enquiry.pickupLocation} to ${
            enquiry.dropoffLocation || "Kigali Destination"
          }${
            enquiry.assignedVehicleName
              ? ` [Vehicle: ${enquiry.assignedVehicleName}]`
              : ""
          }${flightNumber ? ` (Flight: ${flightNumber})` : ""}`,
      quantity,
      unitPriceRwf: unitPrice,
      totalRwf: subtotal,
    },
  ];

  const nowIso = new Date().toISOString();

  return {
    id: `inv-${Date.now()}-${randomSuffix.toLowerCase()}`,
    invoiceNumber,
    enquiryId: enquiry.id,
    referenceCode: enquiry.referenceCode,
    issueDate: todayStr,
    dueDate: enquiry.pickupDate || todayStr,
    status:
      enquiry.status === "Completed"
        ? "Paid"
        : enquiry.status === "Confirmed"
          ? "Issued"
          : "Draft",
    clientName: enquiry.customerName,
    clientCompany: organizationName,
    clientPhone: enquiry.customerPhone,
    clientEmail: enquiry.customerEmail,
    clientAddress: enquiry.pickupLocation,
    clientTin: null,
    serviceType: enquiry.serviceType,
    pickupLocation: enquiry.pickupLocation,
    dropoffLocation: enquiry.dropoffLocation || null,
    pickupDate: enquiry.pickupDate,
    pickupTime: enquiry.pickupTime,
    returnDate: enquiry.returnDate || null,
    returnTime: enquiry.returnTime || null,
    vehicleName: enquiry.assignedVehicleName || null,
    driverName: enquiry.driverName || null,
    driverPhone: enquiry.driverPhone || null,
    passengerCount: enquiry.passengerCount,
    flightNumber,
    items,
    subtotalRwf: subtotal,
    taxRatePercent: 0,
    taxAmountRwf: 0,
    discountRwf: 0,
    totalRwf: subtotal,
    currency: "RWF",
    bankName: COMPANY_INVOICE_DETAILS.bankName,
    bankAccountNumber: COMPANY_INVOICE_DETAILS.bankAccountNumber,
    bankAccountName: COMPANY_INVOICE_DETAILS.bankAccountName,
    momoMerchantCode: COMPANY_INVOICE_DETAILS.momoMerchantCode,
    paymentMethod: "MTN Mobile Money / Bank Transfer",
    paymentReference: enquiry.referenceCode,
    notes:
      enquiry.customerNotes ||
      "Official Transport Reservation Voucher & Tax Invoice. Thank you for choosing Travel Rwanda.",
    termsAndConditions: COMPANY_INVOICE_DETAILS.defaultTerms,
    issuedByEmail: authorEmail,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}
