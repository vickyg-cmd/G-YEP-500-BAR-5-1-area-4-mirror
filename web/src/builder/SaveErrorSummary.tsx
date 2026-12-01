import type { ApiError } from '../api/api-error.ts';
import { Alert } from '../components/Alert.tsx';
import { useTexts } from '../translations/use-texts.ts';

export function SaveErrorSummary({ error }: { error: ApiError }) {
  const texts = useTexts();
  return (
    <Alert tone="danger" isAnnounced>
      <p>{texts.builderPage.notSaved}</p>
      <ul>
        {error.fieldErrors.length === 0 ? (
          <li>{error.message}</li>
        ) : (
          error.fieldErrors.map((fieldError) => (
            <li key={`${fieldError.path} ${fieldError.message}`}>
              {`${fieldError.path}: ${fieldError.message}`}
            </li>
          ))
        )}
      </ul>
    </Alert>
  );
}
