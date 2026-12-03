import { isFirebaseServerReady } from "./firebase/admin";
import { firestoreRepository } from "./firebase/firestore-repository";
import { localRepository } from "./local-repository";
import type { DataRepository } from "./repository-types";

export type ActiveDataBackend = "firebase" | "local";

export function getActiveDataBackend(): ActiveDataBackend {
  return isFirebaseServerReady() ? "firebase" : "local";
}

function getBackend(): DataRepository {
  return isFirebaseServerReady() ? firestoreRepository : localRepository;
}

/**
 * Unified async Data Access Layer.
 * Automatically uses Firebase Firestore when Firebase Admin credentials are
 * configured, and falls back to the local JSON store (`data/store.json`) for
 * offline development before credentials are provided.
 */
export const repository: DataRepository = {
  getSettings: () => getBackend().getSettings(),
  updateSettings: (newSettings) => getBackend().updateSettings(newSettings),
  getCategories: () => getBackend().getCategories(),
  getServices: (onlyEnabled = true) => getBackend().getServices(onlyEnabled),
  updateService: (id, updates) => getBackend().updateService(id, updates),
  getVehicles: (options) => getBackend().getVehicles(options),
  getVehicleBySlug: (slug) => getBackend().getVehicleBySlug(slug),
  getVehicleById: (id) => getBackend().getVehicleById(id),
  saveVehicle: (vehicle) => getBackend().saveVehicle(vehicle),
  deleteVehicle: (id) => getBackend().deleteVehicle(id),
  getEnquiries: (filter) => getBackend().getEnquiries(filter),
  getEnquiryById: (id) => getBackend().getEnquiryById(id),
  getEnquiryByIdempotencyKey: (key) =>
    getBackend().getEnquiryByIdempotencyKey(key),
  createEnquiry: (enquiry) => getBackend().createEnquiry(enquiry),
  updateEnquiryStatus: (id, newStatus, changedByEmail, note) =>
    getBackend().updateEnquiryStatus(id, newStatus, changedByEmail, note),
  assignVehicleToEnquiry: (
    id,
    vehicleId,
    vehicleName,
    changedByEmail,
    driverName,
    driverPhone,
    note
  ) =>
    getBackend().assignVehicleToEnquiry(
      id,
      vehicleId,
      vehicleName,
      changedByEmail,
      driverName,
      driverPhone,
      note
    ),
  updateEnquiry: (id, updates, changedByEmail, auditNote) =>
    getBackend().updateEnquiry(id, updates, changedByEmail, auditNote),
  deleteEnquiry: (id) => getBackend().deleteEnquiry(id),
  getNotesForEnquiry: (enquiryId) => getBackend().getNotesForEnquiry(enquiryId),
  addNoteToEnquiry: (enquiryId, authorEmail, body) =>
    getBackend().addNoteToEnquiry(enquiryId, authorEmail, body),
  getStatusHistoryForEnquiry: (enquiryId) =>
    getBackend().getStatusHistoryForEnquiry(enquiryId),
  getNotificationLogsForEnquiry: (enquiryId) =>
    getBackend().getNotificationLogsForEnquiry(enquiryId),
  addNotificationLog: (item) => getBackend().addNotificationLog(item),
  getInvoices: (filter) => getBackend().getInvoices(filter),
  getInvoiceById: (id) => getBackend().getInvoiceById(id),
  getInvoiceByNumber: (invoiceNumber) =>
    getBackend().getInvoiceByNumber(invoiceNumber),
  getInvoiceByEnquiryId: (enquiryId) =>
    getBackend().getInvoiceByEnquiryId(enquiryId),
  saveInvoice: (invoice) => getBackend().saveInvoice(invoice),
  updateInvoice: (id, updates) => getBackend().updateInvoice(id, updates),
  deleteInvoice: (id) => getBackend().deleteInvoice(id),
  generateInvoiceForEnquiry: (enquiryId, authorEmail) =>
    getBackend().generateInvoiceForEnquiry(enquiryId, authorEmail),
  getAdminProfileByUid: (uid) => getBackend().getAdminProfileByUid(uid),
  getAdminProfileByEmail: (email) => getBackend().getAdminProfileByEmail(email),
  upsertAdminProfile: (profile) => getBackend().upsertAdminProfile(profile),
};
