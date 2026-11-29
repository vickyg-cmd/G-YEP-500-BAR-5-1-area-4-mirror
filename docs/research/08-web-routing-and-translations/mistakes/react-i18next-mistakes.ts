import i18next from 'i18next';
import { english } from '../candidates/react-i18next-texts.ts';

const french = {
  login: {},
};

await i18next.init({
  lng: 'fr',
  resources: { en: { translation: english }, fr: { translation: french } },
});

export const title: string = i18next.t('login.titel');
