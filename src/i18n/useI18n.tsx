import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { TRANSLATIONS, type Lang, type TranslationDict } from "./translations";

const LANG_KEY = "pmt_lang";

function detectInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === "en" || saved === "vi") return saved;
    if (navigator.language.toLowerCase().startsWith("vi")) return "vi";
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return "en";
}

interface I18nContextValue {
  lang: Lang;
  t: TranslationDict;
  setLang: (next: Lang) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectInitialLang);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      t: TRANSLATIONS[lang],
      setLang: (next) => {
        setLangState(next);
        document.title = TRANSLATIONS[next].appName;
        try {
          localStorage.setItem(LANG_KEY, next);
        } catch {
          // Ignore storage errors
        }
      },
    }),
    [lang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
