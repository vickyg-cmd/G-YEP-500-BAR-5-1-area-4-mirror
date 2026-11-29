import type { ApiError } from '../api/api-error.ts';
import { useTexts } from '../translations/use-texts.ts';

export function SaveErrorSummary({ error }: { error: ApiError }) {
  const texts = useTexts();
  return (
    <div role="alert">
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
    </div>
  );
}
