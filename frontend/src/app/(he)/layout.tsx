import type { ReactNode } from "react";
import RootDocument, { SiteFrame } from "@/components/RootDocument";
import { LanguageProvider } from "@/context/LanguageContext";
import { SITE_METADATA } from "@/lib/pageMetadata";
import { SITE_VIEWPORT } from "@/lib/siteViewport";

export const metadata = SITE_METADATA;
export const viewport = SITE_VIEWPORT;

export default function HebrewLayout({ children }: { children: ReactNode }) {
  return (
    <RootDocument language="he">
      <LanguageProvider pageLanguage="he">
        <SiteFrame>{children}</SiteFrame>
      </LanguageProvider>
    </RootDocument>
  );
}
