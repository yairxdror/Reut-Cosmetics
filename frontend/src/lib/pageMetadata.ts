import type { Metadata } from "next";
import { localizePath, type Language, type PublicPath } from "@/lib/language";
import { SITE_URL } from "@/lib/site";

// The title and description of each public page, for search results, the
// browser tab and shared links; they aren't shown on the page. They name what
// people search for (the service and the city) and say only what the page
// says. The Hebrew titles carry English too, since a visitor who chose English
// reads those pages in English.
const PAGES: Record<PublicPath, Record<Language, { title: string; description: string }>> = {
  "/": {
    he: {
      title: "איפור קבוע ועיצוב גבות בירושלים | רעות קוסמטיקה Reut Cosmetics",
      description:
        "רעות קוסמטיקה (קוסמטיקס) בירושלים: איפור קבוע, עיצוב גבות, איפור כלות וערב, שעווה בפנים וקורסי הכשרה אישיים.",
    },
    en: {
      title: "Permanent Makeup & Eyebrow Design in Jerusalem | Reut Cosmetics",
      description:
        "Reut Cosmetics in Jerusalem: permanent makeup, eyebrow design, bridal and evening makeup, facial waxing and one-on-one training courses.",
    },
  },
  "/permanent-makeup": {
    he: {
      title: "איפור קבוע בירושלים · Permanent Makeup",
      description:
        "איפור קבוע בירושלים: גבות (מיקרובליידינג), אייליינר וקו תחתון במראה טבעי ומדויק. ייעוץ אישי לפני הטיפול, ותיקון עדין כחודש אחרי הפגישה הראשונה.",
    },
    en: {
      title: "Permanent Makeup in Jerusalem",
      description:
        "Permanent makeup in Jerusalem: natural, precise brows (microblading), eyeliner and lower lash line. Personal consultation first, and a light correction about a month later.",
    },
  },
  "/eyebrow-design": {
    he: {
      title: "עיצוב גבות בירושלים · Eyebrow Design",
      description:
        "עיצוב גבות בירושלים: ניקוי ועיצוב בשעווה בהתאמה לתווי הפנים, ומתי עדיף איפור קבוע. איך בוחרים את מה שמתאים לך, אצל Reut Cosmetics.",
    },
    en: {
      title: "Eyebrow Design in Jerusalem",
      description:
        "Eyebrow design in Jerusalem: brow shaping with wax to suit your features, and when permanent makeup is the better choice.",
    },
  },
  "/bridal-makeup": {
    he: {
      title: "איפור כלות וערב בירושלים · Bridal & Evening Makeup",
      description:
        "איפור כלות וערב בירושלים, מותאם אישית למראה שלך, לשמלה ולתאורת האירוע, כך שיחזיק לאורך כל הערב. לחתונה, לאירוסין ולכל אירוע מיוחד.",
    },
    en: {
      title: "Bridal & Evening Makeup in Jerusalem",
      description:
        "Bridal and evening makeup in Jerusalem, tailored to your look, your dress and the lighting of the event, so it lasts all evening.",
    },
  },
  "/facial-waxing": {
    he: {
      title: "שעווה בפנים ועיצוב גבות בירושלים · Facial Waxing",
      description:
        "שעווה בפנים בירושלים: עיצוב וניקוי גבות, שפה עליונה, סנטר ולחיים. טיפול נקי ומדויק, בעדינות לעור הרגיש של הפנים.",
    },
    en: {
      title: "Facial Waxing in Jerusalem",
      description:
        "Facial waxing in Jerusalem: eyebrows, upper lip, chin and cheeks. Clean, precise and gentle on sensitive facial skin.",
    },
  },
  "/works": {
    he: {
      title: "עבודות: איפור קבוע, גבות ואיפור ערב בירושלים · Our Work",
      description:
        "תמונות של עבודות מהקליניקה של Reut Cosmetics בירושלים: איפור קבוע לגבות, עיצוב גבות, איפור כלות וערב. אפשר לסנן לפי סוג הטיפול.",
    },
    en: {
      title: "Our Work: Permanent Makeup & Brows in Jerusalem",
      description:
        "Photos of work done at the Reut Cosmetics clinic in Jerusalem: permanent makeup for brows, eyebrow design, bridal and evening makeup.",
    },
  },
  "/courses": {
    he: {
      title: "קורסי איפור קבוע ועיצוב גבות · Courses",
      description:
        "קורסי מיקרובליידינג ועיצוב גבות של Reut Cosmetics מירושלים. הכשרה פרטנית בליווי אישי צמוד, מהתאוריה ועד תרגול מעשי, בקצב וברמה שמתאימים לך.",
    },
    en: {
      title: "Permanent Makeup & Eyebrow Design Courses",
      description:
        "One-on-one microblading and eyebrow design courses by Reut Cosmetics of Jerusalem, from theory to hands-on practice, at your own pace and level.",
    },
  },
  "/faq": {
    he: {
      title: "שאלות ותשובות על איפור קבוע · FAQ",
      description:
        "כמה זמן מחזיק איפור קבוע, האם זה כואב, כמה מפגשים צריך, למי הוא לא מתאים ומה ההבדל בין השיטות. התשובות של Reut Cosmetics, ירושלים.",
    },
    en: {
      title: "Permanent Makeup FAQ",
      description:
        "How long permanent makeup lasts, whether it hurts, how many sessions it takes, who it does not suit and how the methods differ. Answers from Reut Cosmetics, Jerusalem.",
    },
  },
  "/care-instructions": {
    he: {
      title: "הוראות לטיפול אחרי איפור קבוע · Treatment Instructions",
      description:
        "איך מטפלים בעור אחרי איפור קבוע: הטיפול היומי בגבות, מה חשוב לדעת ומה קורה בכל שלב של ההחלמה. מדריך של Reut Cosmetics, ירושלים.",
    },
    en: {
      title: "Permanent Makeup Aftercare",
      description:
        "How to care for your skin after permanent makeup: daily brow care, what to know and what happens at each stage of healing. By Reut Cosmetics, Jerusalem.",
    },
  },
  "/health-declaration": {
    he: {
      title: "הצהרת בריאות · Health Declaration",
      description:
        "טופס הצהרת בריאות למילוי לפני טיפול ב-Reut Cosmetics, ירושלים. אפשר למלא אותו מראש מהטלפון או מהמחשב.",
    },
    en: {
      title: "Health Declaration",
      description:
        "The health declaration form to fill out before a treatment at Reut Cosmetics, Jerusalem. You can complete it in advance on your phone or computer.",
    },
  },
  "/privacy-policy": {
    he: {
      title: "מדיניות פרטיות · Privacy Policy",
      description:
        "איזה מידע אוסף האתר של Reut Cosmetics, למה הוא משמש, כמה זמן הוא נשמר ומהן הזכויות שלך.",
    },
    en: {
      title: "Privacy Policy",
      description:
        "What information the Reut Cosmetics site collects, what it is used for, how long it is kept and what your rights are.",
    },
  },
  "/terms": {
    he: {
      title: "תנאי שימוש · Terms of Use",
      description:
        "תנאי השימוש באתר ובשירותים של Reut Cosmetics, ירושלים.",
    },
    en: {
      title: "Terms of Use",
      description:
        "The terms of use of the Reut Cosmetics site and services, Jerusalem.",
    },
  },
  "/accessibility": {
    he: {
      title: "הצהרת נגישות · Accessibility Statement",
      description:
        "התאמות הנגישות באתר של Reut Cosmetics, הנגישות של הקליניקה בירושלים ודרכי פנייה בנושא נגישות.",
    },
    en: {
      title: "Accessibility Statement",
      description:
        "Accessibility features of the Reut Cosmetics site, the accessibility of the clinic in Jerusalem and how to contact us about it.",
    },
  },
};

export function pageMetadata(path: PublicPath, language: Language): Metadata {
  const { title, description } = PAGES[path][language];
  const url = localizePath(path, language);
  return {
    // The home page's title already ends with the business's name.
    title: path === "/" ? { absolute: title } : title,
    description,
    alternates: {
      // The page's own address at SITE_URL, whichever address it was opened at.
      canonical: url,
      languages: { he: path, en: localizePath(path, "en"), "x-default": path },
    },
    // The preview of a link shared on WhatsApp, Facebook and the like.
    openGraph: {
      type: "website",
      siteName: "Reut Cosmetics",
      title: path === "/" ? title : `${title} | Reut Cosmetics`,
      description,
      url,
      locale: language === "he" ? "he_IL" : "en_US",
      images: [
        {
          url: "/opengraph-image.jpg",
          width: 1200,
          height: 630,
          alt: language === "he" ? "Reut Cosmetics: איפור קבוע, עיצוב גבות ואיפור כלות וערב בירושלים" : "Reut Cosmetics, Jerusalem",
        },
      ],
    },
  };
}

// What every page shares.
export const SITE_METADATA: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Reut Cosmetics", template: "%s | Reut Cosmetics" },
  twitter: { card: "summary_large_image" },
  appleWebApp: {
    capable: true,
    title: "Reut Cosmetics",
    statusBarStyle: "black-translucent",
  },
  // Google Search Console domain-ownership verification — do not remove,
  // it keeps the site verified there even after the initial check passes.
  verification: {
    google: "mi0lRb-iOTedfUQfW2QVjuc7J9hhmJJqWdobtLAqsCY",
  },
};
