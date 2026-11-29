import { useTexts } from '../translations/use-texts.ts';
import { PageTitle } from '../components/PageTitle.tsx';

export function LoginPage() {
  const texts = useTexts();
  return <PageTitle title={texts.loginPage.title} />;
}
