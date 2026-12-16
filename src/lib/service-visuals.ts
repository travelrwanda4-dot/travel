import type { StaticImageData } from "next/image";
import keyImg from "../../public/key.png";
import airportImg from "../../public/airport.png";
import weedingImg from "../../public/weeding.jpeg";
import hiaceImg from "../../public/hiace.png";
import coastersImg from "../../public/coasters.png";
import suvImg from "../../public/suv.png";
import vettedDriverImg from "../../public/vetted-driver.png";
import apartmentImg from "../../public/apartment.png";
import gorillaImg from "../../public/gorilla.jpg";

export interface ServiceVisual {
  image: StaticImageData;
  publicPath: string;
  alt: string;
  badge: string;
  fleetTag: string;
  highlights: string[];
  accentTone: "navy" | "green";
}

const SERVICE_VISUALS_BY_SLUG: Record<string, ServiceVisual> = {
  "car-rental": {
    image: keyImg,
    publicPath: "/key.png",
    alt: "Car rental key handover in front of a black luxury SUV in Kigali",
    badge: "Daily & Multi-Day",
    fleetTag: "SUVs · Sedans · 4x4",
    highlights: [
      "Kigali city & upcountry routes",
      "Optional vetted local drivers available",
    ],
    accentTone: "navy",
  },
  "airport-transfer": {
    image: airportImg,
    publicPath: "/airport.png",
    alt: "Executive vehicle ready for Kigali International Airport arrival pickup",
    badge: "24/7 KGL Arrivals",
    fleetTag: "Flight Tracked · Meet & Greet",
    highlights: [
      "Live KGL flight delay monitoring",
      "Terminal greeting & luggage care",
    ],
    accentTone: "green",
  },
  "wedding-event": {
    image: weedingImg,
    publicPath: "/weeding.jpeg",
    alt: "Decorated black Toyota Land Cruiser Prado wedding convoy with white and green floral ribbons",
    badge: "Bridal & VIP Fleet",
    fleetTag: "Prado TXL · U8 · K5",
    highlights: [
      "Gusaba & bridal convoy timing",
      "Optional guest Coaster shuttles",
    ],
    accentTone: "navy",
  },
  "group-transport": {
    image: hiaceImg,
    publicPath: "/hiace.png",
    alt: "Silver Toyota HiAce passenger van for group and family travel in Rwanda",
    badge: "Group & Family Vans",
    fleetTag: "14-Seat HiAce · Vans",
    highlights: [
      "Spacious seating & luggage bay",
      "Built for delegations & reunions",
    ],
    accentTone: "green",
  },
  "corporate-transport": {
    image: coastersImg,
    publicPath: "/coasters.png",
    alt: "Lineup of white Toyota Coaster minibuses for corporate events and summits",
    badge: "Summits & Delegations",
    fleetTag: "Coaster Fleet · Protocol",
    highlights: [
      "Synchronized venue shuttles",
      "Dedicated dispatch coordinator",
    ],
    accentTone: "navy",
  },
  "chauffeur-service": {
    image: vettedDriverImg,
    publicPath: "/vetted-driver.png",
    alt: "Vetted Rwandan chauffeur standing beside a spotless gloss-black executive SUV in Kigali",
    badge: "Vetted Chauffeurs",
    fleetTag: "Background-Checked · Licensed",
    highlights: [
      "Thoroughly vetted, licensed Rwandan drivers",
      "English, French & Kinyarwanda fluent protocol",
    ],
    accentTone: "green",
  },
  apartments: {
    image: apartmentImg,
    publicPath: "/apartment.png",
    alt: "Bright, modern furnished apartment living room overlooking green Kigali hills",
    badge: "Kigali Furnished Stays",
    fleetTag: "Short & Long Stays · Move-In Ready",
    highlights: [
      "Clean, fully furnished Kigali apartments",
      "Seamless pairing with KGL pickup & vetted driver",
    ],
    accentTone: "navy",
  },
  "travel-rwanda": {
    image: gorillaImg,
    publicPath: "/gorilla.jpg",
    alt: "Mountain gorilla in Volcanoes National Park, Rwanda",
    badge: "Parks & City Tours",
    fleetTag: "4x4 Land Cruiser · Safari",
    highlights: [
      "Kigali, Volcanoes, Nyungwe, Akagera & Lake Kivu",
      "Private 4x4 vehicles with vetted local driver-guides",
    ],
    accentTone: "green",
  },
};

const ORDERED_VISUALS: ServiceVisual[] = [
  SERVICE_VISUALS_BY_SLUG["car-rental"],
  SERVICE_VISUALS_BY_SLUG["airport-transfer"],
  SERVICE_VISUALS_BY_SLUG["wedding-event"],
  SERVICE_VISUALS_BY_SLUG["group-transport"],
  SERVICE_VISUALS_BY_SLUG["corporate-transport"],
  SERVICE_VISUALS_BY_SLUG["chauffeur-service"],
  SERVICE_VISUALS_BY_SLUG["apartments"],
  SERVICE_VISUALS_BY_SLUG["travel-rwanda"],
];

export function getServiceVisual(slug: string, index = 0): ServiceVisual {
  if (SERVICE_VISUALS_BY_SLUG[slug]) {
    return SERVICE_VISUALS_BY_SLUG[slug];
  }
  if (ORDERED_VISUALS[index]) {
    return ORDERED_VISUALS[index];
  }
  return {
    image: suvImg,
    publicPath: "/suv.png",
    alt: "Travel Rwanda ground transport service vehicle",
    badge: "Transport Service",
    fleetTag: "Verified Fleet",
    highlights: [
      "24/7 dispatch support",
      "Clear quoting before travel",
    ],
    accentTone: index % 2 === 0 ? "navy" : "green",
  };
}
