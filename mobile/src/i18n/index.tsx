import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { en } from './en';
import { es } from './es';

const translations = { en, es } as const;
export type Language = keyof typeof translations;
const KEY_LANGUAGE = 'language';

const deviceLanguage = getLocales()[0]?.languageCode ?? 'en';
const defaultLanguage: Language = deviceLanguage in translations ? (deviceLanguage as Language) : 'en';

const LanguageContext = createContext<{ language: Language; setLanguage: (language: Language) => void }>({
  language: defaultLanguage,
  setLanguage: () => undefined,
});

/** The device's language, unless the user chose one in the settings. */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setState] = useState<Language>(defaultLanguage);

  useEffect(() => {
    AsyncStorage.getItem(KEY_LANGUAGE).then((saved) => {
      if (saved === 'en' || saved === 'es') setState(saved);
    });
  }, []);

  function setLanguage(next: Language) {
    setState(next);
    void AsyncStorage.setItem(KEY_LANGUAGE, next);
  }

  return <LanguageContext.Provider value={{ language, setLanguage }}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);

export const useT = () => translations[useContext(LanguageContext).language];
