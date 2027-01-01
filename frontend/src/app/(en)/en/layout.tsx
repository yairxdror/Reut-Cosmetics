import type { ReactNode } from "react";
import RootDocument, { SiteFrame } from "@/components/RootDocument";
import EnglishLanguageProvider from "@/context/EnglishLanguageProvider";
import { SITE_METADATA } from "@/lib/pageMetadata";
import { SITE_VIEWPORT } from "@/lib/siteViewport";

export const metadata = SITE_METADATA;
export const viewport = SITE_VIEWPORT;

// The English copy of every public page, under /en. Each page file here only
// gives the Hebrew one's component its English title and description.
export default function EnglishLayout({ children }: { children: ReactNode }) {
  return (
    <RootDocument language="en">
      <EnglishLanguageProvider>
        <SiteFrame>{children}</SiteFrame>
      </EnglishLanguageProvider>
    </RootDocument>
  );
}
