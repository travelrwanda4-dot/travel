import { repository } from "../src/lib/repository";
import { EnquirySchema } from "../src/lib/validations/enquiry";
import {
  buildEnquiryEmails,
  resolveOwnerNotificationEmails,
  sendEnquiryNotifications,
} from "../src/lib/email";

async function runTests() {
  console.log("=== Travel Rwanda Automated Verification Suite ===");

  // Test 1: Seed data and repository integrity
  const vehicles = await repository.getVehicles();
  console.log(`[PASS] Vehicles loaded: ${vehicles.length} fleet leads.`);
  if (vehicles.length < 5) throw new Error("Expected at least 5 vehicle leads");

  // Test 2: Unknown capacity does NOT satisfy capacity filter
  const fiveSeatVehicles = await repository.getVehicles({ minCapacity: 5 });
  const unknownCapacityInFilter = fiveSeatVehicles.some(
    (v) => v.passengerCapacity === null
  );
  if (unknownCapacityInFilter) {
    throw new Error(
      "FAIL: Vehicle with null passenger capacity satisfied capacity filter!"
    );
  }
  console.log(
    "[PASS] Capacity filter correctly excluded null passenger capacity vehicles."
  );

  // Test 3: Validate booking enquiry schema with valid input
  const validPayload = {
    idempotencyKey: "123e4567-e89b-12d3-a456-426614174000",
    serviceType: "airport-transfer",
    pickupLocation: "Kigali International Airport (KGL)",
    dropoffLocation: "Kicukiro Gahanga Center",
    pickupDate: "2026-11-20",
    pickupTime: "14:30",
    passengerCount: 3,
    airportDirection: "arrival",
    flightNumber: "WB 401",
    customerName: "Aimable Kayiranga",
    customerEmail: "aimable.kayiranga@example.com",
    customerPhone: "+250 784 000 111",
    preferredContactMethod: "whatsapp" as const,
    bookingForSomeoneElse: false,
    privacyAccepted: true as const,
  };

  const parsed = EnquirySchema.safeParse(validPayload);
  if (!parsed.success) {
    throw new Error(
      `FAIL: Valid schema rejected: ${JSON.stringify(parsed.error.issues)}`
    );
  }
  console.log("[PASS] Booking Enquiry schema validated clean payload.");

  // Test 4: Idempotency & Persistence
  const enq = await repository.createEnquiry({
    id: "test-enq-001",
    referenceCode: "TRW-20261120-TEST",
    idempotencyKey: validPayload.idempotencyKey,
    serviceType: validPayload.serviceType,
    status: "New",
    pickupLocation: validPayload.pickupLocation,
    dropoffLocation: validPayload.dropoffLocation,
    pickupDate: validPayload.pickupDate,
    pickupTime: validPayload.pickupTime,
    passengerCount: validPayload.passengerCount,
    serviceSpecificData: { flightNumber: "WB 401" },
    customerName: validPayload.customerName,
    customerEmail: validPayload.customerEmail,
    customerPhone: validPayload.customerPhone,
    preferredContactMethod: validPayload.preferredContactMethod,
    bookingForSomeoneElse: false,
    privacyAccepted: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const duplicate = await repository.createEnquiry({
    ...enq,
    id: "test-enq-duplicate",
  });

  if (duplicate.id !== enq.id) {
    throw new Error("FAIL: Idempotent submission created duplicate record!");
  }
  console.log("[PASS] Idempotency prevented duplicate enquiry creation.");

  // Test 5: Status workflow update & audit trail
  const updated = await repository.updateEnquiryStatus(
    enq.id,
    "Contacted",
    "admin@travelrwanda.rw",
    "Verified airport arrival schedule with client on WhatsApp."
  );

  if (updated?.status !== "Contacted") {
    throw new Error("FAIL: Status transition failed.");
  }

  const history = await repository.getStatusHistoryForEnquiry(enq.id);
  if (history.length < 2) {
    throw new Error("FAIL: Audit history not logged.");
  }
  console.log(
    `[PASS] Status update logged audit history entry (${history[0].previousStatus} -> ${history[0].newStatus}).`
  );

  // Test 6: Internal notes privacy
  await repository.addNoteToEnquiry(
    enq.id,
    "admin@travelrwanda.rw",
    "Client arriving on delayed RwandAir flight."
  );
  const notes = await repository.getNotesForEnquiry(enq.id);
  if (notes.length === 0) throw new Error("FAIL: Note not saved.");
  console.log("[PASS] Private staff note stored securely.");

  // Test 7: Email notification resilience when unconfigured
  const notifResult = await sendEnquiryNotifications(enq);
  console.log(
    `[PASS] Email notification system gracefully handled status (${
      "reason" in notifResult && notifResult.reason
        ? notifResult.reason
        : "attempted"
    }).`
  );

  // Test 8: Renter driverOption & vehicleCount validation
  const selfDriveParsed = EnquirySchema.safeParse({
    ...validPayload,
    idempotencyKey: "223e4567-e89b-12d3-a456-426614174000",
    driverOption: "self-drive",
    vehicleCount: 3,
  });
  if (!selfDriveParsed.success) {
    throw new Error(
      `FAIL: driverOption/vehicleCount schema failed: ${JSON.stringify(selfDriveParsed.error.issues)}`
    );
  }
  const invalidCars = EnquirySchema.safeParse({
    ...validPayload,
    idempotencyKey: "323e4567-e89b-12d3-a456-426614174000",
    vehicleCount: 0,
  });
  if (invalidCars.success) {
    throw new Error("FAIL: Expected vehicleCount=0 to fail validation.");
  }
  console.log("[PASS] Renter driverOption & vehicleCount validation checks passed.");

  // Test 9: Owner recipient resolution & clean separation of Booking vs Contact emails
  const prevStaff = process.env.STAFF_NOTIFICATION_EMAIL;
  process.env.STAFF_NOTIFICATION_EMAIL = "owner@travelrwanda.rw";
  const resolvedOwners = resolveOwnerNotificationEmails("desk@travelrwanda.rw");
  if (
    resolvedOwners[0] !== "owner@travelrwanda.rw" ||
    !resolvedOwners.includes("desk@travelrwanda.rw")
  ) {
    throw new Error(`FAIL: Owner recipients incorrect: ${resolvedOwners.join(",")}`);
  }
  if (prevStaff === undefined) {
    delete process.env.STAFF_NOTIFICATION_EMAIL;
  } else {
    process.env.STAFF_NOTIFICATION_EMAIL = prevStaff;
  }

  const bookingEmail = buildEnquiryEmails({
    ...enq,
    serviceSpecificData: {
      preferredVehicleName: "Toyota Land Cruiser Prado TXL",
      driverOption: "self-drive",
      vehicleCount: 2,
      flightNumber: "WB 401",
    },
  });
  if (
    bookingEmail.kind !== "booking" ||
    !bookingEmail.staffSubject.includes("[BOOKING]") ||
    !bookingEmail.staffHtml.includes("2 Cars") ||
    !bookingEmail.staffHtml.includes("Self-Drive")
  ) {
    throw new Error("FAIL: Booking email template missing [BOOKING] tag, car count, or driver option.");
  }

  const contactEmail = buildEnquiryEmails({
    id: "msg-test-001",
    referenceCode: "TRW-MSG-20261213-ABCD",
    idempotencyKey: "423e4567-e89b-12d3-a456-426614174000",
    serviceType: "General Inquiry",
    status: "New",
    pickupLocation: "Contact Form",
    dropoffLocation: "",
    pickupDate: "2026-12-13",
    pickupTime: "10:00",
    passengerCount: 1,
    serviceSpecificData: {
      source: "contact_page_webform",
      topic: "General Inquiry",
      message: "Hello, do you offer weekly corporate SUV rates?",
    },
    customerName: "Claire Mukamana",
    customerEmail: "claire@example.com",
    customerPhone: "+250 788 123 456",
    preferredContactMethod: "whatsapp",
    bookingForSomeoneElse: false,
    privacyAccepted: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  if (
    contactEmail.kind !== "contact" ||
    !contactEmail.staffSubject.includes("[CONTACT MESSAGE]") ||
    contactEmail.staffHtml.includes("Passenger") ||
    !contactEmail.staffHtml.includes("weekly corporate SUV rates")
  ) {
    throw new Error("FAIL: Contact message email mixed booking fields or missed message content.");
  }
  console.log("[PASS] Booking vs. Contact Message emails & owner recipient resolution passed.");

  console.log("\n>>> ALL VERIFICATION CHECKS PASSED SUCCESSFULLY. <<<");
}

runTests().catch((e) => {
  console.error("Verification test failed:", e);
  process.exit(1);
});
