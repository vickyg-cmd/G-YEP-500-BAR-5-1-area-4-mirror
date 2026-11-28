import i18next from 'i18next';
import { createRoot } from 'react-dom/client';
import { initReactI18next, useTranslation } from 'react-i18next';
import { english } from './react-i18next-texts.ts';

await i18next.use(initReactI18next).init({
  lng: 'en',
  resources: { en: { translation: english } },
});

function App() {
  const { t } = useTranslation();
  return <h1>{t('login.title')}</h1>;
}

createRoot(document.getElementById('root')!).render(<App />);
