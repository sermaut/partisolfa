import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ptFr } from "@/lib/translations";

export type Language = "pt" | "fr";
type LanguageContextValue = { language: Language; setLanguage: (language: Language) => void; t: (pt: string, fr?: string) => string };

const LanguageContext = createContext<LanguageContextValue | null>(null);
const STORAGE_KEY = "partisolfa-language";

function detectLanguage(): Language {
  if (typeof navigator === "undefined") return "pt";
  return navigator.language.toLowerCase().startsWith("fr") ? "fr" : "pt";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window === "undefined") return "pt";
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === "fr" || saved === "pt" ? saved : detectLanguage();
    } catch {
      return detectLanguage();
    }
  });

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The selected language still applies for the current session.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === "fr" ? "fr" : "pt";
  }, [language]);

  const t = useCallback((pt: string, fr?: string) => language === "fr" ? (fr ?? ptFr[pt] ?? pt) : pt, [language]);
  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}