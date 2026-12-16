import { Link } from 'react-router';
import { PageTitle } from '../components/PageTitle.tsx';
import { useTexts } from '../translations/use-texts.ts';

// Sample screen: the server does not send confirmation emails yet.
export function ConfirmPage() {
  const texts = useTexts();
  const page = texts.confirmPage;
  return (
    <div className="auth">
      <div className="auth-card">
        <PageTitle title={page.title} />
        <p className="auth-card__intro">{page.text}</p>
        <button type="button" className="button button--secondary button--wide" aria-disabled="true">
          {page.sendAgain}
        </button>
        <p className="auth-card__footer">
          <Link to="/login">{page.backToLogin}</Link>
        </p>
      </div>
    </div>
  );
}
