import { Link } from 'react-router';
import { useTexts } from '../translations/use-texts.ts';
import { PageTitle } from '../components/PageTitle.tsx';

export function NotFoundPage() {
  const texts = useTexts();
  return (
    <>
      <PageTitle title={texts.notFoundPage.title} />
      <Link to="/workflows">{texts.notFoundPage.linkToWorkflows}</Link>
    </>
  );
}
