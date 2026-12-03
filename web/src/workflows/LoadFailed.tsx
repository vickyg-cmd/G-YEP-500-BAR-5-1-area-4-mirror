import { RotateCw, TriangleAlert } from 'lucide-react';
import { ApiError, SERVER_UNREACHABLE_STATUS } from '../api/api-error.ts';
import { useTexts } from '../translations/use-texts.ts';

/** Why a page could not load its data. A 401 never shows: it opens /login. */
export function LoadFailed({ error }: { error: ApiError | undefined }) {
  const texts = useTexts();
  const message =
    error?.statusCode === SERVER_UNREACHABLE_STATUS
      ? texts.errors.serverUnreachable
      : texts.errors.unexpected;
  return (
    <div className="card empty-state empty-state--danger">
      <span className="empty-state__icon" aria-hidden="true">
        <TriangleAlert size={22} />
      </span>
      <h2>{texts.errors.title}</h2>
      <p role="alert" className="empty-state__text">
        {message}
      </p>
      {/* A full reload asks the server for everything again. */}
      <button type="button" className="button button--primary" onClick={() => window.location.reload()}>
        <RotateCw size={16} aria-hidden="true" />
        {texts.errors.tryAgain}
      </button>
    </div>
  );
}
