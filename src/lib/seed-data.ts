export interface Vehicle {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  categoryIds: string[];
  passengerCapacity: number | null; // NULL until owner verifies
  luggageCapacity: number | null; // NULL until owner verifies
  transmission: string | null; // e.g. "Automatic", NULL until verified
  fuelType: string | null; // NULL until verified
  dailyRateRwf: number | null; // NULL -> shows "Request a quote"
  suitableUses: string[];
  confirmedServices: string[];
  includedItems: string[];
  excludedItems: string[];
  primaryAssetSlot: string;
  imageUrl?: string | null; // Cloudinary secure_url or custom image URL
  cloudinaryPublicId?: string | null; // Cloudinary public_id for asset cleanup
  isPublished: boolean; // Default false for unverified leads
  isFeatured: boolean;
  isArchived: boolean;
  isDemoSample: boolean; // Flagged sample for demonstration
  createdAt?: string;
  updatedAt?: string;
}

export interface ServiceItem {
  id: string;
  slug: string;
  name: string;
  shortSummary: string;
  fullDescription: string;
  isEnabled: boolean;
  requiresOwnerConfirmation: boolean;
  sortOrder: number;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
}

export interface SiteSettings {
  brandName: string;
  brandDescriptor: string;
  brandTagline: string;
  corePromise: string;
  locationDisplay: string;
  phonePrimary: string;
  phoneSecondary: string;
  whatsappNumber: string;
  contactEmail: string; // Empty until owner verified
  policiesApproved: boolean; // Draft status indicator
  demoModeActive: boolean;
}

export type EnquiryStatus =
  | "New"
  | "Contacted"
  | "Quoted"
  | "Confirmed"
  | "Completed"
  | "Cancelled";

export const ENQUIRY_STATUSES: readonly EnquiryStatus[] = [
  "New",
  "Contacted",
  "Quoted",
  "Confirmed",
  "Completed",
  "Cancelled",
] as const;

export interface ServiceSpecificData {
  preferredVehicleSlug?: string | null;
  preferredVehicleName?: string | null;
  driverOption?: "with-driver" | "self-drive" | null;
  vehicleCount?: number | null;
  airportDirection?: "arrival" | "departure" | null;
  flightNumber?: string | null;
  flightDateTime?: string | null;
  eventDate?: string | null;
  venues?: string | null;
  approximateGuests?: number | null;
  requestedVehicleCategories?: string[];
  decorationRequested?: boolean;
  routeItinerarySummary?: string | null;
  luggageTransportNotes?: string | null;
  organizationName?: string | null;
  source?: string;
  topic?: string;
  message?: string;
  [key: string]: unknown;
}

export interface EnquiryRecord {
  id: string;
  referenceCode: string; // e.g. TRW-20261105-8F3K
  idempotencyKey: string;
  serviceType: string;
  status: EnquiryStatus;
  pickupLocation: string;
  dropoffLocation?: string;
  pickupDate: string;
  pickupTime: string;
  returnDate?: string | null;
  returnTime?: string | null;
  passengerCount: number;
  serviceSpecificData: ServiceSpecificData;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  preferredContactMethod: "whatsapp" | "phone" | "email";
  bookingForSomeoneElse: boolean;
  travellerName?: string | null;
  travellerPhone?: string | null;
  customerNotes?: string | null;
  privacyAccepted: boolean;
  createdAt: string; // ISO UTC
  updatedAt: string; // ISO UTC
  assignedVehicleId?: string | null;
  assignedVehicleName?: string | null;
  driverName?: string | null;
  driverPhone?: string | null;
  quotedPriceRwf?: number | null;
}

export interface AdminProfile {
  uid: string;
  email: string;
  displayName?: string | null;
  role: "admin" | "superadmin";
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StatusHistoryItem {
  id: string;
  enquiryId: string;
  previousStatus: string;
  newStatus: string;
  changedByEmail: string;
  note: string;
  createdAt: string;
}

export interface EnquiryNoteItem {
  id: string;
  enquiryId: string;
  authorEmail: string;
  body: string;
  createdAt: string;
}

export interface NotificationLogItem {
  id: string;
  enquiryId: string;
  recipientType: "staff" | "customer";
  recipientEmail: string;
  status: "sent" | "failed" | "unconfigured";
  errorMessage?: string;
  attemptCount: number;
  lastAttemptAt: string;
}

export function isContactMessageEnquiry(
  enquiry: Pick<EnquiryRecord, "referenceCode" | "serviceSpecificData">
): boolean {
  return (
    enquiry.serviceSpecificData?.source === "contact_page_webform" ||
    enquiry.referenceCode.startsWith("TRW-MSG-")
  );
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPriceRwf: number;
  totalRwf: number;
}

export type InvoiceStatus =
  | "Draft"
  | "Issued"
  | "Paid"
  | "Partially Paid"
  | "Overdue"
  | "Cancelled";

export const INVOICE_STATUSES: readonly InvoiceStatus[] = [
  "Draft",
  "Issued",
  "Paid",
  "Partially Paid",
  "Overdue",
  "Cancelled",
] as const;

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string; // e.g. INV-202611-0001
  enquiryId?: string | null;
  referenceCode?: string | null;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  status: InvoiceStatus;

  // Client Details
  clientName: string;
  clientCompany?: string | null;
  clientPhone: string;
  clientEmail?: string | null;
  clientAddress?: string | null;
  clientTin?: string | null;

  // Journey Logistics
  serviceType?: string | null;
  pickupLocation?: string | null;
  dropoffLocation?: string | null;
  pickupDate?: string | null;
  pickupTime?: string | null;
  returnDate?: string | null;
  returnTime?: string | null;
  vehicleName?: string | null;
  driverName?: string | null;
  driverPhone?: string | null;
  passengerCount?: number | null;
  flightNumber?: string | null;

  // Items & Pricing
  items: InvoiceLineItem[];
  subtotalRwf: number;
  taxRatePercent: number; // 0 or 18% Rwanda VAT
  taxAmountRwf: number;
  discountRwf: number;
  totalRwf: number;
  currency: "RWF" | "USD";

  // Official Payment Details
  paymentMethod?: string | null;
  paymentReference?: string | null;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankAccountName?: string | null;
  momoMerchantCode?: string | null;

  // Notes & Dispatcher
  notes?: string | null;
  termsAndConditions?: string | null;
  issuedByEmail: string;

  createdAt: string;
  updatedAt: string;
}

export const COMPANY_INVOICE_DETAILS = {
  name: "TRAVEL RWANDA TRANSPORT SERVICES",
  legalName: "Travel Rwanda Ltd",
  descriptor: "Licensed VIP Chauffeur, Airport Transfers & Fleet Hire",
  address: "Kicukiro, Gahanga Center, Kigali - Rwanda",
  tin: "120 488 950",
  phonePrimary: "+250 784 129 579",
  phoneSecondary: "+250 781 782 882",
  email: "info@travelrwanda.rw",
  website: "www.travelrwanda.rw",
  bankName: "Bank of Kigali (BK)",
  bankAccountName: "Travel Rwanda Ltd",
  bankAccountNumber: "00040-0698421-33",
  bankSwift: "BKIGRWRW",
  momoMerchantCode: "841295",
  momoDialCode: "*182*8*1*841295#",
  defaultTerms: "Payment terms: 50% deposit upon booking confirmation, balance upon vehicle dispatch or arrival. Rates include certified professional driver and comprehensive insurance. Fuel policy as specified per journey schedule.",
};

// Default Verified Settings
export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brandName: "Travel Rwanda",
  brandDescriptor: "Transport Services",
  brandTagline: "Travel with Comfort. Travel with Us!",
  corePromise: "Arrive with confidence. Travel in comfort.",
  locationDisplay: "Kicukiro, Gahanga Center, Rwanda",
  phonePrimary: "+250 784 129 579",
  phoneSecondary: "+250 781 782 882",
  whatsappNumber: "250784129579",
  contactEmail: "", // Explicitly unconfigured per instructions
  policiesApproved: false, // Flagged for owner approval
  demoModeActive: true, // For development and demonstration preview
};

// Seed Categories
export const SEED_CATEGORIES: Category[] = [
  {
    id: "cat-suv",
    slug: "premium-suvs",
    name: "Premium SUVs",
    description: "Spacious, high-clearance 4x4s and crossovers suitable for Kigali travel, VIP events, and scenic upcountry roads.",
    sortOrder: 1,
  },
  {
    id: "cat-electric",
    slug: "electric-hybrid",
    name: "Electric & Hybrid",
    description: "Next-generation electric, range-extended, and plug-in hybrid SUVs combining whisper-quiet refinement with range.",
    sortOrder: 2,
  },
  {
    id: "cat-executive",
    slug: "executive-sedans",
    name: "Executive Cars",
    description: "Comfortable, refined sedans tailored for business meetings, airport arrivals, and city navigation.",
    sortOrder: 3,
  },
  {
    id: "cat-van",
    slug: "vans-group",
    name: "Vans & Buses",
    description: "High-roof passenger vans, 28-seater Toyota Coaster minibuses, and 54-seater executive coaches for delegations, weddings, and large groups.",
    sortOrder: 4,
  },
  {
    id: "cat-wedding",
    slug: "wedding-fleet",
    name: "Wedding & VIP",
    description: "Flagship executive SUVs, sedans, and coordinated Coaster shuttles for Rwandan weddings, Gusaba, and summits.",
    sortOrder: 5,
  },
];

// Seed Services
export const SEED_SERVICES: ServiceItem[] = [
  {
    id: "srv-car-rental",
    slug: "car-rental",
    name: "Car Rental",
    shortSummary: "Flexible daily and multi-day vehicle rental with optional vetted local drivers across Rwanda.",
    fullDescription: "Reliable vehicle rental for personal, family, or business travel in Rwanda, available with thoroughly vetted, licensed local drivers. Clear agreements, verified maintenance, and dedicated local support throughout your journey.",
    isEnabled: true,
    requiresOwnerConfirmation: false,
    sortOrder: 1,
  },
  {
    id: "srv-airport-transfer",
    slug: "airport-transfer",
    name: "Airport Transfers",
    shortSummary: "Punctual Kigali International Airport (KGL) arrivals and departures.",
    fullDescription: "Arrive in Rwanda with peace of mind. We track your flight, assist with luggage, and ensure direct, comfortable transfer to your residence, hotel, or meeting in Kigali or upcountry.",
    isEnabled: true,
    requiresOwnerConfirmation: false,
    sortOrder: 2,
  },
  {
    id: "srv-wedding-event",
    slug: "wedding-event",
    name: "Weddings & Ceremonies",
    shortSummary: "Distinguished bridal convoys and guest transport for life’s important celebrations.",
    fullDescription: "Coordinated transport for traditional Gusaba, civil weddings, and receptions. Combine VIP bridal vehicles (V8, TXL, K5) with spacious coaster buses for family and wedding guests.",
    isEnabled: true,
    requiresOwnerConfirmation: false,
    sortOrder: 3,
  },
  {
    id: "srv-group-transport",
    slug: "group-transport",
    name: "Vans, Coasters & Group Transport",
    shortSummary: "Coordinated transport for delegations, diaspora family reunions, and organisations.",
    fullDescription: "Passenger vans (HiAce class, Starex) and Toyota Coaster minibuses equipped to transport groups, large luggage volumes, and organizational delegations across Rwanda.",
    isEnabled: true,
    requiresOwnerConfirmation: false,
    sortOrder: 4,
  },
  {
    id: "srv-corporate-transport",
    slug: "corporate-transport",
    name: "Corporate & Event Transport",
    shortSummary: "Professional ground logistics for conferences, NGOs, and visiting executives.",
    fullDescription: "Ground transport logistics for Kigali summits, NGO missions, and corporate events. Professional protocol, punctual scheduling, and dedicated coordinator support.",
    isEnabled: true,
    requiresOwnerConfirmation: false,
    sortOrder: 5,
  },
  {
    id: "srv-chauffeur-service",
    slug: "chauffeur-service",
    name: "Vetted Drivers & Chauffeur Service",
    shortSummary: "Background-checked, licensed local drivers for Kigali city rides and nationwide travel.",
    fullDescription: "Travel with complete peace of mind alongside our carefully vetted, licensed Rwandan drivers. Every driver is background-checked, fluent in local routes and protocol, punctual, and available with any fleet vehicle or as a dedicated chauffeur for business, family, and upcountry trips.",
    isEnabled: true,
    requiresOwnerConfirmation: false,
    sortOrder: 6,
  },
  {
    id: "srv-apartments",
    slug: "apartments",
    name: "Furnished Apartments & Stays",
    shortSummary: "Comfortable, fully furnished apartments in Kigali for short visits, business trips, and diaspora stays.",
    fullDescription: "Enjoy a peaceful home away from home in Kigali with our curated, fully furnished apartments. Ideal for visiting diaspora families, business travellers, and extended stays—complete with secure neighbourhoods, modern amenities, and seamless coordination with airport pickups and vetted drivers.",
    isEnabled: true,
    requiresOwnerConfirmation: false,
    sortOrder: 7,
  },
  // Unpublished until confirmed by owner
  {
    id: "srv-self-drive",
    slug: "self-drive",
    name: "Self-Drive Rental",
    shortSummary: "Unpublished — requires owner confirmation of insurance terms and driver requirements.",
    fullDescription: "Self-drive rental option. Kept unpublished until insurance policies, security deposits, and age requirements are verified by the business owner.",
    isEnabled: false,
    requiresOwnerConfirmation: true,
    sortOrder: 8,
  },
  {
    id: "srv-tours",
    slug: "regional-tours",
    name: "Scenic Regional Transport",
    shortSummary: "Unpublished — Travel Rwanda does not offer invented tour packages.",
    fullDescription: "Transport to regional destinations like Lake Kivu, Musanze, or Akagera. Kept unpublished until specific itineraries are confirmed by the owner.",
    isEnabled: false,
    requiresOwnerConfirmation: true,
    sortOrder: 9,
  },
];

// Seed Vehicles (Verified Real Fleet Photos)
export const SEED_VEHICLES: Vehicle[] = [
  {
    id: "veh-weeding",
    slug: "weeding",
    name: "Weeding",
    subtitle: "Decorated black Toyota Land Cruiser Prado bridal & ceremony convoy with floral ribbons",
    description: "Coordinated convoy of gloss-black Toyota Land Cruiser Prado SUVs dressed with fresh white floral arrangements and ceremonial ribbons for weddings, Gusaba ceremonies, and VIP bridal arrivals across Rwanda.",
    categoryIds: ["cat-wedding", "cat-suv"],
    passengerCapacity: 5,
    luggageCapacity: 4,
    transmission: "Automatic",
    fuelType: "Diesel / Petrol",
    dailyRateRwf: null,
    suitableUses: [
      "Traditional Gusaba & church wedding ceremonies",
      "Bridal & groom luxury convoy arrivals",
      "VIP wedding family & entourage transport",
    ],
    confirmedServices: ["wedding-event"],
    includedItems: [
      "Uniformed, vetted wedding chauffeur",
      "Coordinated convoy timing & venue protocol",
      "24/7 Kigali dispatch coordinator",
    ],
    excludedItems: ["Fuel", "Custom floral upgrades beyond standard ribboning"],
    primaryAssetSlot: "fleet-weeding",
    isPublished: true,
    isFeatured: false,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-toyota-coaster",
    slug: "toyota-coaster-bus",
    name: "Toyota Coaster Bus",
    subtitle: "Air-conditioned 28–30 seater executive minibus fleet for weddings, conferences & delegations",
    description: "Deployed individually or in matched multi-bus convoys, our white Toyota Coaster fleet offers overhead air conditioning, comfortable high-back seats, panoramic views, and spacious luggage storage for Kigali conferences, Gusaba guests, and large delegations.",
    categoryIds: ["cat-van", "cat-wedding"],
    passengerCapacity: 28,
    luggageCapacity: 15,
    transmission: "Manual",
    fuelType: "Diesel",
    dailyRateRwf: null,
    suitableUses: ["Wedding guest shuttles (Gusaba & reception)", "Summit & conference delegate shuttles", "Institutional & school excursions"],
    confirmedServices: ["wedding-event", "group-transport", "corporate-transport", "chauffeur-service"],
    includedItems: ["Full interior sanitization", "Synchronized route & venue timing dispatch"],
    excludedItems: ["Fuel", "Multi-day driver overnight stipend outside Kigali"],
    primaryAssetSlot: "fleet-coaster-main",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-yutong-54-coach",
    slug: "yutong-54-seater-executive-coach",
    name: "Yutong 54-Seater Executive Coach",
    subtitle: "Full-size 12-meter air-conditioned 54-seat touring coach for summits, weddings & large delegations",
    description: "Designed for large delegations, international conferences, wedding guest transfers, and institutional excursions across Rwanda, our branded 54-seater Yutong executive coach (ZK6122H9 touring class) delivers pneumatic air-suspension ride comfort, full roof-mounted climate control, 2+2 reclining high-back seats with seatbelts, overhead carry-on racks, and massive 8.5–10.5 m³ underfloor pass-through luggage bays.",
    categoryIds: ["cat-van", "cat-wedding"],
    passengerCapacity: 54,
    luggageCapacity: 45,
    transmission: "Manual (6-Speed Heavy-Duty)",
    fuelType: "Diesel (Turbo Intercooled Coach)",
    dailyRateRwf: null,
    suitableUses: [
      "International conferences & Kigali summit shuttles",
      "Large wedding & Gusaba guest transport",
      "Corporate retreats, churches & school excursions",
      "Cross-country group delegations across Rwanda",
    ],
    confirmedServices: ["group-transport", "corporate-transport", "wedding-event", "airport-transfer", "chauffeur-service"],
    includedItems: [
      "Full interior sanitization & high-capacity cabin AC check",
      "Dedicated group route timing & venue dispatch coordination",
      "Spacious underfloor pass-through luggage bays",
    ],
    excludedItems: [
      "Fuel",
      "Driver overnight allowance on multi-day upcountry trips",
    ],
    primaryAssetSlot: "fleet-yutong-54-coach",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-toyota-prius-v-hybrid",
    slug: "toyota-prius-v-hybrid",
    name: "Black Toyota Prius v Hybrid",
    subtitle: "Gloss black 1.8L eCVT hybrid MPV/wagon with 34.3 cu. ft. cargo space & quiet Kigali efficiency",
    description: "Finished in gloss black with 17-inch alloy wheels, the Toyota Prius v Hybrid pairs a 1.8L Atkinson-cycle petrol engine with an electric motor (134 hp combined) and smooth eCVT automatic transmission. Offering 5-passenger comfort, sliding and reclining 60/40 rear seats, and a generous 34.3 cu. ft. cargo bay (67.3 cu. ft. folded), it is ideal for Kigali airport pickups, eco-conscious business travel, and multi-day rentals.",
    categoryIds: ["cat-electric", "cat-executive"],
    passengerCapacity: 5,
    luggageCapacity: 4,
    transmission: "Automatic (eCVT Hybrid)",
    fuelType: "Petrol Hybrid (1.8L eCVT)",
    dailyRateRwf: null,
    suitableUses: [
      "Fuel-efficient Kigali corporate & NGO commutes",
      "Kigali International Airport (KGL) pickups with extra suitcases",
      "Quiet eco-friendly multi-day city & highway travel",
      "Family & diaspora Kigali mobility",
    ],
    confirmedServices: ["car-rental", "airport-transfer", "corporate-transport", "chauffeur-service"],
    includedItems: [
      "Full hybrid system & safety inspection",
      "Clean 5-seat cabin & automatic climate control",
      "24/7 Kigali WhatsApp dispatch coordinator",
    ],
    excludedItems: ["Fuel (documented initial handover reading)"],
    primaryAssetSlot: "fleet-prius-v-hybrid",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-toyota-corolla-silver",
    slug: "silver-toyota-corolla",
    name: "Silver Toyota Corolla",
    subtitle: "Dependable silver 5-seater sedan built for smooth Kigali errands, airport runs & provincial roads",
    description: "Finished in classic silver metallic with alloy wheels and fog lamps, the Toyota Corolla sedan delivers proven Toyota reliability, effortless maneuverability in Kigali traffic, and comfortable seating for 5 passengers. With a practical 437L trunk and smooth 1.5L/1.8L VVT-i petrol efficiency, it is an accessible, dependable choice for daily business travel, airport transfers, and solo or couple journeys across Rwanda.",
    categoryIds: ["cat-executive"],
    passengerCapacity: 5,
    luggageCapacity: 3,
    transmission: "Automatic",
    fuelType: "Petrol (VVT-i)",
    dailyRateRwf: null,
    suitableUses: [
      "Daily Kigali office commutes & personal errands",
      "Quick Kigali Airport (KGL) arrivals & departures",
      "Affordable multi-day car rental across Rwanda",
      "Solo, couple & small-family travel",
    ],
    confirmedServices: ["car-rental", "airport-transfer", "corporate-transport", "chauffeur-service"],
    includedItems: [
      "Pre-trip mechanical & brake safety inspection",
      "Clean air-conditioned 5-seat interior",
      "24/7 Kigali coordinator phone & WhatsApp line",
    ],
    excludedItems: ["Fuel"],
    primaryAssetSlot: "fleet-corolla-silver",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-land-cruiser-safari-78",
    slug: "toyota-land-cruiser-78-safari-4x4",
    name: "Toyota Land Cruiser 78 Safari 4x4",
    subtitle: "Olive-green extended pop-up roof tourist safari 4x4 built for Akagera, Nyungwe & Volcanoes game drives",
    description: "Custom-built for East African wildlife safaris and national park expeditions, our extended Toyota Land Cruiser 78 Safari 4x4 features a full hinged pop-up game-viewing roof for unobstructed 360° photography, raised snorkel intake, steel front bull bar with twin auxiliary spotlights, heavy-duty safari suspension, dual long-range fuel tanks (180L), and individual window seats for up to 7 tourists.",
    categoryIds: ["cat-suv"],
    passengerCapacity: 7,
    luggageCapacity: 6,
    transmission: "Manual (5-Speed 4x4 Low-Range)",
    fuelType: "Diesel (4.2L / 4.5L V8 4x4)",
    dailyRateRwf: null,
    suitableUses: [
      "Akagera National Park wildlife game drives",
      "Volcanoes & Nyungwe forest tourist expeditions",
      "Wildlife photography & documentary crews",
      "Cross-border East African overland safaris",
    ],
    confirmedServices: ["car-rental", "airport-transfer", "group-transport"],
    includedItems: [
      "Pop-up panoramic safari roof & window-seat layout",
      "Pre-safari 4x4 drivetrain, differential lock & tire check",
      "24/7 safari dispatch & upcountry roadside support",
    ],
    excludedItems: [
      "Fuel",
      "National park entry permits & guide fees",
    ],
    primaryAssetSlot: "fleet-safari-78",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-toyota-rav4-xle-hybrid",
    slug: "toyota-rav4-xle-hybrid",
    name: "Toyota RAV4 XLE Hybrid",
    subtitle: "Pearl White 2.5L AWD-i hybrid crossover blending Toyota reliability with whisper-quiet fuel economy",
    description: "Finished in Pearl White with roof rails and 17-inch alloy wheels, the Toyota RAV4 XLE Hybrid delivers 194 hp combined output from its 2.5L Atkinson-cycle petrol engine and dual electric motors paired with Electronic On-Demand All-Wheel Drive (AWD-i) and seamless eCVT transmission. Equipped with dual-zone climate control, Toyota Safety Sense, and a generous 35.6 cu. ft. cargo bay (70.6 cu. ft. folded), it excels on Kigali streets and Rwanda's winding highland roads.",
    categoryIds: ["cat-suv", "cat-electric"],
    passengerCapacity: 5,
    luggageCapacity: 4,
    transmission: "Automatic (eCVT AWD-i)",
    fuelType: "Petrol Hybrid (2.5L AWD-i)",
    dailyRateRwf: null,
    suitableUses: [
      "Eco-efficient Kigali corporate & NGO commutes",
      "Kigali Airport (KGL) pickups with suitcases",
      "Scenic Lake Kivu & Musanze road trips",
      "Reliable multi-day personal & diaspora rental",
    ],
    confirmedServices: ["car-rental", "airport-transfer", "corporate-transport"],
    includedItems: [
      "Full hybrid system & safety inspection",
      "Dual-zone cabin air conditioning & spotless interior",
      "24/7 Kigali coordinator WhatsApp line",
    ],
    excludedItems: ["Fuel (documented initial handover reading)"],
    primaryAssetSlot: "fleet-rav4-xle-hybrid",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-hyundai-starex-silver",
    slug: "hyundai-grand-starex-silver-van",
    name: "Hyundai Grand Starex Silver Van",
    subtitle: "Matched silver 9-seater touring vans with wide sliding doors & beige touring cabin for lodges and groups",
    description: "Finished in crisp metallic silver with wide dual sliding door access and plush beige reclining seating, our Hyundai Grand Starex (H-1) 2.5L CRDi turbo-diesel vans (up to 168 hp / 441 Nm) deliver effortless highway cruising and smooth hotel-to-lodge transfers. Generous headroom, rear cabin air vents, and abundant luggage space make them a favourite for tourist groups, volcano lodge transfers, and visiting diaspora families.",
    categoryIds: ["cat-van"],
    passengerCapacity: 9,
    luggageCapacity: 6,
    transmission: "Automatic (5-Speed)",
    fuelType: "Diesel (2.5L CRDi Turbo)",
    dailyRateRwf: null,
    suitableUses: [
      "Volcanoes & Lake Kivu luxury lodge group transfers",
      "Kigali International Airport (KGL) family pickups",
      "NGO, research & corporate project teams",
      "Multi-van coordinated touring convoys",
    ],
    confirmedServices: ["group-transport", "airport-transfer", "corporate-transport", "car-rental"],
    includedItems: [
      "Cleaned 9-seat beige cabin & multi-row AC check",
      "Dedicated group luggage & schedule dispatch",
      "24/7 nationwide support contact",
    ],
    excludedItems: [
      "Fuel",
      "Driver overnight allowance on multi-day upcountry trips",
    ],
    primaryAssetSlot: "fleet-starex-silver",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-mercedes-c-class",
    slug: "mercedes-benz-c-class-sedan",
    name: "Mercedes-Benz C-Class Executive Sedan",
    subtitle: "Gloss black AMG-styled executive sedan with vertical-slat grille for VIP Kigali arrivals & weddings",
    description: "Make a refined entrance across Kigali in our gloss black Mercedes-Benz C-Class (W205) featuring a bold vertical-slat grille, multi-spoke black alloy wheels, and a sculpted S-Class-inspired cabin. Powered by a responsive 2.0L turbocharged petrol engine paired with a smooth 9G-TRONIC automatic transmission and 455L boot capacity, it is tailor-made for business executives, diplomatic dinners, Kigali Convention Centre events, and stylish bridal arrivals.",
    categoryIds: ["cat-executive", "cat-wedding"],
    passengerCapacity: 5,
    luggageCapacity: 3,
    transmission: "Automatic (9G-TRONIC)",
    fuelType: "Petrol (2.0L Turbo)",
    dailyRateRwf: null,
    suitableUses: [
      "VIP Kigali Convention Centre & hotel transfers",
      "Luxury wedding & Gusaba bridal car hire",
      "Executive airport pickups (KGL)",
      "Corporate & diplomatic city meetings",
    ],
    confirmedServices: ["car-rental", "airport-transfer", "wedding-event", "corporate-transport"],
    includedItems: [
      "Showroom gloss-black exterior & leather interior prep",
      "Dual-zone automatic climate control",
      "Direct 24/7 VIP WhatsApp dispatch coordinator",
    ],
    excludedItems: [
      "Fuel",
      "Custom floral wedding ribbon dressing (optional)",
    ],
    primaryAssetSlot: "fleet-mercedes-c-class",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-dongfeng-vigo-ev",
    slug: "dongfeng-vigo-electric-suv",
    name: "Dongfeng Vigo Electric SUV",
    subtitle: "Zero-emission black all-electric SUV with signature LED light bar, 500L boot & 340+ km range",
    description: "Step into quiet modern mobility with the all-electric black Dongfeng Vigo (Nammi 06) crossover SUV. Built on Dongfeng's Quantum S3 EV platform with a 120–135 kW (up to 181 hp) electric motor and durable LFP battery (up to 340 km WLTP / 471 km CLTC range), it pairs bold vertical LED lighting and a minimalist twin-screen digital cockpit with a long 2,715 mm wheelbase and spacious 500L cargo bay for silent, zero-emission Kigali and lakeside travel.",
    categoryIds: ["cat-suv", "cat-electric"],
    passengerCapacity: 5,
    luggageCapacity: 4,
    transmission: "Single-Speed Automatic",
    fuelType: "100% Electric (EV · LFP Battery)",
    dailyRateRwf: null,
    suitableUses: [
      "Zero-emission Kigali executive & diplomatic commutes",
      "Whisper-quiet KGL Airport hotel transfers",
      "Eco-conscious corporate & summit mobility",
      "Scenic Kigali & Lake Kivu electric cruising",
    ],
    confirmedServices: ["car-rental", "airport-transfer", "corporate-transport"],
    includedItems: [
      "Delivered charged & showroom-detailed",
      "Dual-screen digital cabin & climate control",
      "24/7 EV dispatch & charging guidance support",
    ],
    excludedItems: ["Public charging beyond handover charge level"],
    primaryAssetSlot: "fleet-dongfeng-vigo-ev",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-prado-250",
    slug: "toyota-land-cruiser-prado-250",
    name: "Toyota Land Cruiser Prado 250",
    subtitle: "All-new gloss black J250 heritage 4x4 with 2.8L turbo-diesel, 8-speed automatic & 7-seat cabin",
    description: "The redesigned gloss black Toyota Land Cruiser Prado 250 Series blends iconic heritage block-letter grille styling and rectangular triple-beam LED headlights with next-generation TNGA-F refinement. Powered by the 2.8L D-4D turbo-diesel engine (204 hp, 500 Nm) and Direct Shift 8-speed automatic with full-time 4WD, Multi-Terrain Select, Crawl Control, and 3-row 7-seat flexibility, it commands both VIP Kigali boulevards and steep Virunga mountain passes.",
    categoryIds: ["cat-suv", "cat-wedding"],
    passengerCapacity: 7,
    luggageCapacity: 5,
    transmission: "Automatic (8-Speed Direct Shift 4WD)",
    fuelType: "Diesel (2.8L D-4D Turbo 4WD)",
    dailyRateRwf: null,
    suitableUses: [
      "Head-of-delegation & diplomatic VIP transport",
      "Modern flagship wedding & Gusaba convoys",
      "Volcanoes, Nyungwe & Akagera luxury travel",
      "Executive Kigali Airport (KGL) arrivals",
    ],
    confirmedServices: ["car-rental", "wedding-event", "corporate-transport", "airport-transfer"],
    includedItems: [
      "Showroom gloss-black detailing & interior sanitization",
      "Full-time 4WD & off-road electronics check",
      "Dedicated 24/7 executive dispatch coordinator",
    ],
    excludedItems: [
      "Fuel (supplied with documented initial reading)",
      "Chauffeur overnight allowance on multi-day provincial trips if selected",
    ],
    primaryAssetSlot: "fleet-prado-250",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-mercedes-v-class",
    slug: "mercedes-benz-v-class-vip",
    name: "Mercedes-Benz V-Class VIP Lounge",
    subtitle: "Ultra-luxury black Maybach-styled 7-seat VIP MPV with executive captain chairs & 9G-TRONIC comfort",
    description: "Engineered as a mobile executive boardroom, our gloss black Mercedes-Benz V-Class (W447) VIP Lounge pairs a commanding chrome vertical-slat Maybach-style grille and multi-spoke turbine alloys with a whisper-quiet 2.0L twin-turbo diesel powertrain (V250d/V300d, up to 237 hp / 500 Nm) and 9G-TRONIC automatic transmission. Inside, plush leather captain chairs, conference-style seating, multi-zone climate control, and over 1,030L of luggage capacity elevate diplomatic delegations, VIP airport arrivals, and bridal parties.",
    categoryIds: ["cat-van", "cat-wedding", "cat-executive"],
    passengerCapacity: 7,
    luggageCapacity: 6,
    transmission: "Automatic (9G-TRONIC)",
    fuelType: "Diesel (2.0L Twin-Turbo V250d/V300d)",
    dailyRateRwf: null,
    suitableUses: [
      "Heads-of-state, celebrity & diplomatic VIP delegations",
      "Luxury bridal family & VIP wedding lounge transport",
      "First-class Kigali Airport (KGL) private transfers",
      "Executive mobile meetings between Kigali venues",
    ],
    confirmedServices: ["corporate-transport", "airport-transfer", "wedding-event", "group-transport", "car-rental"],
    includedItems: [
      "Concierge-grade leather lounge preparation",
      "Multi-zone rear cabin climate & ambient lighting",
      "Dedicated VIP protocol dispatch coordinator",
    ],
    excludedItems: [
      "Fuel",
      "Multi-day driver overnight stipend outside Kigali",
    ],
    primaryAssetSlot: "fleet-mercedes-v-class",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-hyundai-starex-black-fleet",
    slug: "hyundai-grand-starex-black-fleet",
    name: "Hyundai Grand Starex Black Fleet",
    subtitle: "Coordinated fleet of gloss black 11-seater executive vans for hotel shuttles, summits & delegations",
    description: "Available individually or deployed together as a uniform gloss-black executive convoy, our Hyundai Grand Starex (2.5L CRDi turbo-diesel) fleet brings coordinated elegance to 5-star hotel arrivals, international conferences, and wedding guest shuttles in Kigali. Each spacious cabin seats up to 11 passengers across four rows with strong multi-row air conditioning, privacy-tinted windows, and generous suitcase capacity.",
    categoryIds: ["cat-van", "cat-wedding"],
    passengerCapacity: 11,
    luggageCapacity: 8,
    transmission: "Automatic (5-Speed)",
    fuelType: "Diesel (2.5L CRDi Turbo)",
    dailyRateRwf: null,
    suitableUses: [
      "Synchronized summit & conference hotel shuttles",
      "Matched black VIP wedding & Gusaba convoys",
      "Corporate & diplomatic delegation group transfers",
      "Large airport arrivals with multiple suitcases",
    ],
    confirmedServices: ["group-transport", "corporate-transport", "wedding-event", "airport-transfer"],
    includedItems: [
      "Uniform gloss-black fleet presentation & sanitization",
      "Synchronized multi-vehicle dispatch & timing coordination",
      "Experienced uniformed group transport support",
    ],
    excludedItems: [
      "Fuel",
      "Driver overnight allowance on multi-day upcountry trips",
    ],
    primaryAssetSlot: "fleet-starex-black-fleet",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-land-cruiser-300",
    slug: "toyota-land-cruiser-300-v8",
    name: "Toyota Land Cruiser 300 (V8)",
    subtitle: "Gloss black flagship executive 4x4 built for diplomatic VIP protocol, weddings & Rwanda-wide prestige",
    description: "Representing the pinnacle of Land Cruiser prestige in Rwanda, our gloss black Toyota Land Cruiser 300 combines commanding horizontal chrome presence, whisper-quiet twin-turbo power (up to 415 hp petrol / 306 hp 3.3L diesel), a 10-speed Direct Shift automatic transmission, and full-time 4WD with Multi-Terrain Select. Ideal for diplomatic delegations, Kigali summits, and luxury bridal convoys.",
    categoryIds: ["cat-suv", "cat-wedding"],
    passengerCapacity: 7,
    luggageCapacity: 5,
    transmission: "Automatic (10-Speed Direct Shift 4WD)",
    fuelType: "Diesel / Petrol (Twin-Turbo 4WD)",
    dailyRateRwf: null,
    suitableUses: [
      "Diplomatic, ministerial & executive VIP protocol",
      "Flagship luxury bridal & Gusaba lead vehicle",
      "Kigali International Airport (KGL) VIP arrivals",
      "Executive upcountry & national park travel",
    ],
    confirmedServices: ["car-rental", "wedding-event", "corporate-transport", "airport-transfer", "chauffeur-service"],
    includedItems: [
      "Showroom gloss-black exterior & leather cabin preparation",
      "Dedicated 24/7 VIP dispatch coordinator support",
      "Full-time 4WD mountain & highway readiness",
    ],
    excludedItems: [
      "Fuel (supplied with documented initial reading)",
      "Chauffeur accommodation on multi-day upcountry stays if selected",
    ],
    primaryAssetSlot: "fleet-land-cruiser-300",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-kia-sorento-xm",
    slug: "kia-sorento-xm-suv",
    name: "Kia Sorento (XM) SUV",
    subtitle: "Gloss black 7-seater monocoque crossover with roof rails, alloy wheels & 531L–2,052L cargo flexibility",
    description: "Finished in gloss black with silver roof rails and gunmetal alloy wheels, the Kia Sorento (XM) pairs smooth monocoque ride comfort with practical 7-seat versatility. Powered by a responsive 2.2L CRDi turbo-diesel or 2.4L/3.5L petrol powertrain with 6-speed Sportmatic automatic transmission, it offers 531L of luggage space behind the second row (expanding to 2,052L flat) for family arrivals, diaspora groups, and scenic provincial drives.",
    categoryIds: ["cat-suv"],
    passengerCapacity: 7,
    luggageCapacity: 4,
    transmission: "Automatic (6-Speed Sportmatic)",
    fuelType: "Diesel / Petrol",
    dailyRateRwf: null,
    suitableUses: [
      "Diaspora family arrivals & Kigali airport pickups",
      "Comfortable Kigali to Lake Kivu & Musanze road trips",
      "Business & NGO daily Kigali transport",
      "Flexible 5-to-7 passenger luggage configurations",
    ],
    confirmedServices: ["car-rental", "airport-transfer", "group-transport", "chauffeur-service"],
    includedItems: [
      "Full mechanical & safety inspection prior to handover",
      "Cleaned 3-row interior & cold cabin air conditioning",
      "24/7 Kigali dispatch support line",
    ],
    excludedItems: ["Fuel"],
    primaryAssetSlot: "fleet-kia-sorento-xm",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-toyota-hilux-4x4",
    slug: "toyota-hilux-double-cab-4x4",
    name: "Toyota Hilux Double Cab 4x4",
    subtitle: "Black 2.8L GD-6 turbo-diesel 4x4 pickup outfitted with ARB steel bull bar, LED spotlights & all-terrain tires",
    description: "Built for Rwanda's most demanding mountain roads, national parks, and field missions, this black Toyota Hilux Double Cab 4x4 combines Toyota's proven 2.8L GD-6 turbo-diesel engine (204 hp, 500 Nm torque) with an ARB heavy-duty front protection bumper, twin LED auxiliary spotlights, BFGoodrich All-Terrain T/A KO2 tires, and a versatile rear cargo bed for expedition gear.",
    categoryIds: ["cat-suv"],
    passengerCapacity: 5,
    luggageCapacity: 6,
    transmission: "Automatic (6-Speed 4x4 Low-Range)",
    fuelType: "Diesel (2.8L GD-6 Turbo 4x4)",
    dailyRateRwf: null,
    suitableUses: [
      "Akagera, Volcanoes & Nyungwe park expeditions",
      "NGO, engineering & upcountry field missions",
      "Heavy equipment & adventure luggage transport",
      "All-weather Rwandan highland travel",
    ],
    confirmedServices: ["car-rental", "airport-transfer", "corporate-transport", "chauffeur-service"],
    includedItems: [
      "Pre-trip 4x4 drivetrain & off-road safety inspection",
      "Heavy-duty ARB bull bar & all-terrain tire readiness",
      "24/7 dispatch & roadside assistance support",
    ],
    excludedItems: [
      "Fuel (supplied with documented initial reading)",
      "National park vehicle entry permits & multi-day driver allowance if selected",
    ],
    primaryAssetSlot: "fleet-hilux-4x4",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-kia-k5-hybrid",
    slug: "kia-k5-hybrid-executive-sedan",
    name: "Kia K5 Hybrid Executive Sedan",
    subtitle: "Pearl White & Gloss Black parallel-hybrid executive sedans delivering whisper-quiet Kigali comfort",
    description: "Available in Pearl White and Gloss Black, the Kia K5 (Optima) Hybrid pairs a 2.4L Theta II petrol engine with a lithium-polymer electric motor for a combined 199 hp and smooth 6-speed Sportmatic automatic driving. Featuring aerodynamic alloy wheels, dual-zone climate comfort, and refined cabin acoustics, it excels for Kigali airport transfers, corporate meetings, and eco-conscious executive travel.",
    categoryIds: ["cat-executive", "cat-electric", "cat-wedding"],
    passengerCapacity: 5,
    luggageCapacity: 3,
    transmission: "Automatic (6-Speed Hybrid)",
    fuelType: "Petrol Hybrid (2.4L + Electric)",
    dailyRateRwf: null,
    suitableUses: [
      "Kigali International Airport (KGL) executive pickups",
      "Corporate, diplomatic & NGO city meetings",
      "Fuel-efficient multi-day Kigali car rental",
      "Matched white & black bridal escort sedans",
    ],
    confirmedServices: ["car-rental", "airport-transfer", "corporate-transport", "wedding-event", "chauffeur-service"],
    includedItems: [
      "Spotless showroom cabin preparation",
      "Dual-zone automatic climate control",
      "24/7 WhatsApp dispatch coordinator support",
    ],
    excludedItems: ["Fuel (documented handover reading)"],
    primaryAssetSlot: "fleet-kia-k5-hybrid",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-hyundai-tucson-ix35",
    slug: "hyundai-tucson-ix35-suv",
    name: "Hyundai Tucson ix35 SUV",
    subtitle: "Silver metallic 5-seater crossover SUV with elevated clearance, roof rails & versatile 591L cargo space",
    description: "Finished in crisp silver metallic with alloy wheels, projector headlamps, and practical roof rails, the Hyundai Tucson (ix35) crossover balances nimble Kigali maneuverability with confident ground clearance for Rwanda's hills. Its comfortable 5-seat cabin and generous 591L trunk (expanding to 1,436L with 60:40 split-folding rear seats) make it an ideal everyday SUV for visitors, diaspora families, and business travellers.",
    categoryIds: ["cat-suv"],
    passengerCapacity: 5,
    luggageCapacity: 4,
    transmission: "Automatic (6-Speed Shiftronic)",
    fuelType: "Petrol / Diesel (2.0L)",
    dailyRateRwf: null,
    suitableUses: [
      "Daily Kigali business & family errands",
      "Kigali Airport (KGL) arrivals with suitcases",
      "Scenic weekend drives to Lake Kivu & Musanze",
      "Reliable multi-day personal & diaspora rental",
    ],
    confirmedServices: ["car-rental", "airport-transfer", "corporate-transport", "chauffeur-service"],
    includedItems: [
      "Full mechanical & brake safety inspection",
      "Cleaned 5-seat interior & cold air conditioning",
      "Dedicated 24/7 Kigali coordinator line",
    ],
    excludedItems: ["Fuel"],
    primaryAssetSlot: "fleet-hyundai-tucson-ix35",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-prado-txl",
    slug: "toyota-land-cruiser-prado-txl",
    name: "Toyota Land Cruiser Prado TXL",
    subtitle: "Gloss black executive 4x4 tailored for Kigali VIP travel, weddings & provincial routes",
    description: "Presented in gloss black showroom condition, the Land Cruiser Prado TXL pairs a distinctive vertical chrome grille, dual-zone climate comfort, three-row leather seating, and dependable full-time 4WD. A signature favourite for weddings, diplomats, and upcountry Rwanda journeys.",
    categoryIds: ["cat-suv", "cat-wedding"],
    passengerCapacity: 7,
    luggageCapacity: 4,
    transmission: "Automatic (6-Speed)",
    fuelType: "Diesel (2.8L D-4D 4WD)",
    dailyRateRwf: null,
    suitableUses: ["Executive city transport", "Wedding & Gusaba bridal convoys", "Scenic upcountry travel", "VIP Kigali Airport pickup"],
    confirmedServices: ["car-rental", "wedding-event", "airport-transfer", "corporate-transport", "chauffeur-service"],
    includedItems: ["Showroom exterior & interior preparation", "24/7 dispatch coordinator support", "Full-time 4WD mountain & highway readiness"],
    excludedItems: ["Fuel (supplied with documented initial reading)", "Chauffeur accommodation on multi-day upcountry stays if selected"],
    primaryAssetSlot: "fleet-txl-main",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-prado-safari",
    slug: "toyota-land-cruiser-prado-expedition",
    name: "Toyota Land Cruiser Prado 4x4 Expedition",
    subtitle: "Steel-bumper 4x4 expedition Land Cruiser built for national parks and steep terrain",
    description: "Specially outfitted with a heavy-duty ARB-style steel front protection bumper, integrated fog lights, roof rails, and rugged mud-terrain tires. Engineered to tackle Akagera tracks, Nyungwe Forest hills, and Volcanoes National Park roads with complete confidence.",
    categoryIds: ["cat-suv"],
    passengerCapacity: 7,
    luggageCapacity: 5,
    transmission: "Automatic (4x4 Low-Range)",
    fuelType: "Diesel (Turbo 4x4)",
    dailyRateRwf: null,
    suitableUses: ["Akagera, Volcanoes & Nyungwe park trips", "Field & NGO upcountry missions", "Group photography & expedition luggage"],
    confirmedServices: ["car-rental", "airport-transfer", "corporate-transport", "chauffeur-service"],
    includedItems: ["Pre-trip off-road safety inspection", "Heavy-duty tire & suspension prep", "24/7 roadside assistance line"],
    excludedItems: ["Fuel", "National park vehicle entry permits"],
    primaryAssetSlot: "fleet-prado-safari",
    isPublished: true,
    isFeatured: false,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-yangwang-u8",
    slug: "yangwang-u8-luxury-4x4",
    name: "Yangwang U8 Luxury 4x4",
    subtitle: "Ultra-luxury flagship range-extended electric 4x4 in Dragonstone Teal for VIP & bridal arrivals",
    description: "BYD's flagship ultra-luxury SUV delivers effortless silent torque via the e4 quad-motor independent wheel-drive system and DiSus-P intelligent hydraulic body control suspension. Pair signature Time-Space Portal LED prestige with 1,000 km combined EREV range for high-profile summits and VIP ceremonies.",
    categoryIds: ["cat-suv", "cat-electric", "cat-wedding"],
    passengerCapacity: 5,
    luggageCapacity: 4,
    transmission: "Automatic (e4 Quad-Motor Direct Drive)",
    fuelType: "Range-Extended Electric (EREV)",
    dailyRateRwf: null,
    suitableUses: ["Heads-of-state & diplomatic VIP protocol", "Signature luxury bridal lead vehicle", "High-profile executive summit arrivals"],
    confirmedServices: ["car-rental", "wedding-event", "corporate-transport", "airport-transfer", "chauffeur-service"],
    includedItems: ["Chauffeur-ready executive preparation", "Whisper-quiet cabin with executive climate control", "Dedicated concierge dispatch coordination"],
    excludedItems: ["Fuel / Charging for extended regional range", "Custom floral wedding ribbon dressing (optional)"],
    primaryAssetSlot: "fleet-yangwang-u8",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-byd-seal-u",
    slug: "byd-seal-u-executive-suv",
    name: "BYD Seal U Executive SUV",
    subtitle: "Quiet, spacious silver metallic Ocean-Series crossover built for Kigali comfort",
    description: "Clean modern aerodynamics paired with BYD Blade Battery refinement. Inside, passengers enjoy a flat rear cabin floor for generous legroom, vegan leather comfort, panoramic sunroof, and a practical 425L–1,440L cargo bay for airport suitcases and daily Kigali travel.",
    categoryIds: ["cat-suv", "cat-electric", "cat-executive"],
    passengerCapacity: 5,
    luggageCapacity: 4,
    transmission: "Single-Speed Automatic",
    fuelType: "Electric / Plug-in Hybrid (DM-i)",
    dailyRateRwf: null,
    suitableUses: ["Silent urban Kigali executive meetings", "Kigali Airport (KGL) arrivals & hotel transfers", "Eco-conscious corporate mobility"],
    confirmedServices: ["car-rental", "airport-transfer", "corporate-transport", "chauffeur-service"],
    includedItems: ["Full interior & exterior detailing", "Dual-zone cabin air conditioning", "24/7 dispatch line"],
    excludedItems: ["Charging / Fuel beyond handover level"],
    primaryAssetSlot: "fleet-byd-seal-u",
    isPublished: true,
    isFeatured: false,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-kia-k5",
    slug: "kia-k5-executive-sedan",
    name: "Kia K5 Executive Sedan",
    subtitle: "Sleek black 2025 fastback sedan with Star-Map LED styling for business & KGL transfers",
    description: "Sharp architectural proportions, signature Star-Map LED daytime lighting, acoustic cabin insulation, and a generous 15.6 cu. ft. trunk make the 2025 Kia K5 the premier choice for executives, solo travellers, couples, and bridal escort duties across Kigali.",
    categoryIds: ["cat-executive", "cat-wedding"],
    passengerCapacity: 5,
    luggageCapacity: 3,
    transmission: "Automatic (8-Speed)",
    fuelType: "Petrol",
    dailyRateRwf: null,
    suitableUses: ["Kigali corporate & ministry transfers", "Speedy KGL Airport pickups", "Groom & bridal party escort"],
    confirmedServices: ["car-rental", "airport-transfer", "corporate-transport", "wedding-event", "chauffeur-service"],
    includedItems: ["Spotless cabin sanitization", "Automatic climate control", "Direct WhatsApp dispatch coordinator"],
    excludedItems: ["Fuel"],
    primaryAssetSlot: "fleet-kia-k5-main",
    isPublished: true,
    isFeatured: true,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-kia-sorento-2025",
    slug: "kia-sorento-2025-executive",
    name: "Kia Sorento 2025 Executive",
    subtitle: "Updated slate-blue three-row executive SUV featuring Star-Map lighting & black alloy wheels",
    description: "Refreshed with bold vertical quad-LED headlights, amber T-bar daytime signatures, black alloy wheels, and a versatile three-row cabin with up to 2,085L expandable storage when rear seats fold. Built for visiting executives, weddings, and family comfort.",
    categoryIds: ["cat-suv", "cat-wedding"],
    passengerCapacity: 7,
    luggageCapacity: 4,
    transmission: "Automatic",
    fuelType: "Hybrid / Petrol",
    dailyRateRwf: null,
    suitableUses: ["Executive hotel & conference mobility", "Family arrivals with extra suitcases", "Modern wedding escort convoy"],
    confirmedServices: ["car-rental", "airport-transfer", "wedding-event", "corporate-transport", "chauffeur-service"],
    includedItems: ["Pre-dispatch mechanical inspection", "Clean three-row leather interior", "On-call Kigali assistance"],
    excludedItems: ["Fuel"],
    primaryAssetSlot: "fleet-kia-sorento-2025",
    isPublished: true,
    isFeatured: false,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-kia-sorento",
    slug: "kia-sorento",
    name: "Kia Sorento 7-Seater SUV",
    subtitle: "Pacific Blue three-row crossover balancing highway comfort with flexible family space",
    description: "Finished in Pacific Blue with signature tiger-nose grille detailing, the Kia Sorento seats up to 7 passengers smoothly with multi-zone cabin cooling and adaptable luggage space for diaspora families and small groups visiting Rwanda.",
    categoryIds: ["cat-suv"],
    passengerCapacity: 7,
    luggageCapacity: 3,
    transmission: "Automatic",
    fuelType: "Diesel / Petrol",
    dailyRateRwf: null,
    suitableUses: ["Visiting family & diaspora group rides", "Kigali to Lake Kivu highway comfort", "Airport transfers with family luggage"],
    confirmedServices: ["car-rental", "airport-transfer", "group-transport", "chauffeur-service"],
    includedItems: ["Routine mechanical servicing", "Clean cabin & cold AC check", "Direct coordinator phone line"],
    excludedItems: ["Fuel"],
    primaryAssetSlot: "fleet-sorento-main",
    isPublished: true,
    isFeatured: false,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-hyundai-tucson-horizon",
    slug: "hyundai-tucson-next-gen",
    name: "Hyundai Tucson Next-Gen",
    subtitle: "Architectural metallic-bronze crossover featuring full-width H-Edge LED lighting",
    description: "Showcasing Hyundai's sculpted Art of Steel design language with a wider stance, clamshell hood, indirect full-width horizontal LED bar, and expanded rear legroom and cargo volume for refined daily commuting and regional highway trips.",
    categoryIds: ["cat-suv", "cat-electric"],
    passengerCapacity: 5,
    luggageCapacity: 4,
    transmission: "Automatic",
    fuelType: "Hybrid / Electrified",
    dailyRateRwf: null,
    suitableUses: ["Modern urban business mobility", "Diplomatic & NGO Kigali commutes", "Weekend trips across Rwanda"],
    confirmedServices: ["car-rental", "airport-transfer", "corporate-transport", "chauffeur-service"],
    includedItems: ["Showroom preparation", "Digital driver assistance readiness", "24/7 dispatch helpline"],
    excludedItems: ["Fuel / Charging"],
    primaryAssetSlot: "fleet-tucson-horizon",
    isPublished: true,
    isFeatured: false,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-hyundai-tucson",
    slug: "hyundai-tucson",
    name: "Hyundai Tucson Plug-in Hybrid",
    subtitle: "Dark navy HTRAC AWD plug-in hybrid SUV combining quiet efficiency with confident grip",
    description: "Equipped with Hyundai HTRAC all-wheel drive and plug-in hybrid efficiency, the dark navy Tucson delivers smooth urban electric cruising, agile handling through Kigali's hills, parametric taillight styling, and generous suitcase capacity.",
    categoryIds: ["cat-suv", "cat-electric"],
    passengerCapacity: 5,
    luggageCapacity: 3,
    transmission: "Automatic (6-Speed HTRAC AWD)",
    fuelType: "Plug-in Hybrid (PHEV)",
    dailyRateRwf: null,
    suitableUses: ["Daily Kigali errands & office commutes", "Airport arrivals for couples & families", "Efficient provincial highway trips"],
    confirmedServices: ["car-rental", "airport-transfer", "chauffeur-service"],
    includedItems: ["Full servicing & brake check", "Interior air conditioning", "Dedicated support contact"],
    excludedItems: ["Fuel / Charging"],
    primaryAssetSlot: "fleet-tucson-main",
    isPublished: true,
    isFeatured: false,
    isArchived: false,
    isDemoSample: false,
  },
  {
    id: "veh-passenger-van-hiace",
    slug: "passenger-van-hiace-class",
    name: "Toyota HiAce Passenger Van",
    subtitle: "Silver H200 high-roof 14-seater commuter van engineered for group delegations",
    description: "Trusted across Rwanda and East Africa for unmatched stamina and spacious headroom. Features wide sliding door access, privacy-tinted panoramic windows, seating for 14 passengers, and dependable diesel endurance for delegations and family groups.",
    categoryIds: ["cat-van"],
    passengerCapacity: 14,
    luggageCapacity: 8,
    transmission: "Manual",
    fuelType: "Diesel",
    dailyRateRwf: null,
    suitableUses: ["Project teams & NGO field groups", "Airport group luggage transfers", "Upcountry church & family gatherings"],
    confirmedServices: ["group-transport", "wedding-event", "airport-transfer", "chauffeur-service"],
    includedItems: ["Cleaned 14-seat passenger cabin", "Experienced group dispatch coordination"],
    excludedItems: ["Fuel", "Driver overnight allowance on multi-day upcountry trips"],
    primaryAssetSlot: "fleet-hiace-main",
    isPublished: true,
    isFeatured: false,
    isArchived: false,
    isDemoSample: false,
  },
  // Archived legacy entries preserved only so historical enquiry IDs resolve safely
  {
    id: "veh-land-cruiser-v8",
    slug: "toyota-land-cruiser-v8",
    name: "Toyota Land Cruiser V8",
    subtitle: "Flagship prestige SUV for VIP arrivals and bridal convoys",
    description: "Legacy VIP Land Cruiser V8 record kept for existing enquiry compatibility.",
    categoryIds: ["cat-suv", "cat-wedding"],
    passengerCapacity: 7,
    luggageCapacity: 5,
    transmission: "Automatic",
    fuelType: "Petrol / Diesel",
    dailyRateRwf: null,
    suitableUses: ["VIP and delegation transport"],
    confirmedServices: ["car-rental", "wedding-event"],
    includedItems: ["Spotless vehicle preparation"],
    excludedItems: ["Fuel"],
    primaryAssetSlot: "fleet-v8-main",
    isPublished: false,
    isFeatured: false,
    isArchived: true,
    isDemoSample: true,
  },
  {
    id: "veh-hyundai-starex",
    slug: "hyundai-starex-passenger-van",
    name: "Hyundai Starex Passenger Van",
    subtitle: "Spacious passenger minivan for family groups",
    description: "Legacy passenger minivan record kept for existing enquiry compatibility.",
    categoryIds: ["cat-van"],
    passengerCapacity: 9,
    luggageCapacity: 6,
    transmission: "Automatic",
    fuelType: "Diesel",
    dailyRateRwf: null,
    suitableUses: ["Airport group arrivals"],
    confirmedServices: ["group-transport", "airport-transfer"],
    includedItems: ["Vehicle preparation"],
    excludedItems: ["Fuel"],
    primaryAssetSlot: "fleet-starex-main",
    isPublished: false,
    isFeatured: false,
    isArchived: true,
    isDemoSample: true,
  },
  {
    id: "veh-wedding-bridal-fleet",
    slug: "wedding-bridal-convoy-package",
    name: "Wedding & Bridal Convoy Package",
    subtitle: "Curated multi-vehicle combination tailored for ceremonies in Rwanda",
    description: "Legacy bridal package record kept for existing enquiry compatibility.",
    categoryIds: ["cat-wedding"],
    passengerCapacity: null,
    luggageCapacity: null,
    transmission: null,
    fuelType: null,
    dailyRateRwf: null,
    suitableUses: ["Traditional Gusaba ceremonies"],
    confirmedServices: ["wedding-event"],
    includedItems: ["Custom convoy coordination"],
    excludedItems: ["Custom flower arrangements"],
    primaryAssetSlot: "fleet-wedding-bridal",
    isPublished: false,
    isFeatured: false,
    isArchived: true,
    isDemoSample: true,
  },
];
