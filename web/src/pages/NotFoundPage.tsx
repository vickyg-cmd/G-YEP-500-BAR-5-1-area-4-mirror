import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router';
import { useTexts } from '../translations/use-texts.ts';
import { PageTitle } from '../components/PageTitle.tsx';

export function NotFoundPage() {
  const texts = useTexts();
  return (
    <div className="card empty-state">
      <span className="empty-state__icon" aria-hidden="true">
        <Compass size={22} />
      </span>
      <PageTitle title={texts.notFoundPage.title} />
      <p className="empty-state__text">{texts.notFoundPage.text}</p>
      <Link to="/workflows" className="button button--secondary">
        <ArrowLeft size={16} aria-hidden="true" />
        {texts.notFoundPage.linkToWorkflows}
      </Link>
    </div>
  );
}
