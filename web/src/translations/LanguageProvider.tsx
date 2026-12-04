import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { english } from './english.ts';
import { spanish } from './spanish.ts';
import { TextsContext } from './use-texts.ts';

export type Language = 'en' | 'es';

const languages: Record<Language, typeof english> = { en: english, es: spanish };

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => undefined,
});

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('en');

  // A screen reader picks its pronunciation from this (WCAG 3.1.1).
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      <TextsContext.Provider value={languages[language]}>
        {children}
      </TextsContext.Provider>
    </LanguageContext.Provider>
  );
}
