import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Required for static export builds (GitHub Pages / Firebase Hosting).
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/login"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
