import { getLocales } from 'expo-localization';
import { en } from './en';
import { fi } from './fi';

const translations = { en, fi } as const;
type Locale = keyof typeof translations;

const deviceLocale = getLocales()[0]?.languageCode ?? 'en';
const locale: Locale = deviceLocale in translations ? (deviceLocale as Locale) : 'en';

export const t = translations[locale];
