"use client";

import type { ReactNode } from "react";
import { LanguageProvider, registerDictionary } from "@/context/LanguageContext";
import { en } from "@/translations/en";

// For the pages under /en only: importing this brings the English text along,
// which the Hebrew pages don't need.
registerDictionary("en", en);

export default function EnglishLanguageProvider({ children }: { children: ReactNode }) {
  return <LanguageProvider pageLanguage="en">{children}</LanguageProvider>;
}
