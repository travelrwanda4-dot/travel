import type { Locale } from "./config";
import type { Category, ServiceItem, Vehicle } from "../seed-data";
import type { ServiceVisual } from "../service-visuals";
import type { AssetSlot } from "../assets";

interface CategoryTranslation {
  name: string;
  description: string;
}

interface ServiceTranslation {
  name: string;
  shortSummary: string;
  fullDescription: string;
}

interface VehicleTranslation {
  name: string;
  subtitle: string;
  description: string;
  transmission?: string;
  fuelType?: string;
  suitableUses: string[];
  includedItems: string[];
  excludedItems: string[];
}

interface ServiceVisualTranslation {
  alt: string;
  badge: string;
  fleetTag: string;
  highlights: string[];
}

interface AssetSlotTranslation {
  title: string;
  alt: string;
  description: string;
}

const FR_CATEGORIES: Record<string, CategoryTranslation> = {
  "cat-suv": {
    name: "SUV Premium",
    description:
      "4x4 et crossovers spacieux à garde au sol élevée, parfaits pour Kigali, les déplacements VIP et les routes panoramiques du Rwanda.",
  },
  "cat-electric": {
    name: "Électrique & Hybride",
    description:
      "SUV électriques, hybrides rechargeables et à prolongation d’autonomie alliant silence feutré et grande autonomie.",
  },
  "cat-executive": {
    name: "Berlines exécutives",
    description:
      "Berlines raffinées et confortables pensées pour vos réunions d’affaires, arrivées à l’aéroport et trajets urbains.",
  },
  "cat-van": {
    name: "Vans & Bus",
    description:
      "Vans de passagers à toit surélevé, minibus Toyota Coaster 28 places et autocars exécutifs 54 places pour délégations, mariages et grands groupes.",
  },
  "cat-wedding": {
    name: "Mariage & VIP",
    description:
      "SUV exécutifs de prestige, berlines et navettes Coaster coordonnées pour les mariages, Gusaba et sommets officiels.",
  },
};

const FR_SERVICES: Record<string, ServiceTranslation> = {
  "srv-car-rental": {
    name: "Location de voiture",
    shortSummary:
      "Location souple à la journée ou sur plusieurs jours avec chauffeurs locaux vérifiés en option partout au Rwanda.",
    fullDescription:
      "Location de véhicules fiables pour déplacements personnels, familiaux ou professionnels au Rwanda, avec possibilité de chauffeurs locaux licenciés et rigoureusement vérifiés. Contrats clairs, entretien contrôlé et assistance locale dédiée.",
  },
  "srv-airport-transfer": {
    name: "Transferts aéroport",
    shortSummary:
      "Arrivées et départs ponctuels à l’aéroport international de Kigali (KGL).",
    fullDescription:
      "Arrivez au Rwanda l’esprit serein. Nous suivons votre vol en direct, prenons en charge vos bagages et assurons un trajet fluide vers votre domicile, hôtel ou réunion à Kigali et en province.",
  },
  "srv-wedding-event": {
    name: "Mariages & Cérémonies",
    shortSummary:
      "Cortèges nuptiaux d’exception et transport des invités pour vos grands événements.",
    fullDescription:
      "Transport coordonné pour les cérémonies traditionnelles Gusaba, mariages civils et réceptions. Associez nos véhicules VIP (V8, TXL, K5) aux spacieux bus Coaster pour vos proches et invités.",
  },
  "srv-group-transport": {
    name: "Vans, Coasters & Groupes",
    shortSummary:
      "Transport coordonné pour délégations, retrouvailles familiales de la diaspora et organisations.",
    fullDescription:
      "Vans de passagers (classe HiAce, Starex) et minibus Toyota Coaster équipés pour transporter confortablement groupes, bagages volumineux et délégations partout au Rwanda.",
  },
  "srv-corporate-transport": {
    name: "Transport d’entreprise & événements",
    shortSummary:
      "Logistique terrestre professionnelle pour conférences, ONG et dirigeants en visite.",
    fullDescription:
      "Logistique de transport terrestre pour sommets à Kigali, missions d’ONG et événements corporate. Protocole soigné, ponctualité stricte et coordination dédiée.",
  },
  "srv-self-drive": {
    name: "Location sans chauffeur",
    shortSummary:
      "Non publié — requiert la confirmation des conditions d’assurance et de conduite par la direction.",
    fullDescription:
      "Option de location en conduite autonome. Maintenue hors ligne jusqu’à validation finale des polices d’assurance, cautions et conditions par la direction.",
  },
  "srv-chauffeur-service": {
    name: "Chauffeurs vérifiés & Service chauffeur",
    shortSummary:
      "Chauffeurs locaux licenciés et contrôlés pour vos trajets à Kigali et dans tout le Rwanda.",
    fullDescription:
      "Voyagez l’esprit tranquille avec nos chauffeurs rwandais soigneusement vérifiés et licenciés. Chaque chauffeur fait l’objet d’une vérification d’antécédents, maîtrise les itinéraires locaux, le protocole et la ponctualité, et reste disponible avec tout véhicule de la flotte ou en chauffeur dédié.",
  },
  "srv-apartments": {
    name: "Appartements meublés & Séjours",
    shortSummary:
      "Appartements modernes et entièrement meublés à Kigali pour courts séjours, voyages d’affaires et diaspora.",
    fullDescription:
      "Profitez d’un pied-à-terre serein à Kigali grâce à nos appartements meublés sélectionnés avec soin. Idéal pour les familles de la diaspora, voyageurs d’affaires et longs séjours — avec quartiers sécurisés, équipements modernes et coordination fluide avec nos transferts aéroport et chauffeurs vérifiés.",
  },
  "srv-tours": {
    name: "Transport touristique régional",
    shortSummary:
      "Non publié — Travel Rwanda ne propose pas de circuits packagés non validés.",
    fullDescription:
      "Transport vers les destinations régionales telles que le lac Kivu, Musanze ou Akagera. Maintenu hors ligne jusqu’à confirmation d’itinéraires précis par la direction.",
  },
};

const FR_VEHICLES: Record<string, VehicleTranslation> = {
  "veh-weeding": {
    name: "Weeding",
    subtitle:
      "Cortège nuptial de Toyota Land Cruiser Prado noirs décorés avec rubans et compositions florales",
    description:
      "Cortège coordonné de SUV Toyota Land Cruiser Prado noir brillant ornés de fleurs blanches et de rubans de cérémonie pour les mariages, cérémonies de Gusaba et arrivées VIP à travers le Rwanda.",
    transmission: "Automatique",
    fuelType: "Diesel / Essence",
    suitableUses: [
      "Cérémonies traditionnelles de Gusaba et mariages religieux",
      "Cortèges de mariage et arrivées des mariés",
      "Transport VIP pour la famille et les proches",
    ],
    includedItems: [
      "Chauffeur en uniforme vérifié pour cérémonie",
      "Coordination des horaires du cortège et protocole",
      "Coordinateur dispatch Kigali 24h/24 et 7j/7",
    ],
    excludedItems: ["Carburant", "Décoration florale sur mesure au-delà des rubans standards"],
  },
  "veh-toyota-prius-v-hybrid": {
    name: "Toyota Prius v Hybride Noire",
    subtitle:
      "Monospace/break hybride 1.8L eCVT noir brillant avec grand coffre et sobriété silencieuse à Kigali",
    description:
      "En finition noir brillant avec jantes alliage 17 pouces, la Toyota Prius v Hybride associe un moteur essence 1.8L à cycle Atkinson à un moteur électrique (134 ch cumulés) avec boîte eCVT fluide. Offrant 5 places confortables, une banquette arrière 60/40 coulissante et inclinable et un vaste coffre modulable, elle excelle pour les transferts aéroport de Kigali et les trajets professionnels.",
    transmission: "Automatique (eCVT Hybride)",
    fuelType: "Hybride Essence (1.8L eCVT)",
    suitableUses: [
      "Trajets professionnels et ONG économiques à Kigali",
      "Accueil à l’aéroport de Kigali (KGL) avec valises",
      "Location silencieuse et écoresponsable sur plusieurs jours",
      "Déplacements familiaux et diaspora à Kigali",
    ],
    includedItems: [
      "Contrôle complet du système hybride et de sécurité",
      "Habitacle 5 places propre et climatisation automatique",
      "Coordinateur dispatch WhatsApp Kigali 24h/24 et 7j/7",
    ],
    excludedItems: ["Carburant (relevé initial documenté à la remise)"],
  },
  "veh-toyota-corolla-silver": {
    name: "Toyota Corolla Argent",
    subtitle:
      "Berline 5 places argent fiable conçue pour les trajets urbains à Kigali, transferts aéroport et routes de province",
    description:
      "En finition argent métallisé avec jantes alliage et feux antibrouillard, la berline Toyota Corolla offre la fiabilité reconnue de Toyota, une grande maniabilité dans Kigali et un habitacle confortable pour 5 passagers. Avec son coffre pratique et sa motorisation essence VVT-i sobre, elle constitue un choix fiable pour les déplacements professionnels et personnels au Rwanda.",
    transmission: "Automatique",
    fuelType: "Essence (VVT-i)",
    suitableUses: [
      "Déplacements quotidiens et rendez-vous à Kigali",
      "Transferts rapides à l’aéroport de Kigali (KGL)",
      "Location accessible sur plusieurs jours au Rwanda",
      "Voyages en solo, couple ou petite famille",
    ],
    includedItems: [
      "Inspection mécanique et contrôle freinage avant départ",
      "Intérieur 5 places climatisé et nettoyé",
      "Ligne directe coordinateur Kigali 24h/24 et 7j/7",
    ],
    excludedItems: ["Carburant"],
  },
  "veh-land-cruiser-safari-78": {
    name: "Toyota Land Cruiser 78 Safari 4x4",
    subtitle:
      "4x4 safari vert olive allongé à toit relevable conçu pour les safaris à Akagera, Nyungwe et Volcans",
    description:
      "Préparé sur mesure pour les safaris en Afrique de l’Est et les expéditions dans les parcs nationaux, notre Toyota Land Cruiser 78 Safari 4x4 dispose d’un toit relevable panoramique pour la photographie à 360°, d’un snorkel surélevé, d’un pare-chocs acier avec double projecteurs, d’une suspension renforcée, de doubles réservoirs longue autonomie (180 L) et de sièges individuels côté fenêtre pour jusqu’à 7 touristes.",
    transmission: "Manuelle (5 vitesses 4x4 gamme courte)",
    fuelType: "Diesel (4.2L / 4.5L V8 4x4)",
    suitableUses: [
      "Safaris animaliers au parc national de l’Akagera",
      "Expéditions touristiques aux Volcans et à Nyungwe",
      "Équipes photo animalière et tournages documentaires",
      "Circuits terrestres transfrontaliers en Afrique de l’Est",
    ],
    includedItems: [
      "Toit safari relevable panoramique et sièges fenêtre",
      "Contrôle 4x4, blocage de différentiel et pneus avant safari",
      "Support dispatch safari et assistance routière 24h/24 et 7j/7",
    ],
    excludedItems: [
      "Carburant",
      "Droits d’entrée dans les parcs nationaux et frais de guide",
    ],
  },
  "veh-toyota-rav4-xle-hybrid": {
    name: "Toyota RAV4 XLE Hybride",
    subtitle:
      "Crossover hybride AWD-i 2.5L Blanc Nacré alliant fiabilité Toyota et sobriété silencieuse",
    description:
      "En finition Blanc Nacré avec barres de toit et jantes alliage 17 pouces, le Toyota RAV4 XLE Hybride développe 194 ch cumulés grâce à son moteur essence 2.5L à cycle Atkinson et ses moteurs électriques couplés à la transmission intégrale électronique AWD-i et boîte eCVT fluide. Doté de climatisation bizone, Toyota Safety Sense et d’un vaste coffre modulable, il excelle à Kigali comme sur les routes sinueuses des collines du Rwanda.",
    transmission: "Automatique (eCVT AWD-i)",
    fuelType: "Hybride Essence (2.5L AWD-i)",
    suitableUses: [
      "Trajets professionnels et ONG éco-responsables à Kigali",
      "Accueil à l’aéroport de Kigali (KGL) avec valises",
      "Escapades panoramiques au lac Kivu et à Musanze",
      "Location fiable sur plusieurs jours pour particuliers et diaspora",
    ],
    includedItems: [
      "Contrôle complet du système hybride et de sécurité",
      "Climatisation bizone et habitacle soigné",
      "Ligne coordinateur WhatsApp Kigali 24h/24 et 7j/7",
    ],
    excludedItems: ["Carburant (relevé initial documenté à la remise)"],
  },
  "veh-hyundai-starex-silver": {
    name: "Van Hyundai Grand Starex Argent",
    subtitle:
      "Vans de tourisme 9 places argent assortis avec doubles portes coulissantes et habitacle beige confortable",
    description:
      "En finition argent métallisé avec accès par larges portes coulissantes et sièges beiges inclinables, nos vans Hyundai Grand Starex (H-1) 2.5L CRDi turbo-diesel (jusqu’à 168 ch / 441 Nm) assurent des trajets autoroutiers fluides et des transferts hôtel-lodge soignés. Grande hauteur sous pavillon, aérateurs arrière et généreux volume bagages séduisent groupes de touristes et familles de la diaspora.",
    transmission: "Automatique (5 vitesses)",
    fuelType: "Diesel (2.5L CRDi Turbo)",
    suitableUses: [
      "Transferts de groupes vers les lodges des Volcans et du lac Kivu",
      "Accueil familial à l’aéroport international de Kigali (KGL)",
      "Équipes de projets ONG, recherche et entreprises",
      "Convois coordonnés multi-vans pour circuits",
    ],
    includedItems: [
      "Cabine 9 places beige nettoyée et contrôle climatisation multi-rangées",
      "Coordination dédiée des bagages et horaires de groupe",
      "Contact d’assistance 24h/24 et 7j/7 partout au pays",
    ],
    excludedItems: [
      "Carburant",
      "Indemnité d’hébergement chauffeur sur trajets provinciaux de plusieurs jours",
    ],
  },
  "veh-mercedes-c-class": {
    name: "Mercedes-Benz Classe C Berline Exécutive",
    subtitle:
      "Berline exécutive noir brillant style AMG à calandre verticale pour arrivées VIP à Kigali et mariages",
    description:
      "Affirmez une présence distinguée à Kigali avec notre Mercedes-Benz Classe C (W205) noir brillant dotée d’une calandre à lamelles verticales, jantes alliage noires multibranches et habitacle inspiré de la Classe S. Son moteur 2.0L turbo essence couplé à la boîte automatique 9G-TRONIC et son coffre de 455 L répondent parfaitement aux dirigeants, dîners diplomatiques, événements au Kigali Convention Centre et cortèges nuptiaux.",
    transmission: "Automatique (9G-TRONIC)",
    fuelType: "Essence (2.0L Turbo)",
    suitableUses: [
      "Transferts VIP au Kigali Convention Centre et grands hôtels",
      "Location de voiture nuptiale de luxe pour mariages & Gusaba",
      "Prises en charge exécutives à l’aéroport (KGL)",
      "Rendez-vous d’affaires et missions diplomatiques en ville",
    ],
    includedItems: [
      "Préparation showroom noir brillant extérieur et cuir intérieur",
      "Climatisation automatique bizone",
      "Coordinateur dispatch VIP WhatsApp 24h/24 et 7j/7",
    ],
    excludedItems: [
      "Carburant",
      "Décoration florale personnalisée de mariage (en option)",
    ],
  },
  "veh-dongfeng-vigo-ev": {
    name: "Dongfeng Vigo SUV Électrique",
    subtitle:
      "SUV 100 % électrique noir zéro émission à signature LED, coffre 500 L et plus de 340 km d’autonomie",
    description:
      "Adoptez une mobilité moderne silencieuse avec le SUV crossover 100 % électrique Dongfeng Vigo (Nammi 06) noir. Conçu sur la plateforme EV Quantum S3 avec moteur électrique de 120–135 kW (jusqu’à 181 ch) et batterie LFP endurante (jusqu’à 340 km WLTP / 471 km CLTC), il allie feux verticaux à LED, double écran numérique épuré, empattement long de 2 715 mm et coffre spacieux de 500 L pour Kigali et le lac Kivu.",
    transmission: "Automatique mono-rapport",
    fuelType: "100 % Électrique (EV · Batterie LFP)",
    suitableUses: [
      "Déplacements exécutifs et diplomatiques zéro émission à Kigali",
      "Transferts hôtel ultra-silencieux depuis l’aéroport KGL",
      "Mobilité corporate et sommets écoresponsables",
      "Trajets panoramiques silencieux à Kigali et vers le lac Kivu",
    ],
    includedItems: [
      "Livré chargé et préparé en état showroom",
      "Cockpit numérique à double écran et climatisation",
      "Support dispatch EV et conseils de recharge 24h/24 et 7j/7",
    ],
    excludedItems: ["Recharge publique au-delà du niveau de remise"],
  },
  "veh-prado-250": {
    name: "Toyota Land Cruiser Prado 250",
    subtitle:
      "Nouveau 4x4 héritage J250 noir brillant avec moteur 2.8L turbo-diesel, boîte 8 vitesses et 7 places",
    description:
      "Le tout nouveau Toyota Land Cruiser Prado série 250 noir brillant marie calandre héritage emblématique et projecteurs LED rectangulaires au raffinement de la plateforme TNGA-F. Doté du 2.8L D-4D turbo-diesel (204 ch, 500 Nm), boîte Direct Shift 8 vitesses, 4x4 permanente, Multi-Terrain Select, Crawl Control et 7 places sur 3 rangées, il brille autant sur les avenues de Kigali que sur les routes des Virunga.",
    transmission: "Automatique (8 vitesses Direct Shift 4WD)",
    fuelType: "Diesel (2.8L D-4D Turbo 4WD)",
    suitableUses: [
      "Transport de chefs de délégation et protocole VIP diplomatique",
      "Cortèges de mariage et Gusaba haut de gamme",
      "Voyages luxe vers les Volcans, Nyungwe et Akagera",
      "Arrivées exécutives à l’aéroport de Kigali (KGL)",
    ],
    includedItems: [
      "Finition noir brillant showroom et désinfection habitacle",
      "Vérification complète 4x4 permanente et aides tout-terrain",
      "Coordinateur dispatch exécutif dédié 24h/24 et 7j/7",
    ],
    excludedItems: [
      "Carburant (livré avec relevé initial documenté)",
      "Indemnité d’hébergement chauffeur sur trajets provinciaux de plusieurs jours",
    ],
  },
  "veh-mercedes-v-class": {
    name: "Mercedes-Benz Classe V Salon VIP",
    subtitle:
      "Monospace VIP ultra-luxe noir style Maybach 7 places avec fauteuils capitaine exécutifs et boîte 9G-TRONIC",
    description:
      "Conçu comme un véritable salon exécutif mobile, notre Mercedes-Benz Classe V (W447) noir brillant associe une calandre chromée style Maybach à lamelles verticales et jantes multibranches au moteur 2.0L bi-turbo diesel feutré (V250d/V300d, jusqu’à 237 ch / 500 Nm) avec boîte 9G-TRONIC. Fauteuils capitaine en cuir, configuration salon face-à-face, climatisation multizone et plus de 1 030 L de coffre subliment délégations VIP et mariages.",
    transmission: "Automatique (9G-TRONIC)",
    fuelType: "Diesel (2.0L Bi-Turbo V250d/V300d)",
    suitableUses: [
      "Délégations chefs d’État, célébrités et protocole diplomatique",
      "Transport salon VIP pour mariés, familles et invités d’honneur",
      "Transferts privés première classe à l’aéroport KGL",
      "Réunions exécutives mobiles entre sites à Kigali",
    ],
    includedItems: [
      "Préparation salon cuir niveau conciergerie",
      "Climatisation arrière multizone et éclairage d’ambiance",
      "Coordinateur dispatch protocole VIP dédié",
    ],
    excludedItems: [
      "Carburant",
      "Indemnité d’hébergement chauffeur hors Kigali sur plusieurs jours",
    ],
  },
  "veh-hyundai-starex-black-fleet": {
    name: "Flotte Noire Hyundai Grand Starex",
    subtitle:
      "Flotte coordonnée de vans exécutifs 11 places noir brillant pour hôtels, sommets et délégations",
    description:
      "Déployés à l’unité ou en convoi uniforme noir brillant, nos Hyundai Grand Starex (2.5L CRDi turbo-diesel) apportent une élégance coordonnée aux arrivées d’hôtels 5 étoiles, conférences internationales et navettes de mariage à Kigali. Chaque van accueille jusqu’à 11 passagers sur quatre rangées avec climatisation puissante multi-rangées, vitres teintées et grand espace bagages.",
    transmission: "Automatique (5 vitesses)",
    fuelType: "Diesel (2.5L CRDi Turbo)",
    suitableUses: [
      "Navettes d’hôtels synchronisées pour sommets et conférences",
      "Convois noirs assortis pour mariages VIP et Gusaba",
      "Transferts de groupes d’entreprises et délégations diplomatiques",
      "Grandes arrivées aéroport avec nombreuses valises",
    ],
    includedItems: [
      "Présentation uniforme noir brillant et désinfection complète",
      "Coordination horaire et dispatch synchronisé multi-véhicules",
      "Accompagnement expérimenté pour transport de groupes",
    ],
    excludedItems: [
      "Carburant",
      "Indemnité d’hébergement chauffeur sur trajets provinciaux de plusieurs jours",
    ],
  },
  "veh-land-cruiser-300": {
    name: "Toyota Land Cruiser 300 (V8)",
    subtitle:
      "4x4 exécutif phare noir brillant conçu pour le protocole VIP diplomatique, mariages et prestige partout au Rwanda",
    description:
      "Sommet du prestige Land Cruiser au Rwanda, notre Toyota Land Cruiser 300 noir brillant associe une présence chromée imposante, une motorisation bi-turbo silencieuse (jusqu’à 415 ch essence / 306 ch diesel 3.3L), une boîte automatique Direct Shift à 10 rapports et une transmission 4x4 permanente avec Multi-Terrain Select. Idéal pour délégations diplomatiques, sommets à Kigali et cortèges de mariage.",
    transmission: "Automatique (10 vitesses Direct Shift 4WD)",
    fuelType: "Diesel / Essence (Bi-Turbo 4WD)",
    suitableUses: [
      "Protocole diplomatique, ministériel et VIP",
      "Voiture de tête de luxe pour mariages & Gusaba",
      "Arrivées VIP à l’aéroport international de Kigali (KGL)",
      "Voyages exécutifs en province et parcs nationaux",
    ],
    includedItems: [
      "Préparation extérieure noir brillant et cuir état showroom",
      "Support coordinateur dispatch VIP dédié 24h/24 et 7j/7",
      "Motricité 4x4 permanente route et montagne",
    ],
    excludedItems: [
      "Carburant (livré avec relevé initial documenté)",
      "Hébergement chauffeur sur trajets provinciaux de plusieurs jours si applicable",
    ],
  },
  "veh-kia-sorento-xm": {
    name: "Kia Sorento (XM) SUV",
    subtitle:
      "Crossover monocoque 7 places noir brillant avec barres de toit, jantes alliage et coffre modulable de 531 à 2 052 L",
    description:
      "En finition noir brillant avec barres de toit argentées et jantes alliage anthracite, le Kia Sorento (XM) allie confort routier monocoque et polyvalence 7 places. Doté d’une motorisation 2.2L CRDi turbo-diesel ou 2.4L/3.5L essence avec boîte automatique Sportmatic 6 rapports, il offre 531 L de coffre derrière la 2e rangée (extensible à 2 052 L à plat) pour familles, diaspora et trajets en province.",
    transmission: "Automatique (6 vitesses Sportmatic)",
    fuelType: "Diesel / Essence",
    suitableUses: [
      "Arrivées familiales de la diaspora et transferts aéroport KGL",
      "Trajets confort Kigali – lac Kivu et Musanze",
      "Déplacements quotidiens affaires et ONG à Kigali",
      "Configuration modulable 5 à 7 passagers avec bagages",
    ],
    includedItems: [
      "Inspection mécanique et sécurité complète avant remise",
      "Intérieur 3 rangées nettoyé et climatisation fraîche",
      "Ligne de support dispatch Kigali 24h/24 et 7j/7",
    ],
    excludedItems: ["Carburant"],
  },
  "veh-toyota-hilux-4x4": {
    name: "Toyota Hilux Double Cabine 4x4",
    subtitle:
      "Pick-up 4x4 noir 2.8L GD-6 turbo-diesel équipé d’un pare-chocs acier ARB, projecteurs LED et pneus tout-terrain",
    description:
      "Conçu pour les routes de montagne les plus exigeantes du Rwanda, les parcs nationaux et les missions de terrain, ce Toyota Hilux Double Cabine 4x4 noir associe le moteur 2.8L GD-6 turbo-diesel (204 ch, 500 Nm) à un pare-chocs acier ARB haute résistance, double projecteurs LED, pneus BFGoodrich All-Terrain T/A KO2 et une benne polyvalente pour le matériel d’expédition.",
    transmission: "Automatique (6 vitesses 4x4 gamme courte)",
    fuelType: "Diesel (2.8L GD-6 Turbo 4x4)",
    suitableUses: [
      "Expéditions aux parcs Akagera, Volcans & Nyungwe",
      "Missions terrain ONG, ingénierie & province",
      "Transport d’équipements lourds & bagages d’expédition",
      "Trajets toutes saisons dans les reliefs du Rwanda",
    ],
    includedItems: [
      "Contrôle 4x4 et sécurité tout-terrain avant départ",
      "Pare-chocs acier ARB et pneus tout-terrain vérifiés",
      "Support dispatch et assistance routière 24h/24 et 7j/7",
    ],
    excludedItems: [
      "Carburant (livré avec relevé initial documenté)",
      "Droits d’entrée véhicule dans les parcs nationaux et indemnité chauffeur si applicable",
    ],
  },
  "veh-yutong-54-coach": {
    name: "Autocar Exécutif Yutong 54 Places",
    subtitle:
      "Autocar de tourisme grand format 12 mètres climatisé 54 places pour sommets, mariages et grandes délégations",
    description:
      "Pensé pour les grandes délégations, conférences internationales, transferts d’invités de mariage et excursions institutionnelles à travers le Rwanda, notre autocar Yutong 54 places (classe tourisme ZK6122H9) offre une suspension pneumatique confortable, une climatisation intégrale en pavillon, 54 sièges inclinables 2+2 avec ceintures, porte-bagages cabine et vastes soutes traversantes de 8,5 à 10,5 m³.",
    transmission: "Manuelle (6 vitesses poids lourd)",
    fuelType: "Diesel (Turbo Intercooler Autocar)",
    suitableUses: [
      "Conférences internationales & navettes de sommets à Kigali",
      "Transport d’invités pour grands mariages & Gusaba",
      "Retraites d’entreprise, églises & sorties scolaires",
      "Délégations de groupes partout au Rwanda",
    ],
    includedItems: [
      "Assainissement complet et contrôle climatisation grande capacité",
      "Coordination horaire dédiée et dispatch multi-sites",
      "Grandes soutes à bagages traversantes sous plancher",
    ],
    excludedItems: [
      "Carburant",
      "Indemnité d’hébergement chauffeur sur trajets provinciaux de plusieurs jours",
    ],
  },
  "veh-kia-k5-hybrid": {
    name: "Kia K5 Hybride Berline Exécutive",
    subtitle:
      "Berlines exécutives hybrides parallèles Blanc Nacré & Noir Brillant offrant un confort silencieux à Kigali",
    description:
      "Disponible en Blanc Nacré et Noir Brillant, la Kia K5 (Optima) Hybride associe un moteur essence 2.4L Theta II à un moteur électrique lithium-polymère développant 199 ch cumulés avec boîte automatique Sportmatic à 6 rapports. Jantes aérodynamiques, climatisation bizone et insonorisation soignée en font le choix idéal pour l’aéroport de Kigali, les rendez-vous d’affaires et les cortèges élégants.",
    transmission: "Automatique (6 vitesses Hybride)",
    fuelType: "Hybride Essence (2.4L + Électrique)",
    suitableUses: [
      "Accueil exécutif à l’aéroport international de Kigali (KGL)",
      "Réunions d’affaires, missions diplomatiques & ONG à Kigali",
      "Location économique sur plusieurs jours à Kigali",
      "Escorte nuptiale coordonnée blanche & noire",
    ],
    includedItems: [
      "Préparation showroom irréprochable de l’habitacle",
      "Climatisation automatique bizone",
      "Support coordinateur WhatsApp 24h/24 et 7j/7",
    ],
    excludedItems: ["Carburant (relevé documenté à la remise)"],
  },
  "veh-hyundai-tucson-ix35": {
    name: "Hyundai Tucson ix35 SUV",
    subtitle:
      "SUV crossover argent métallisé 5 places à garde au sol élevée, barres de toit et coffre modulable de 591 L",
    description:
      "Dans sa finition argent métallisé avec jantes alliage, feux projecteurs et barres de toit pratiques, le Hyundai Tucson (ix35) conjugue agilité en ville à Kigali et garde au sol rassurante pour les collines du Rwanda. Son habitacle spacieux pour 5 passagers et son coffre généreux de 591 L (extensible à 1 436 L banquette 60:40 rabattue) conviennent parfaitement aux visiteurs, familles de la diaspora et professionnels.",
    transmission: "Automatique (6 vitesses Shiftronic)",
    fuelType: "Essence / Diesel (2.0L)",
    suitableUses: [
      "Déplacements professionnels et familiaux quotidiens à Kigali",
      "Arrivées à l’aéroport de Kigali (KGL) avec valises",
      "Escapades de week-end au lac Kivu et à Musanze",
      "Location fiable sur plusieurs jours pour particuliers et diaspora",
    ],
    includedItems: [
      "Inspection mécanique et contrôle freinage complet",
      "Intérieur 5 places nettoyé et climatisation fraîche",
      "Ligne dédiée coordinateur Kigali 24h/24 et 7j/7",
    ],
    excludedItems: ["Carburant"],
  },
  "veh-prado-txl": {
    name: "Toyota Land Cruiser Prado TXL",
    subtitle:
      "4x4 exécutif noir brillant conçu pour les trajets VIP à Kigali, mariages et routes de province",
    description:
      "Présenté dans une finition noir brillant irréprochable, le Land Cruiser Prado TXL allie calandre chromée verticale emblématique, climatisation bizone, trois rangées en cuir et transmission 4x4 permanente. Un grand classique pour les mariages, diplomates et déplacements à travers le Rwanda.",
    transmission: "Automatique (6 vitesses)",
    fuelType: "Diesel (2.8L D-4D 4WD)",
    suitableUses: [
      "Transport exécutif à Kigali",
      "Cortèges de mariage & cérémonies Gusaba",
      "Voyages panoramiques en province",
      "Accueil VIP à l’aéroport de Kigali",
    ],
    includedItems: [
      "Préparation extérieure et intérieure état neuf",
      "Support coordination dispatch 24h/24 et 7j/7",
      "Motricité 4x4 permanente route et montagne",
    ],
    excludedItems: [
      "Carburant (livré avec relevé initial documenté)",
      "Hébergement chauffeur sur trajets provinciaux de plusieurs jours si applicable",
    ],
  },
  "veh-prado-safari": {
    name: "Toyota Land Cruiser Prado 4x4 Expédition",
    subtitle:
      "Land Cruiser 4x4 renforcé à pare-chocs acier conçu pour les parcs nationaux et reliefs exigeants",
    description:
      "Spécialement équipé d’un pare-chocs avant acier haute résistance de type ARB, feux antibrouillard intégrés, barres de toit et pneus tout-terrain renforcés. Conçu pour aborder les pistes d’Akagera, la forêt de Nyungwe et le parc des Volcans en toute confiance.",
    transmission: "Automatique (4x4 gamme courte)",
    fuelType: "Diesel (Turbo 4x4)",
    suitableUses: [
      "Excursions aux parcs Akagera, Volcans & Nyungwe",
      "Missions terrain & ONG en province",
      "Équipes photo & bagages d’expédition",
    ],
    includedItems: [
      "Contrôle de sécurité tout-terrain avant départ",
      "Préparation pneus et suspension renforcée",
      "Ligne d’assistance routière 24h/24 et 7j/7",
    ],
    excludedItems: [
      "Carburant",
      "Droits d’entrée véhicule dans les parcs nationaux",
    ],
  },
  "veh-yangwang-u8": {
    name: "Yangwang U8 Luxe 4x4",
    subtitle:
      "4x4 ultra-luxe phare électrique à prolongation d’autonomie bleu sarcelle Dragonstone pour VIP et mariages",
    description:
      "Le SUV ultra-luxe phare de BYD offre un couple silencieux exceptionnel grâce aux quatre moteurs indépendants e4 et à la suspension hydraulique intelligente DiSus-P. Son éclairage signature Time-Space Portal et son autonomie combinée EREV de 1 000 km subliment sommets officiels et cérémonies VIP.",
    transmission: "Automatique (Quadri-moteur e4 Direct Drive)",
    fuelType: "Électrique à prolongation d’autonomie (EREV)",
    suitableUses: [
      "Protocole diplomatique et chefs d’État",
      "Voiture de tête de luxe pour mariages",
      "Arrivées de sommets exécutifs de haut niveau",
    ],
    includedItems: [
      "Préparation exécutive avec chauffeur",
      "Habitacle ultra-silencieux avec climatisation exécutive",
      "Coordination conciergerie et dispatch dédiée",
    ],
    excludedItems: [
      "Carburant / recharge pour trajets longue distance",
      "Décoration florale personnalisée de mariage (en option)",
    ],
  },
  "veh-byd-seal-u": {
    name: "BYD Seal U SUV Exécutif",
    subtitle:
      "Crossover silencieux et spacieux argent métallisé de la série Ocean pensé pour le confort à Kigali",
    description:
      "Aérodynamisme contemporain et technologie BYD Blade Battery. À bord, les passagers profitent d’un plancher arrière plat offrant un bel espace aux jambes, sellerie similicuir, toit panoramique et un coffre modulable de 425 à 1 440 L idéal pour les valises et trajets quotidiens.",
    transmission: "Automatique mono-rapport",
    fuelType: "Électrique / Hybride rechargeable (DM-i)",
    suitableUses: [
      "Rendez-vous exécutifs silencieux à Kigali",
      "Arrivées à l’aéroport de Kigali (KGL) & transferts hôtels",
      "Mobilité d’entreprise écoresponsable",
    ],
    includedItems: [
      "Préparation esthétique complète intérieure et extérieure",
      "Climatisation automatique bizone",
      "Ligne dispatch directe 24h/24 et 7j/7",
    ],
    excludedItems: [
      "Recharge / carburant au-delà du niveau de remise",
    ],
  },
  "veh-kia-k5": {
    name: "Kia K5 Berline Exécutive",
    subtitle:
      "Berline fastback noire 2025 au profil acéré avec feux LED Star-Map pour affaires & transferts KGL",
    description:
      "Lignes tendues, signature lumineuse Star-Map LED, isolation acoustique soignée et grand coffre rendent la Kia K5 2025 incontournable pour dirigeants, voyageurs solos, couples et escortes de mariage à Kigali.",
    transmission: "Automatique (8 vitesses)",
    fuelType: "Essence",
    suitableUses: [
      "Transferts d’entreprises et ministères à Kigali",
      "Prises en charge rapides à l’aéroport KGL",
      "Cortège du marié et d’honneur",
    ],
    includedItems: [
      "Désinfection et propreté irréprochable de l’habitacle",
      "Climatisation automatique",
      "Coordinateur joignable directement sur WhatsApp",
    ],
    excludedItems: ["Carburant"],
  },
  "veh-kia-sorento-2025": {
    name: "Kia Sorento 2025 Exécutif",
    subtitle:
      "SUV exécutif 3 rangées bleu ardoise nouvelle génération à phares verticaux et jantes noires",
    description:
      "Doté des nouveaux phares quadruples LED verticaux, feux de jour ambrés en T, jantes alliage noires et habitacle modulable 3 rangées offrant jusqu’à 2 085 L de chargement banquette rabattue. Idéal pour dirigeants, mariages et familles.",
    transmission: "Automatique",
    fuelType: "Hybride / Essence",
    suitableUses: [
      "Déplacements hôtels et conférences",
      "Arrivées familiales avec bagages supplémentaires",
      "Cortège de mariage moderne",
    ],
    includedItems: [
      "Inspection mécanique préalable au départ",
      "Intérieur cuir 3 rangées soigné",
      "Assistance permanente à Kigali",
    ],
    excludedItems: ["Carburant"],
  },
  "veh-kia-sorento": {
    name: "Kia Sorento SUV 7 places",
    subtitle:
      "Crossover bleu Pacifique à trois rangées conjuguant confort routier et modularité familiale",
    description:
      "En finition bleu Pacifique avec sa calandre signature, le Kia Sorento accueille confortablement jusqu’à 7 passagers avec climatisation multizone et espace bagages adaptable pour les familles de la diaspora et petits groupes.",
    transmission: "Automatique",
    fuelType: "Diesel / Essence",
    suitableUses: [
      "Familles en visite et groupes de la diaspora",
      "Trajets confort Kigali – lac Kivu",
      "Transferts aéroport avec bagages familiaux",
    ],
    includedItems: [
      "Entretien mécanique régulier",
      "Habitacle propre et climatisation vérifiée",
      "Ligne directe avec le coordinateur",
    ],
    excludedItems: ["Carburant"],
  },
  "veh-hyundai-tucson-horizon": {
    name: "Hyundai Tucson Nouvelle Génération",
    subtitle:
      "Crossover bronze métallisé sculpté avec signature lumineuse LED H-Edge pleine largeur",
    description:
      "Exprimant le design Art of Steel de Hyundai avec une assise élargie, barre lumineuse horizontale et espace accru aux places arrière comme dans le coffre pour vos déplacements quotidiens et trajets en province.",
    transmission: "Automatique",
    fuelType: "Hybride / Électrifié",
    suitableUses: [
      "Mobilité professionnelle urbaine moderne",
      "Trajets quotidiens diplomates & ONG à Kigali",
      "Escapades de week-end au Rwanda",
    ],
    includedItems: [
      "Préparation showroom",
      "Aides à la conduite opérationnelles",
      "Assistance téléphonique dispatch 24/7",
    ],
    excludedItems: ["Carburant / Recharge"],
  },
  "veh-hyundai-tucson": {
    name: "Hyundai Tucson Hybride Rechargeable",
    subtitle:
      "SUV hybride rechargeable bleu nuit HTRAC AWD alliant sobriété silencieuse et adhérence sûre",
    description:
      "Équipé de la transmission intégrale Hyundai HTRAC et de l’efficience hybride rechargeable, ce Tucson bleu nuit assure des trajets électriques silencieux en ville, une tenue de route sereine dans les collines de Kigali et un coffre généreux.",
    transmission: "Automatique (6 vitesses HTRAC AWD)",
    fuelType: "Hybride rechargeable (PHEV)",
    suitableUses: [
      "Courses urbaines et trajets professionnels à Kigali",
      "Arrivées aéroport pour couples et familles",
      "Trajets provinciaux économiques",
    ],
    includedItems: [
      "Révision complète et contrôle freinage",
      "Climatisation intérieure",
      "Interlocuteur d’assistance dédié",
    ],
    excludedItems: ["Carburant / Recharge"],
  },
  "veh-passenger-van-hiace": {
    name: "Van Toyota HiAce Passagers",
    subtitle:
      "Van gris métallisé H200 toit surélevé 14 places conçu pour les délégations et groupes",
    description:
      "Réputé à travers le Rwanda et l’Afrique de l’Est pour son endurance et sa hauteur sous pavillon. Large porte latérale coulissante, vitres panoramiques teintées, 14 places confortables et fiabilité diesel éprouvée.",
    transmission: "Manuelle",
    fuelType: "Diesel",
    suitableUses: [
      "Équipes projet et missions terrain d’ONG",
      "Transferts aéroport de groupes avec bagages",
      "Réunions familiales et regroupements en province",
    ],
    includedItems: [
      "Cabine 14 places nettoyée avec soin",
      "Coordination dispatch habituée aux groupes",
    ],
    excludedItems: [
      "Carburant",
      "Indemnité d’hébergement chauffeur sur déplacements provinciaux de plusieurs jours",
    ],
  },
  "veh-toyota-coaster": {
    name: "Bus Toyota Coaster",
    subtitle:
      "Flotte de minibus exécutifs climatisés 28–30 places pour mariages, conférences et délégations",
    description:
      "Déployés à l’unité ou en convois coordonnés, nos Toyota Coaster blancs offrent climatisation plafonnier, sièges haut dossier confortables, vues panoramiques et soute à bagages spacieuse pour conférences, invités de Gusaba et grandes délégations.",
    transmission: "Manuelle",
    fuelType: "Diesel",
    suitableUses: [
      "Navettes d’invités de mariage (Gusaba & réception)",
      "Navettes de sommets et conférences à Kigali",
      "Excursions institutionnelles et scolaires",
    ],
    includedItems: [
      "Assainissement complet de l’habitacle",
      "Dispatch horaire synchronisé entre les lieux",
    ],
    excludedItems: [
      "Carburant",
      "Frais d’hébergement chauffeur hors Kigali sur plusieurs jours",
    ],
  },
  "veh-land-cruiser-v8": {
    name: "Toyota Land Cruiser V8",
    subtitle: "SUV de prestige pour arrivées VIP et cortèges nuptiaux",
    description:
      "Fiche historique Land Cruiser V8 VIP conservée pour compatibilité avec les demandes antérieures.",
    transmission: "Automatique",
    fuelType: "Essence / Diesel",
    suitableUses: ["Transport VIP et délégations"],
    includedItems: ["Préparation irréprochable du véhicule"],
    excludedItems: ["Carburant"],
  },
  "veh-hyundai-starex": {
    name: "Monospace Hyundai Starex",
    subtitle: "Minivan spacieux pour groupes familiaux",
    description:
      "Fiche historique minivan Hyundai Starex conservée pour compatibilité avec les demandes antérieures.",
    transmission: "Automatique",
    fuelType: "Diesel",
    suitableUses: ["Arrivées de groupes à l’aéroport"],
    includedItems: ["Préparation du véhicule"],
    excludedItems: ["Carburant"],
  },
  "veh-wedding-bridal-fleet": {
    name: "Forfait Cortège Nuptial & Mariage",
    subtitle:
      "Combinaison multi-véhicules sur mesure adaptée aux cérémonies au Rwanda",
    description:
      "Fiche historique de forfait nuptial conservée pour compatibilité avec les demandes antérieures.",
    suitableUses: ["Cérémonies traditionnelles Gusaba"],
    includedItems: ["Coordination dédiée du cortège"],
    excludedItems: ["Compositions florales personnalisées"],
  },
};

const FR_SERVICE_VISUALS: Record<string, ServiceVisualTranslation> = {
  "car-rental": {
    alt: "Remise de clés pour location de voiture devant un SUV noir de luxe à Kigali",
    badge: "Journée & Séjours",
    fleetTag: "SUV · Berlines · 4x4",
    highlights: [
      "Trajets à Kigali et dans tout le pays",
      "Chauffeurs locaux vérifiés disponibles en option",
    ],
  },
  "airport-transfer": {
    alt: "Véhicule exécutif prêt pour une prise en charge à l’aéroport international de Kigali",
    badge: "Arrivées KGL 24/7",
    fleetTag: "Vol suivi · Accueil terminal",
    highlights: [
      "Suivi en direct des retards à KGL",
      "Accueil au terminal & gestion bagages",
    ],
  },
  "wedding-event": {
    alt: "Flotte coordonnée de SUV et berlines haut de gamme pour mariages et cérémonies",
    badge: "Flotte nuptiale & VIP",
    fleetTag: "Prado TXL · U8 · K5",
    highlights: [
      "Horaires coordonnés Gusaba & cortège",
      "Navettes Coaster invités en option",
    ],
  },
  "group-transport": {
    alt: "Van Toyota HiAce gris pour déplacements de groupes et familles au Rwanda",
    badge: "Vans groupes & familles",
    fleetTag: "HiAce 14 places · Vans",
    highlights: [
      "Places spacieuses & vaste compartiment bagages",
      "Conçu pour délégations & réunions de famille",
    ],
  },
  "corporate-transport": {
    alt: "Alignement de minibus Toyota Coaster blancs pour conférences et sommets",
    badge: "Sommets & Délégations",
    fleetTag: "Flotte Coaster · Protocole",
    highlights: [
      "Navettes synchronisées entre les sites",
      "Coordinateur dispatch dédié",
    ],
  },
  "chauffeur-service": {
    alt: "Chauffeur rwandais vérifié en uniforme devant un SUV exécutif noir brillant à Kigali",
    badge: "Chauffeurs vérifiés",
    fleetTag: "Contrôlés · Licenciés",
    highlights: [
      "Chauffeurs rwandais licenciés et contrôlés",
      "Protocole bilingue français, anglais & kinyarwanda",
    ],
  },
  apartments: {
    alt: "Salon d’appartement meublé lumineux et moderne à Kigali avec vue sur les collines verdoyantes",
    badge: "Séjours meublés à Kigali",
    fleetTag: "Courts & longs séjours · Prêts à vivre",
    highlights: [
      "Appartements propres et entièrement équipés à Kigali",
      "Association fluide avec accueil KGL & chauffeur vérifié",
    ],
  },
  fallback: {
    alt: "Véhicule de transport terrestre Travel Rwanda",
    badge: "Service de transport",
    fleetTag: "Flotte vérifiée",
    highlights: [
      "Support dispatch 24h/24 et 7j/7",
      "Devis clair avant chaque départ",
    ],
  },
};

const FR_ASSET_SLOTS: Record<string, AssetSlotTranslation> = {
  "fleet-weeding": {
    title: "Weeding",
    alt: "Cortège de mariage en Toyota Land Cruiser Prado noirs décorés de rubans blancs et verts et de fleurs",
    description:
      "Cortège de mariage composé de Toyota Land Cruiser Prado noirs décorés.",
  },
  "fleet-prius-v-hybrid": {
    title: "Toyota Prius v Hybride Noire",
    alt: "Toyota Prius v Hybride noir brillant surplombant la skyline de Kigali et le Convention Centre",
    description:
      "Photo extérieure principale de la Toyota Prius v Hybride noir brillant à Kigali.",
  },
  "fleet-corolla-silver": {
    title: "Toyota Corolla Argent",
    alt: "Berline Toyota Corolla argent roulant sur une route panoramique au milieu des collines de thé du Rwanda",
    description:
      "Photo extérieure principale de la berline Toyota Corolla argent au Rwanda.",
  },
  "fleet-safari-78": {
    title: "Toyota Land Cruiser 78 Safari 4x4",
    alt: "Toyota Land Cruiser 78 Safari 4x4 vert olive avec toit relevable panoramique et touristes devant un lac au Rwanda",
    description:
      "Photo extérieure principale du Toyota Land Cruiser 78 Safari 4x4 à toit relevable.",
  },
  "fleet-rav4-xle-hybrid": {
    title: "Toyota RAV4 XLE Hybride",
    alt: "Toyota RAV4 XLE Hybride AWD Blanc Nacré roulant à travers les collines verdoyantes du Rwanda",
    description:
      "Photo extérieure principale du Toyota RAV4 XLE Hybride AWD Blanc Nacré.",
  },
  "fleet-starex-silver": {
    title: "Van Hyundai Grand Starex Argent",
    alt: "Paire de vans passagers Hyundai Grand Starex argent porte coulissante ouverte devant un lodge des Virunga",
    description:
      "Photo extérieure principale des vans de tourisme Hyundai Grand Starex argent.",
  },
  "fleet-mercedes-c-class": {
    title: "Mercedes-Benz Classe C Berline Exécutive",
    alt: "Mercedes-Benz Classe C berline exécutive noir brillant devant le Kigali Convention Centre illuminé au crépuscule",
    description:
      "Photo extérieure principale de la Mercedes-Benz Classe C noire à Kigali.",
  },
  "fleet-dongfeng-vigo-ev": {
    title: "Dongfeng Vigo SUV Électrique",
    alt: "SUV 100 % électrique Dongfeng Vigo noir avec barre lumineuse LED au bord du lac Kivu au coucher du soleil",
    description:
      "Photo extérieure principale du SUV électrique Dongfeng Vigo (Nammi 06) noir.",
  },
  "fleet-prado-250": {
    title: "Toyota Land Cruiser Prado 250",
    alt: "Toyota Land Cruiser Prado série 250 4x4 noir brillant face aux volcans brumeux du Rwanda",
    description:
      "Photo extérieure principale du Toyota Land Cruiser Prado série 250 noir.",
  },
  "fleet-mercedes-v-class": {
    title: "Mercedes-Benz Classe V Salon VIP",
    alt: "Monospace exécutif Mercedes-Benz Classe V Salon VIP noir brillant à calandre style Maybach sur une avenue de Kigali",
    description:
      "Photo extérieure principale du Mercedes-Benz Classe V Salon VIP noir.",
  },
  "fleet-starex-black-fleet": {
    title: "Flotte Noire Hyundai Grand Starex",
    alt: "Flotte coordonnée de vans exécutifs Hyundai Grand Starex noir brillant devant un hôtel de luxe à Kigali au crépuscule",
    description:
      "Photo extérieure principale de la flotte noire Hyundai Grand Starex pour groupes.",
  },
  "fleet-land-cruiser-300": {
    title: "Toyota Land Cruiser 300 (V8)",
    alt: "Toyota Land Cruiser 300 (V8) 4x4 exécutif noir brillant TravelRwanda au coucher du soleil",
    description:
      "Photo extérieure principale du Toyota Land Cruiser 300 (V8) VIP noir brillant.",
  },
  "fleet-kia-sorento-xm": {
    title: "Kia Sorento (XM) SUV 7 places",
    alt: "Kia Sorento (XM) SUV 7 places noir brillant surplombant les collines brumeuses du Rwanda",
    description:
      "Photo extérieure principale du Kia Sorento (XM) noir sur une route panoramique au Rwanda.",
  },
  "brand-logo": {
    title: "Logo officiel de la marque",
    alt: "Travel Rwanda — Services de transport",
    description: "Logo officiel de l’entreprise.",
  },
  "hero-primary-vehicle": {
    title: "Véhicule principal d’accueil",
    alt: "Véhicule de transport premium Travel Rwanda au Rwanda",
    description:
      "Véhicule phare mis en scène dans un décor authentique du Rwanda (Kigali ou collines verdoyantes).",
  },
  "editorial-diaspora": {
    title: "Arrivées diaspora & voyages familiaux",
    alt: "Chauffeur Travel Rwanda accueillant des voyageurs de la diaspora avec leurs bagages devant un van et un SUV",
    description:
      "Illustre la sérénité du retour au Rwanda avec transfert aéroport et trajets familiaux organisés.",
  },
  "editorial-weddings": {
    title: "Cortège mariages & cérémonies",
    alt: "Cortège de transport pour mariage au Rwanda",
    description:
      "Véhicule nuptial ou cortège coordonné pour cérémonies Gusaba et mariages.",
  },
  "editorial-airport": {
    title: "Transfert Aéroport International de Kigali",
    alt: "Accueil transport à l’aéroport international de Kigali (KGL)",
    description:
      "Accueil chaleureux et professionnel et coordination de transfert à l’aéroport.",
  },
  "editorial-about": {
    title: "Opérations & équipe Travel Rwanda",
    alt: "Opérations de flotte Travel Rwanda à Kicukiro, Gahanga",
    description:
      "Présentation des opérations Travel Rwanda basées au Centre de Gahanga, Kicukiro.",
  },
  "service-car-rental": {
    title: "Location de voiture",
    alt: "Remise des clés de location de voiture devant un SUV haut de gamme",
    description: "Image principale du service Location de voiture.",
  },
  "service-airport-transfer": {
    title: "Transferts aéroport",
    alt: "Véhicule exécutif prêt sur la piste pour transfert à l’aéroport de Kigali",
    description: "Image principale du service Transferts aéroport.",
  },
  "service-wedding-event": {
    title: "Mariages & Cérémonies",
    alt: "Alignement de véhicules haut de gamme pour mariages et cérémonies",
    description: "Image principale du service Mariages & Cérémonies.",
  },
  "service-group-transport": {
    title: "Vans, Coasters & Transport de groupe",
    alt: "Van Toyota HiAce gris pour transport de groupe",
    description: "Image principale du service Vans & Transport de groupe.",
  },
  "service-corporate-transport": {
    title: "Transport d’entreprise & événements",
    alt: "Flotte de bus Toyota Coaster blancs pour conférences et entreprises",
    description:
      "Image principale du service Transport d’entreprise & événements.",
  },
  "service-chauffeur-service": {
    title: "Chauffeurs vérifiés & Service chauffeur",
    alt: "Chauffeur rwandais vérifié devant un SUV exécutif noir à Kigali",
    description:
      "Image principale du service Chauffeurs vérifiés & Service chauffeur.",
  },
  "service-apartments": {
    title: "Appartements meublés & Séjours",
    alt: "Salon d’appartement meublé moderne à Kigali avec vue sur les collines",
    description:
      "Image principale du service Appartements meublés & Séjours.",
  },
  "fleet-hilux-4x4": {
    title: "Toyota Hilux Double Cabine 4x4",
    alt: "Toyota Hilux Double Cabine 4x4 noir avec pare-chocs acier ARB et pneus tout-terrain sur une route de montagne au Rwanda",
    description:
      "Photo extérieure principale du pick-up d’expédition Toyota Hilux Double Cabine 4x4 noir au Rwanda.",
  },
  "fleet-yutong-54-coach": {
    title: "Autocar Exécutif Yutong 54 Places",
    alt: "Autocar de tourisme blanc TravelRwanda Yutong 54 places prêt au départ pour groupes",
    description:
      "Photo extérieure principale de l’autocar exécutif Yutong 54 places Travel Rwanda.",
  },
  "fleet-kia-k5-hybrid": {
    title: "Kia K5 Hybride Berline Exécutive",
    alt: "Berlines exécutives TravelRwanda Kia K5 Hybride Blanc Nacré et Noir Brillant",
    description:
      "Présentation extérieure des berlines Kia K5 Hybride Blanc Nacré et Noir Brillant.",
  },
  "fleet-hyundai-tucson-ix35": {
    title: "Hyundai Tucson ix35 SUV",
    alt: "Vues avant et profil du SUV Hyundai Tucson ix35 argent métallisé à Kigali",
    description:
      "Présentation extérieure avant et profil du SUV Hyundai Tucson ix35 argent.",
  },
  "fleet-txl-main": {
    title: "Toyota Land Cruiser Prado TXL",
    alt: "Toyota Land Cruiser Prado TXL 4x4 VIP noir brillant",
    description:
      "Photo extérieure showroom principale du Toyota Land Cruiser Prado TXL noir brillant.",
  },
  "fleet-prado-safari": {
    title: "Toyota Land Cruiser Prado 4x4 Expédition",
    alt: "Toyota Land Cruiser Prado 4x4 noir équipé de pare-chocs acier et pneus tout-terrain",
    description:
      "Photo extérieure du Toyota Land Cruiser Prado 4x4 version expédition.",
  },
  "fleet-yangwang-u8": {
    title: "Yangwang U8 Luxe 4x4",
    alt: "BYD Yangwang U8 4x4 de luxe bleu sarcelle Dragonstone",
    description:
      "Photo studio extérieure principale du SUV ultra-luxe BYD Yangwang U8.",
  },
  "fleet-byd-seal-u": {
    title: "BYD Seal U SUV Exécutif",
    alt: "SUV crossover exécutif BYD Seal U Ocean-Series argent métallisé",
    description:
      "Photo studio extérieure principale du BYD Seal U argent métallisé.",
  },
  "fleet-kia-k5-main": {
    title: "Kia K5 Berline Exécutive",
    alt: "Berline fastback Kia K5 2025 noire avec feux LED Star-Map",
    description:
      "Photo extérieure principale de la berline exécutive Kia K5 2025 noire.",
  },
  "fleet-kia-sorento-2025": {
    title: "Kia Sorento 2025 Exécutif",
    alt: "Kia Sorento Exécutif 2025 bleu ardoise avec feux de jour ambrés et jantes noires",
    description:
      "Photo extérieure principale du Kia Sorento Exécutif restylé 2025.",
  },
  "fleet-sorento-main": {
    title: "Kia Sorento SUV 7 places",
    alt: "SUV 3 rangées Kia Sorento 7 places bleu Pacifique",
    description:
      "Photo studio extérieure du Kia Sorento 7 places bleu Pacifique.",
  },
  "fleet-tucson-horizon": {
    title: "Hyundai Tucson Nouvelle Génération",
    alt: "SUV Hyundai Tucson nouvelle génération bronze métallisé à éclairage H-Edge",
    description:
      "Photo studio extérieure du Hyundai Tucson Art of Steel nouvelle génération.",
  },
  "fleet-tucson-main": {
    title: "Hyundai Tucson Hybride Rechargeable",
    alt: "SUV Hyundai Tucson Hybride Rechargeable AWD bleu nuit vue trois-quarts arrière",
    description:
      "Photo extérieure du Hyundai Tucson Hybride Rechargeable AWD bleu nuit.",
  },
  "fleet-hiace-main": {
    title: "Van Toyota HiAce Passagers",
    alt: "Van Toyota HiAce H200 toit surélevé 14 places gris métallisé",
    description: "Photo extérieure principale du van Toyota HiAce gris.",
  },
  "fleet-coaster-main": {
    title: "Bus Toyota Coaster",
    alt: "Alignement de minibus blancs Toyota Coaster prêts au départ pour groupes",
    description: "Photo extérieure principale de la flotte de bus Toyota Coaster.",
  },
  "fleet-v8-main": {
    title: "Toyota Land Cruiser V8",
    alt: "Toyota Land Cruiser V8 roulant au Rwanda",
    description: "Emplacement de référence historique pour Land Cruiser V8.",
  },
  "fleet-starex-main": {
    title: "Monospace Hyundai Starex",
    alt: "Monospace de flotte Hyundai Starex",
    description: "Emplacement de référence historique pour Hyundai Starex.",
  },
  "fleet-wedding-bridal": {
    title: "Véhicule de cortège nuptial",
    alt: "Cortège nuptial de mariage",
    description: "Emplacement de référence historique pour cortège nuptial.",
  },
  fallback: {
    title: "Emplacement d’image personnalisé",
    alt: "Véhicule ou service de transport Travel Rwanda",
    description: "Emplacement visuel personnalisé pour photo de la flotte.",
  },
};

export function localizeCategory(cat: Category, locale: Locale): Category {
  if (locale !== "fr") return cat;
  const tr = FR_CATEGORIES[cat.id];
  if (!tr) return cat;
  return {
    ...cat,
    name: tr.name,
    description: tr.description,
  };
}

export function localizeService(
  srv: ServiceItem,
  locale: Locale
): ServiceItem {
  if (locale !== "fr") return srv;
  const tr = FR_SERVICES[srv.id];
  if (!tr) return srv;
  return {
    ...srv,
    name: tr.name,
    shortSummary: tr.shortSummary,
    fullDescription: tr.fullDescription,
  };
}

export function localizeVehicle(v: Vehicle, locale: Locale): Vehicle {
  if (locale !== "fr") return v;
  const tr = FR_VEHICLES[v.id];
  if (!tr) return v;
  return {
    ...v,
    name: tr.name,
    subtitle: tr.subtitle,
    description: tr.description,
    transmission: v.transmission ? tr.transmission ?? v.transmission : null,
    fuelType: v.fuelType ? tr.fuelType ?? v.fuelType : null,
    suitableUses: tr.suitableUses,
    includedItems: tr.includedItems,
    excludedItems: tr.excludedItems,
  };
}

export function localizeServiceVisual(
  visual: ServiceVisual,
  slug: string,
  locale: Locale
): ServiceVisual {
  if (locale !== "fr") return visual;
  const tr = FR_SERVICE_VISUALS[slug] ?? FR_SERVICE_VISUALS.fallback;
  return {
    ...visual,
    alt: tr.alt,
    badge: tr.badge,
    fleetTag: tr.fleetTag,
    highlights: tr.highlights,
  };
}

export function localizeAssetSlot(slot: AssetSlot, locale: Locale): AssetSlot {
  if (locale !== "fr") return slot;
  const tr = FR_ASSET_SLOTS[slot.id] ?? FR_ASSET_SLOTS.fallback;
  return {
    ...slot,
    title: tr.title,
    alt: tr.alt,
    description: tr.description,
  };
}
