import { getLocales } from 'expo-localization';
import { en } from './en';
import { es } from './es';

const translations = { en, es } as const;
type Locale = keyof typeof translations;

const deviceLocale = getLocales()[0]?.languageCode ?? 'en';
const locale: Locale = deviceLocale in translations ? (deviceLocale as Locale) : 'en';

export const t = translations[locale];
