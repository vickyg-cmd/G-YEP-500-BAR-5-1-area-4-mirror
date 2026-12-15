import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { Alert } from '../components/Alert.tsx';
import { PageTitle } from '../components/PageTitle.tsx';
import { useSession } from '../session/session-context.ts';
import { useTexts } from '../translations/use-texts.ts';
import type { AccountDeletedState } from './MyDataPage.tsx';

export function AccountDeletedPage() {
  const page = useTexts().accountDeletedPage;
  const { endSession } = useSession();
  const state = useLocation().state as AccountDeletedState | null;
  const isDeleted = state !== null;
  const notRevoked = state?.notRevoked ?? [];

  // Only after a deletion: opening this address by hand logs nobody out.
  useEffect(() => {
    if (isDeleted) {
      endSession();
    }
  }, [isDeleted, endSession]);

  return (
    <div className="card empty-state">
      <PageTitle title={page.title} />
      <p className="empty-state__text">{page.text}</p>
      {notRevoked.length > 0 && (
        <Alert tone="info" isAnnounced>
          {page.notRevoked(notRevoked.join(', '))}
        </Alert>
      )}
      <Link to="/register">{page.linkToRegister}</Link>
    </div>
  );
}
