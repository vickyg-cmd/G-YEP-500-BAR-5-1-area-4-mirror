import { LoaderCircle } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { ApiError, SERVER_UNREACHABLE_STATUS } from '../api/api-error.ts';
import { Alert } from '../components/Alert.tsx';
import { FieldError } from '../components/FieldError.tsx';
import { useTexts } from '../translations/use-texts.ts';

export interface Credentials {
  email: string;
  password: string;
}

interface CredentialsFormProps {
  submitLabel: string;
  /** "current-password" to log in, "new-password" to register: password managers read it. */
  passwordAutoComplete: 'current-password' | 'new-password';
  passwordHint?: string;
  /** The text shown for a 401 (the login page's "wrong email or password"). */
  refusedMessage?: string;
  onSubmit: (credentials: Credentials) => Promise<void>;
}

type FieldName = keyof Credentials;

/**
 * The email and password form of the login and register pages. A field error
 * from the server is shown under its field and linked to it with
 * aria-describedby, so a screen reader reads it with the field.
 */
export function CredentialsForm({
  submitLabel,
  passwordAutoComplete,
  passwordHint,
  refusedMessage,
  onSubmit,
}: CredentialsFormProps) {
  const texts = useTexts();
  const ids = useFieldIds();
  const [credentials, setCredentials] = useState<Credentials>({
    email: '',
    password: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [formError, setFormError] = useState<string>();
  const [isSending, setIsSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSending(true);
    setFieldErrors({});
    setFormError(undefined);
    try {
      await onSubmit(credentials);
    } catch (error) {
      const shown = describeError(error, texts, refusedMessage);
      setFieldErrors(shown.fieldErrors);
      setFormError(shown.formError);
      setIsSending(false);
    }
  }

  function change(field: FieldName, value: string) {
    setCredentials((current) => ({ ...current, [field]: value }));
  }

  return (
    // noValidate: the server is the one source of the rules, and its messages
    // are shown the same way in every browser.
    <form onSubmit={(event) => void submit(event)} noValidate>
      {formError && (
        <Alert tone="danger" isAnnounced>
          {formError}
        </Alert>
      )}

      <div className="field">
        <label htmlFor={ids.email}>{texts.credentialsForm.email}</label>
        <input
          id={ids.email}
          name="email"
          type="email"
          autoComplete="email"
          required
          value={credentials.email}
          onChange={(event) => change('email', event.target.value)}
          aria-invalid={fieldErrors.email ? true : undefined}
          aria-describedby={fieldErrors.email ? ids.emailError : undefined}
        />
        {fieldErrors.email && (
          <FieldError id={ids.emailError} message={fieldErrors.email} />
        )}
      </div>

      <div className="field">
        <label htmlFor={ids.password}>{texts.credentialsForm.password}</label>
        <input
          id={ids.password}
          name="password"
          type="password"
          autoComplete={passwordAutoComplete}
          required
          value={credentials.password}
          onChange={(event) => change('password', event.target.value)}
          aria-invalid={fieldErrors.password ? true : undefined}
          aria-describedby={
            joinIds(
              passwordHint ? ids.passwordHint : undefined,
              fieldErrors.password ? ids.passwordError : undefined,
            )
          }
        />
        {passwordHint && (
          <span id={ids.passwordHint} className="field__hint">
            {passwordHint}
          </span>
        )}
        {fieldErrors.password && (
          <FieldError id={ids.passwordError} message={fieldErrors.password} />
        )}
      </div>

      <button
        type="submit"
        className="button button--primary button--wide"
        disabled={isSending}
      >
        {isSending && (
          <LoaderCircle className="spinner" size={16} aria-hidden="true" />
        )}
        {isSending ? texts.credentialsForm.sending : submitLabel}
      </button>
    </form>
  );
}

function useFieldIds() {
  const base = useId();
  return {
    email: `${base}-email`,
    emailError: `${base}-email-error`,
    password: `${base}-password`,
    passwordHint: `${base}-password-hint`,
    passwordError: `${base}-password-error`,
  };
}

function joinIds(...ids: (string | undefined)[]): string | undefined {
  const present = ids.filter(Boolean);
  return present.length > 0 ? present.join(' ') : undefined;
}

function describeError(
  error: unknown,
  texts: ReturnType<typeof useTexts>,
  refusedMessage: string | undefined,
): { fieldErrors: Partial<Record<FieldName, string>>; formError?: string } {
  if (!(error instanceof ApiError)) {
    return { fieldErrors: {}, formError: texts.errors.unexpected };
  }
  if (error.statusCode === SERVER_UNREACHABLE_STATUS) {
    return { fieldErrors: {}, formError: texts.errors.serverUnreachable };
  }
  if (error.statusCode === 401 && refusedMessage) {
    return { fieldErrors: {}, formError: refusedMessage };
  }
  const fieldErrors: Partial<Record<FieldName, string>> = {};
  for (const fieldError of error.fieldErrors) {
    if (fieldError.path === 'email' || fieldError.path === 'password') {
      fieldErrors[fieldError.path] ??= fieldError.message;
    }
  }
  // A 400 about a field this form does not have, or any other refusal.
  const formError =
    Object.keys(fieldErrors).length > 0 ? undefined : texts.errors.unexpected;
  return { fieldErrors, formError };
}
