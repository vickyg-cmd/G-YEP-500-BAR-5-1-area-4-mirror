import { ApiError, SERVER_UNREACHABLE_STATUS } from '../api/api-error.ts';
import { Alert } from '../components/Alert.tsx';
import { useTexts } from '../translations/use-texts.ts';

/** Why a page could not load its data. A 401 never shows: it opens /login. */
export function LoadFailed({ error }: { error: ApiError | undefined }) {
  const texts = useTexts();
  const message =
    error?.statusCode === SERVER_UNREACHABLE_STATUS
      ? texts.errors.serverUnreachable
      : texts.errors.unexpected;
  return (
    <Alert tone="danger" isAnnounced>
      {message}
    </Alert>
  );
}
