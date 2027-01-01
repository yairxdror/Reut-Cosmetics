import { INSTAGRAM_URL, FACEBOOK_URL, PHONE_TEL_URL } from "@/lib/contact";
import { localizePath, type Language, type PublicPath } from "@/lib/language";

// The site's one official address. The same pages also open at the Firebase
// and GitHub addresses; every page names this one as the original, so search
// engines show only it.
export const SITE_URL = "https://reutycosmetics.top";

// What search engines read about the business itself (schema.org): kind,
// address, phone and services. Nothing here is shown on the page, and it must
// say only what the site says. Opening hours are missing on purpose: the site
// doesn't state any.
const BUSINESS_ID = `${SITE_URL}/#business`;
const HEBREW_NAMES = ["רעות קוסמטיקה", "רעות קוסמטיקס"];
const SERVICES: { path: PublicPath; he: string; en: string }[] = [
  { path: "/permanent-makeup", he: "איפור קבוע", en: "Permanent makeup" },
  { path: "/eyebrow-design", he: "עיצוב גבות", en: "Eyebrow design" },
  { path: "/bridal-makeup", he: "איפור כלות וערב", en: "Bridal and evening makeup" },
  { path: "/facial-waxing", he: "שעווה בפנים", en: "Facial waxing" },
  { path: "/courses", he: "קורסי איפור קבוע ועיצוב גבות", en: "Permanent makeup and eyebrow design courses" },
];

export function businessData(language: Language) {
  const hebrew = language === "he";
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BeautySalon",
        "@id": BUSINESS_ID,
        name: "Reut Cosmetics",
        alternateName: HEBREW_NAMES,
        url: SITE_URL,
        telephone: PHONE_TEL_URL.replace("tel:", ""),
        image: `${SITE_URL}/opengraph-image.jpg`,
        logo: `${SITE_URL}/icon-512.png`,
        founder: { "@type": "Person", name: hebrew ? "רעות יעקובי" : "Reut Yakobi" },
        address: {
          "@type": "PostalAddress",
          streetAddress: hebrew ? "משה רחמילביץ 34" : "34 Moshe Rachmilevitz Street",
          addressLocality: hebrew ? "ירושלים" : "Jerusalem",
          addressCountry: "IL",
        },
        sameAs: [INSTAGRAM_URL, FACEBOOK_URL],
        makesOffer: SERVICES.map((service) => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: service[language],
            url: `${SITE_URL}${localizePath(service.path, language)}`,
          },
        })),
      },
      {
        "@type": "WebSite",
        name: "Reut Cosmetics",
        alternateName: HEBREW_NAMES,
        url: SITE_URL,
        inLanguage: ["he", "en"],
        publisher: { "@id": BUSINESS_ID },
      },
    ],
  };
}
