import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Language } from '../types/story.ts';
import { UI_COPY } from './translations.ts';

const LANG_STORAGE_KEY = 'our_love_story_lang';

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  t: (typeof UI_COPY)[Language];
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'bn' || saved === 'en') {
      return saved;
    }
  } catch {
    // ignore storage access failure
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(readInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage access failure
    }
  }, [lang]);

  function setLang(next: Language) {
    setLangState(next);
  }

  const value: LanguageContextValue = {
    lang,
    setLang,
    t: UI_COPY[lang],
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
