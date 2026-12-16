import { useEffect, useState, type ReactNode } from 'react';
import { english } from './english.ts';
import { spanish } from './spanish.ts';
import { LanguageContext, type Language } from './use-language.ts';
import { TextsContext } from './use-texts.ts';

const languages: Record<Language, typeof english> = { en: english, es: spanish };

function browserLanguage(): Language {
  return navigator.language.startsWith('es') ? 'es' : 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(browserLanguage);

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
