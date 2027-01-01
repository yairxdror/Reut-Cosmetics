"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  LANGUAGE_COOKIE_NAME,
  LANGUAGE_RESTORING_CLASS,
  readSavedLanguage,
  type Language,
} from "@/lib/language";
import { API_BASE_URL, fetchSiteContent, type LegalPage } from "@/lib/api";
import type { EditableImageKey, EditableTextKey } from "@/lib/editableContent";
import { he, type TranslationKey } from "@/translations/he";

export type { Language, TranslationKey };
const LANGUAGE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

type Strings = Record<TranslationKey, string>;
type TextOverrides = Partial<Record<TranslationKey, { he: string; en: string }>>;
type ImageOverrides = Partial<Record<EditableImageKey, string>>;

// Hebrew ships with every page. The pages under /en bring the English text with
// them (see EnglishLanguageProvider); anywhere else it is its own chunk, downloaded the first time it
// is needed and then kept by the browser like any /_next/static file (cached
// for a year, see firebase.json), so a Hebrew visitor never downloads English.
const dictionaries: Partial<Record<Language, Strings>> = { he };
const dictionaryLoaders: Record<Language, () => Promise<Strings>> = {
  he: async () => he,
  en: async () => (await import("@/translations/en")).en,
};
const dictionaryRequests: Partial<Record<Language, Promise<Strings>>> = {};

// For text that came with the page itself.
export function registerDictionary(language: Language, strings: Strings) {
  dictionaries[language] = strings;
}

// Downloads a language's text once (concurrent calls share the request). A
// failed download is forgotten so the next call tries again.
export function loadLanguage(language: Language): Promise<Strings> {
  const loaded = dictionaries[language];
  if (loaded) return Promise.resolve(loaded);
  dictionaryRequests[language] ??= dictionaryLoaders[language]().then(
    (strings) => {
      dictionaries[language] = strings;
      notifyLanguageListeners();
      return strings;
    },
    (error: unknown) => {
      delete dictionaryRequests[language];
      throw error;
    }
  );
  return dictionaryRequests[language];
}

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
  // The Hebrew text, whatever language the visitor reads.
  getHebrewText: (key: TranslationKey) => string;
  // Both languages of an editable text, for the admin editor. Downloads the
  // English text first if this visitor hasn't needed it yet.
  loadTextPair: (key: EditableTextKey) => Promise<{ he: string; en: string }>;
  getImageUrl: (key: EditableImageKey) => string | undefined;
  applyTextOverride: (key: EditableTextKey, he: string, en: string) => void;
  applyImageOverride: (key: EditableImageKey, url: string) => void;
  getPageLastUpdated: (page: LegalPage) => string | undefined;
  applyPageLastUpdated: (page: LegalPage, isoDate: string) => void;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

// The current language is kept outside React: in the language cookie (so it
// survives reloads), plus this in-memory copy so switching still works when
// cookies are blocked.
let chosenLanguage: Language | null = null;
const languageListeners = new Set<() => void>();

function subscribeToLanguage(listener: () => void) {
  languageListeners.add(listener);
  return () => {
    languageListeners.delete(listener);
  };
}

function notifyLanguageListeners() {
  languageListeners.forEach((listener) => listener());
}

// The chosen language, once its text has arrived; until then, or when none was
// chosen, the one the page was built in.
function getLanguage(pageLanguage: Language): Language {
  const wanted = chosenLanguage ?? readSavedLanguage() ?? pageLanguage;
  return dictionaries[wanted] ? wanted : pageLanguage;
}

// A visitor who chose English before gets its text requested as soon as this
// module runs, before hydration, so the page (hidden meanwhile by the inline
// script in RootDocument) turns English as early as possible.
if (typeof document !== "undefined") {
  const savedLanguage = readSavedLanguage();
  if (savedLanguage) loadLanguage(savedLanguage).catch(() => {});
}

// pageLanguage: the one the page was built in.
export function LanguageProvider({ pageLanguage, children }: { pageLanguage: Language; children: ReactNode }) {
  // Hydration renders the language the page was built in to match the HTML,
  // and React then re-renders with the saved choice once its text is here.
  // This is how a choice survives a reload; the inline script in RootDocument
  // hides the page until then, so the other language never flashes.
  const language = useSyncExternalStore(
    subscribeToLanguage,
    () => getLanguage(pageLanguage),
    () => pageLanguage
  );
  const [textOverrides, setTextOverrides] = useState<TextOverrides>({});
  const [imageOverrides, setImageOverrides] = useState<ImageOverrides>({});
  const [pageLastUpdated, setPageLastUpdated] = useState<Partial<Record<LegalPage, string>>>({});

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("no-transitions");
    root.lang = language;
    root.dir = language === "he" ? "rtl" : "ltr";
    // The page is now in the saved language — stop hiding it.
    if (language === readSavedLanguage()) root.classList.remove(LANGUAGE_RESTORING_CLASS);

    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        root.classList.remove("no-transitions");
      });
    });
    return () => cancelAnimationFrame(raf);
  }, [language]);

  // Admin-edited content layers on top of the static defaults above once
  // loaded. Production is a static export with no server behind it, so this
  // is the only way edited content can ever reach a visitor. A fetch
  // failure (backend unreachable) just leaves both maps empty, which falls
  // back to the fully static site exactly as it behaved before this existed.
  useEffect(() => {
    fetchSiteContent()
      .then((content) => {
        setTextOverrides(content.text as TextOverrides);
        setImageOverrides(content.images as ImageOverrides);
        if (content.pageLastUpdated) setPageLastUpdated(content.pageLastUpdated);
      })
      .catch(() => {});
  }, []);

  const setLanguage = useCallback((next: Language) => {
    chosenLanguage = next;
    document.cookie = `${LANGUAGE_COOKIE_NAME}=${next}; path=/; max-age=${LANGUAGE_COOKIE_MAX_AGE}; SameSite=Lax`;
    notifyLanguageListeners();
    // If this language's text isn't here yet, the page switches when it
    // arrives (loadLanguage notifies), or stays as it is if the download fails.
    loadLanguage(next).catch(() => {});
  }, []);

  const applyTextOverride = useCallback((key: EditableTextKey, he: string, en: string) => {
    setTextOverrides((prev) => ({ ...prev, [key]: { he, en } }));
  }, []);

  const applyImageOverride = useCallback((key: EditableImageKey, url: string) => {
    setImageOverrides((prev) => ({ ...prev, [key]: url }));
  }, []);

  const applyPageLastUpdated = useCallback((page: LegalPage, isoDate: string) => {
    setPageLastUpdated((prev) => ({ ...prev, [page]: isoDate }));
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: (key) => textOverrides[key]?.[language] ?? (dictionaries[language] ?? he)[key],
      getHebrewText: (key) => textOverrides[key]?.he ?? he[key],
      loadTextPair: async (key) => textOverrides[key] ?? { he: he[key], en: (await loadLanguage("en"))[key] },
      getImageUrl: (key) => {
        const path = imageOverrides[key];
        if (!path) return undefined;
        return /^https?:\/\//i.test(path) ? path : `${API_BASE_URL}${path}`;
      },
      applyTextOverride,
      applyImageOverride,
      getPageLastUpdated: (page) => pageLastUpdated[page],
      applyPageLastUpdated,
    }),
    [
      language,
      setLanguage,
      textOverrides,
      imageOverrides,
      applyTextOverride,
      applyImageOverride,
      pageLastUpdated,
      applyPageLastUpdated,
    ]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
