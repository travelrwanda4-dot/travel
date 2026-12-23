import React from "react";
import { repository } from "@/lib/repository";
import { getDictionary, type Locale } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n/server";

export async function JsonLdSchema({ locale }: { locale?: Locale } = {}) {
  const [activeLocale, settings] = await Promise.all([
    locale ? Promise.resolve(locale) : getServerLocale(),
    repository.getSettings(),
  ]);
  const dict = getDictionary(activeLocale);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://travelrwanda.rw";

  const schema = {
    "@context": "https://schema.org",
    "@type": "AutoRental",
    name: dict.metadata.jsonLdName,
    logo: `${siteUrl}/logo.png`,
    image: `${siteUrl}/logo.png`,
    description: dict.metadata.jsonLdDescription,
    url: siteUrl,
    inLanguage: activeLocale,
    telephone: Array.from(
      new Set(
        [settings.phonePrimary, settings.phoneSecondary]
          .filter((p): p is string => Boolean(p && p.trim()))
          .filter((p) => !p.replace(/[^\d]/g, "").endsWith("784129579"))
      )
    ),
    address: {
      "@type": "PostalAddress",
      streetAddress: "Gahanga Center",
      addressLocality: "Kicukiro",
      addressRegion: "Kigali",
      addressCountry: "RW",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: -1.9804,
      longitude: 30.1062,
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: "07:00",
        closes: "21:00",
      },
    ],
    priceRange: "RWF",
    areaServed: {
      "@type": "Country",
      name: "Rwanda",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
