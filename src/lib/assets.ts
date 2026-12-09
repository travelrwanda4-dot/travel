export interface AssetSlot {
  id: string;
  title: string;
  publicPath: string;
  aspectRatio: "16/9" | "16/10" | "4/3" | "3/2" | "1/1" | "auto";
  recommendedSize: string;
  alt: string;
  category: "brand" | "hero" | "editorial" | "fleet" | "services";
  description: string;
  imagePresentation?: "cover" | "contain-blur";
  imagePosition?: string;
}

export const ASSET_SLOTS: Record<string, AssetSlot> = {
  // Brand
  "brand-logo": {
    id: "brand-logo",
    title: "Brand Official Logo",
    publicPath: "/logo.png",
    aspectRatio: "1/1",
    recommendedSize: "512x512px (PNG)",
    alt: "Travel Rwanda — Transport Services",
    category: "brand",
    description: "Official company logo.",
  },

  // Hero
  "hero-primary-vehicle": {
    id: "hero-primary-vehicle",
    title: "Hero Vehicle Subject",
    publicPath: "/1p.png",
    aspectRatio: "4/3",
    recommendedSize: "1600x1200px (4:3)",
    alt: "Travel Rwanda premium transport vehicle in Rwanda",
    category: "hero",
    description: "Flagship vehicle against an authentic Rwanda backdrop (e.g. Kigali or lush scenic hills).",
  },

  // Editorial
  "editorial-diaspora": {
    id: "editorial-diaspora",
    title: "Diaspora Arrival & Family Travel",
    publicPath: "/dia.png",
    aspectRatio: "4/3",
    recommendedSize: "1408x1117px (5:4)",
    alt: "Travel Rwanda uniformed chauffeur welcoming arriving diaspora guests and travelers with luggage beside executive shuttle and SUV",
    category: "editorial",
    description: "Evokes the feeling of arriving home to Rwanda with arranged family and airport transport.",
  },
  "editorial-weddings": {
    id: "editorial-weddings",
    title: "Weddings & Ceremonies Convoy",
    publicPath: "/images/fleet/prado-txl.png",
    aspectRatio: "3/2",
    recommendedSize: "1500x1000px (3:2)",
    alt: "Wedding transport convoy in Rwanda",
    category: "editorial",
    description: "Bridal vehicle or decorated convoy for traditional Gusaba or wedding celebrations.",
  },
  "editorial-airport": {
    id: "editorial-airport",
    title: "Kigali International Airport Transfer",
    publicPath: "/key.png",
    aspectRatio: "16/10",
    recommendedSize: "1600x1000px (16:10)",
    alt: "Kigali International Airport (KGL) transport greeting",
    category: "editorial",
    description: "Warm, professional airport greeting and transfer coordination.",
  },
  "editorial-about": {
    id: "editorial-about",
    title: "Travel Rwanda Operations & Team",
    publicPath: "/manyp.png",
    aspectRatio: "4/3",
    recommendedSize: "1400x1050px (4:3)",
    alt: "Travel Rwanda transport fleet operations in Kicukiro, Gahanga",
    category: "editorial",
    description: "Depicting Travel Rwanda operations based at Gahanga Center, Kicukiro.",
  },

  // Services
  "service-car-rental": {
    id: "service-car-rental",
    title: "Car Rental",
    publicPath: "/key.png",
    aspectRatio: "16/10",
    recommendedSize: "1254x1254px",
    alt: "Car rental key handover in front of a luxury SUV",
    category: "services",
    description: "Primary card image for Car Rental service.",
  },
  "service-airport-transfer": {
    id: "service-airport-transfer",
    title: "Airport Transfers",
    publicPath: "/airport.png",
    aspectRatio: "16/10",
    recommendedSize: "1600x900px",
    alt: "Executive vehicle at airport tarmac for Kigali International Airport transfer",
    category: "services",
    description: "Primary card image for Airport Transfers service.",
  },
  "service-wedding-event": {
    id: "service-wedding-event",
    title: "Weddings & Ceremonies",
    publicPath: "/manyp.png",
    aspectRatio: "16/10",
    recommendedSize: "1920x1080px",
    alt: "Luxury vehicle convoy lineup for weddings and ceremonies",
    category: "services",
    description: "Primary card image for Weddings & Ceremonies service.",
  },
  "service-group-transport": {
    id: "service-group-transport",
    title: "Vans, Coasters & Group Transport",
    publicPath: "/hiace.png",
    aspectRatio: "16/10",
    recommendedSize: "1366x890px",
    alt: "Silver Toyota HiAce passenger van for group transport",
    category: "services",
    description: "Primary card image for Vans & Group Transport service.",
  },
  "service-corporate-transport": {
    id: "service-corporate-transport",
    title: "Corporate & Event Transport",
    publicPath: "/coasters.png",
    aspectRatio: "16/10",
    recommendedSize: "1460x1078px",
    alt: "Fleet of white Toyota Coaster buses for corporate and summit logistics",
    category: "services",
    description: "Primary card image for Corporate & Event Transport service.",
  },

  // Fleet Leads (Verified Real Fleet Photos)
  "fleet-hilux-4x4": {
    id: "fleet-hilux-4x4",
    title: "Toyota Hilux Double Cab 4x4",
    publicPath: "/images/fleet/toyota-hilux-4x4.jpg",
    aspectRatio: "1/1",
    recommendedSize: "1600x1600px (1:1)",
    alt: "Black Toyota Hilux Double Cab 4x4 with ARB steel bull bar and all-terrain tires on a scenic Rwandan mountain road",
    category: "fleet",
    description: "Main exterior photo of black Toyota Hilux Double Cab 4x4 expedition pickup in Rwanda.",
    imagePresentation: "cover",
    imagePosition: "object-[50%_72%]",
  },
  "fleet-yutong-54-coach": {
    id: "fleet-yutong-54-coach",
    title: "Yutong 54-Seater Executive Coach",
    publicPath: "/images/fleet/yutong-54-seater-coach.jpg",
    aspectRatio: "1/1",
    recommendedSize: "1254x1254px (1:1)",
    alt: "White TravelRwanda 54-seater Yutong executive touring coach bus ready for group dispatch",
    category: "fleet",
    description: "Main exterior photo of Travel Rwanda 54-seater Yutong executive coach bus.",
    imagePresentation: "contain-blur",
  },
  "fleet-kia-k5-hybrid": {
    id: "fleet-kia-k5-hybrid",
    title: "Kia K5 Hybrid Executive Sedan",
    publicPath: "/images/fleet/kia-k5-hybrid.jpg",
    aspectRatio: "1/1",
    recommendedSize: "1080x1080px (1:1)",
    alt: "Pearl White and Gloss Black TravelRwanda Kia K5 Hybrid executive sedans",
    category: "fleet",
    description: "Main exterior showcase of Pearl White and Gloss Black Kia K5 Hybrid sedans.",
    imagePresentation: "contain-blur",
  },
  "fleet-hyundai-tucson-ix35": {
    id: "fleet-hyundai-tucson-ix35",
    title: "Hyundai Tucson ix35 SUV",
    publicPath: "/images/fleet/hyundai-tucson-ix35.jpg",
    aspectRatio: "1/1",
    recommendedSize: "1080x1080px (1:1)",
    alt: "Silver metallic Hyundai Tucson ix35 SUV front and side profile views in Kigali",
    category: "fleet",
    description: "Main exterior front and side showcase of silver Hyundai Tucson ix35 SUV.",
    imagePresentation: "contain-blur",
  },
  "fleet-txl-main": {
    id: "fleet-txl-main",
    title: "Toyota Land Cruiser Prado TXL",
    publicPath: "/images/fleet/prado-txl.png",
    aspectRatio: "3/2",
    recommendedSize: "1500x1000px (3:2)",
    alt: "Gloss black Toyota Land Cruiser Prado TXL VIP 4x4 SUV",
    category: "fleet",
    description: "Main exterior showroom photo of gloss black Toyota Land Cruiser Prado TXL.",
  },
  "fleet-prado-safari": {
    id: "fleet-prado-safari",
    title: "Toyota Land Cruiser Prado 4x4 Expedition",
    publicPath: "/images/fleet/prado-safari.png",
    aspectRatio: "3/2",
    recommendedSize: "1500x1000px (3:2)",
    alt: "Black Toyota Land Cruiser Prado 4x4 outfitted with steel front bull bar and off-road tires",
    category: "fleet",
    description: "Main exterior photo of expedition-spec Toyota Land Cruiser Prado 4x4.",
  },
  "fleet-yangwang-u8": {
    id: "fleet-yangwang-u8",
    title: "Yangwang U8 Luxury 4x4",
    publicPath: "/images/fleet/yangwang-u8.png",
    aspectRatio: "3/2",
    recommendedSize: "1500x1000px (3:2)",
    alt: "Dragonstone Teal BYD Yangwang U8 flagship luxury 4x4 SUV",
    category: "fleet",
    description: "Main exterior studio photo of BYD Yangwang U8 flagship luxury SUV.",
  },
  "fleet-byd-seal-u": {
    id: "fleet-byd-seal-u",
    title: "BYD Seal U Executive SUV",
    publicPath: "/images/fleet/byd-seal-u.png",
    aspectRatio: "3/2",
    recommendedSize: "1500x1000px (3:2)",
    alt: "Silver metallic BYD Seal U Ocean-Series executive crossover SUV",
    category: "fleet",
    description: "Main exterior studio photo of silver BYD Seal U executive SUV.",
  },
  "fleet-kia-k5-main": {
    id: "fleet-kia-k5-main",
    title: "Kia K5 Executive Sedan",
    publicPath: "/images/fleet/kia-k5.png",
    aspectRatio: "3/2",
    recommendedSize: "1500x1000px (3:2)",
    alt: "Black 2025 Kia K5 executive fastback sedan with Star-Map LED lighting",
    category: "fleet",
    description: "Main exterior photo of black 2025 Kia K5 executive sedan.",
  },
  "fleet-kia-sorento-2025": {
    id: "fleet-kia-sorento-2025",
    title: "Kia Sorento 2025 Executive",
    publicPath: "/images/fleet/kia-sorento-2025.png",
    aspectRatio: "3/2",
    recommendedSize: "1500x1000px (3:2)",
    alt: "Slate blue 2025 Kia Sorento Executive SUV with amber Star-Map DRLs and black alloy wheels",
    category: "fleet",
    description: "Main exterior photo of 2025 facelift Kia Sorento Executive.",
  },
  "fleet-sorento-main": {
    id: "fleet-sorento-main",
    title: "Kia Sorento 7-Seater SUV",
    publicPath: "/images/fleet/kia-sorento.png",
    aspectRatio: "3/2",
    recommendedSize: "1500x1000px (3:2)",
    alt: "Pacific Blue Kia Sorento 7-Seater three-row SUV",
    category: "fleet",
    description: "Main studio exterior photo of Pacific Blue Kia Sorento 7-Seater SUV.",
  },
  "fleet-tucson-horizon": {
    id: "fleet-tucson-horizon",
    title: "Hyundai Tucson Next-Gen",
    publicPath: "/images/fleet/hyundai-tucson-horizon.png",
    aspectRatio: "3/2",
    recommendedSize: "1500x1000px (3:2)",
    alt: "Metallic bronze next-generation Hyundai Tucson SUV with H-Edge LED lighting",
    category: "fleet",
    description: "Main exterior studio photo of next-generation Art of Steel Hyundai Tucson.",
  },
  "fleet-tucson-main": {
    id: "fleet-tucson-main",
    title: "Hyundai Tucson Plug-in Hybrid",
    publicPath: "/images/fleet/hyundai-tucson-phev.png",
    aspectRatio: "3/2",
    recommendedSize: "1500x1000px (3:2)",
    alt: "Dark navy Hyundai Tucson Plug-in Hybrid AWD SUV rear three-quarter view",
    category: "fleet",
    description: "Main exterior photo of dark navy Hyundai Tucson Plug-in Hybrid AWD.",
  },
  "fleet-hiace-main": {
    id: "fleet-hiace-main",
    title: "Toyota HiAce Passenger Van",
    publicPath: "/images/fleet/toyota-hiace.png",
    aspectRatio: "3/2",
    recommendedSize: "1500x1000px (3:2)",
    alt: "Silver Toyota HiAce H200 high-roof 14-seater passenger van",
    category: "fleet",
    description: "Main exterior photo of silver Toyota HiAce passenger van.",
  },
  "fleet-coaster-main": {
    id: "fleet-coaster-main",
    title: "Toyota Coaster Bus",
    publicPath: "/images/fleet/toyota-coasters.png",
    aspectRatio: "3/2",
    recommendedSize: "1500x1000px (3:2)",
    alt: "White Toyota Coaster group transport minibuses lined up ready for dispatch",
    category: "fleet",
    description: "Main exterior photo of Toyota Coaster bus fleet lineup.",
  },
  // Legacy alias slots kept for backwards reference safety
  "fleet-v8-main": {
    id: "fleet-v8-main",
    title: "Toyota Land Cruiser V8",
    publicPath: "/images/editorial/tea-hills-cruiser.jpg",
    aspectRatio: "3/2",
    recommendedSize: "1500x1000px (3:2)",
    alt: "Toyota Land Cruiser V8 driving in Rwanda",
    category: "fleet",
    description: "Legacy reference slot for Land Cruiser V8.",
  },
  "fleet-starex-main": {
    id: "fleet-starex-main",
    title: "Hyundai Starex Passenger Van",
    publicPath: "/images/fleet/hyundai-starex-main.jpg",
    aspectRatio: "3/2",
    recommendedSize: "1500x1000px (3:2)",
    alt: "Hyundai Starex passenger van fleet vehicle",
    category: "fleet",
    description: "Legacy reference slot for Hyundai Starex van.",
  },
  "fleet-wedding-bridal": {
    id: "fleet-wedding-bridal",
    title: "Wedding & Bridal Convoy Vehicle",
    publicPath: "/manyp.png",
    aspectRatio: "3/2",
    recommendedSize: "1500x1000px (3:2)",
    alt: "Wedding bridal transport convoy",
    category: "fleet",
    description: "Legacy reference slot for bridal convoy.",
  },
};

export function getAssetSlot(slotId: string): AssetSlot {
  if (ASSET_SLOTS[slotId]) {
    return ASSET_SLOTS[slotId];
  }

  if (
    slotId.startsWith("https://") ||
    slotId.startsWith("http://") ||
    slotId.startsWith("/")
  ) {
    return {
      id: slotId,
      title: "Fleet Vehicle Photo",
      publicPath: slotId,
      aspectRatio: "3/2",
      recommendedSize: "1500x1000px (3:2)",
      alt: "Travel Rwanda transport vehicle",
      category: "fleet",
      description: "Uploaded vehicle photo.",
    };
  }

  return {
    id: slotId,
    title: "Custom Image Slot",
    publicPath: `/images/custom/${slotId}.jpg`,
    aspectRatio: "16/10",
    recommendedSize: "1600x1000px",
    alt: "Travel Rwanda transport vehicle or service",
    category: "fleet",
    description: "Custom visual slot for company fleet photo.",
  };
}

export function getVehicleAssetSlot(vehicle: {
  primaryAssetSlot: string;
  imageUrl?: string | null;
  name?: string;
}): AssetSlot {
  if (vehicle.imageUrl && vehicle.imageUrl.trim().length > 0) {
    return {
      id: vehicle.primaryAssetSlot || "cloudinary-vehicle",
      title: vehicle.name || "Fleet Vehicle",
      publicPath: vehicle.imageUrl.trim(),
      aspectRatio: "3/2",
      recommendedSize: "1500x1000px (3:2)",
      alt: vehicle.name
        ? `${vehicle.name} — Travel Rwanda`
        : "Travel Rwanda transport vehicle",
      category: "fleet",
      description: "Vehicle image stored on Cloudinary.",
    };
  }

  return getAssetSlot(vehicle.primaryAssetSlot);
}
