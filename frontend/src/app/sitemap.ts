import type { MetadataRoute } from "next";
import { PUBLIC_PATHS, localizePath } from "@/lib/language";
import { SITE_URL } from "@/lib/site";

// Required for static export builds (GitHub Pages / Firebase Hosting).
export const dynamic = "force-static";

const address = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`;

// Every public page in both languages, each naming the other.
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.flatMap((path) => {
    const languages = { he: address(path), en: address(localizePath(path, "en")) };
    return [languages.he, languages.en].map((url) => ({
      url,
      lastModified: new Date(),
      alternates: { languages },
    }));
  });
}
