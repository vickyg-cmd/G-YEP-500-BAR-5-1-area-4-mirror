import { useTexts } from '../translations/use-texts.ts';
import { PageTitle } from './PageTitle.tsx';

export function RegisterPage() {
  const texts = useTexts();
  return <PageTitle title={texts.registerPage.title} />;
}
