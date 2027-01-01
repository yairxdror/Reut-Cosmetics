import type { Metadata } from "next";
import NotFoundMessage from "@/components/NotFoundMessage";
import RootDocument, { SiteFrame } from "@/components/RootDocument";
import { LanguageProvider } from "@/context/LanguageContext";
import { SITE_METADATA } from "@/lib/pageMetadata";
import { SITE_VIEWPORT } from "@/lib/siteViewport";

export const metadata: Metadata = { ...SITE_METADATA, title: "הדף לא נמצא · Page not found | Reut Cosmetics" };
export const viewport = SITE_VIEWPORT;

export default function GlobalNotFound() {
  return (
    <RootDocument language="he">
      <LanguageProvider pageLanguage="he">
        <SiteFrame>
          <NotFoundMessage />
        </SiteFrame>
      </LanguageProvider>
    </RootDocument>
  );
}
