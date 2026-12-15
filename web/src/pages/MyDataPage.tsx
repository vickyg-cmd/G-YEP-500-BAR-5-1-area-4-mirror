import { Download, LoaderCircle, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Alert } from '../components/Alert.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { useServer } from '../session/use-server.ts';
import { useTexts } from '../translations/use-texts.ts';
import { useServerData } from '../workflows/use-server-data.ts';

export interface AccountDeletedState {
  /** The services that did not confirm the revocation. */
  notRevoked?: string[];
}

export function MyDataPage() {
  const page = useTexts().myDataPage;
  return (
    <>
      <PageHeader title={page.title} description={page.description} />
      <ExportSection />
      <DeleteSection />
    </>
  );
}

function ExportSection() {
  const page = useTexts().myDataPage;
  const callWithSession = useServer();
  const [state, setState] = useState<'ready' | 'loading' | 'failed'>('ready');

  async function download() {
    setState('loading');
    try {
      const data = await callWithSession<unknown>('/auth/me/export');
      saveFile('area-data.json', JSON.stringify(data, null, 2));
      setState('ready');
    } catch {
      setState('failed');
    }
  }

  return (
    <section className="card my-data">
      <h2>{page.exportTitle}</h2>
      <p>{page.exportText}</p>
      {state === 'failed' && (
        <Alert tone="danger" isAnnounced>
          {page.exportFailed}
        </Alert>
      )}
      <button
        type="button"
        className="button button--secondary"
        onClick={() => void download()}
        disabled={state === 'loading'}
      >
        {state === 'loading' ? (
          <LoaderCircle className="spinner" size={16} aria-hidden="true" />
        ) : (
          <Download size={16} aria-hidden="true" />
        )}
        {page.exportButton}
      </button>
    </section>
  );
}

/** Two steps: a button, then typing the email, as nothing can be undone. */
function DeleteSection() {
  const page = useTexts().myDataPage;
  const callWithSession = useServer();
  const navigate = useNavigate();
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [user] = useServerData<{ email: string }>('/auth/me');
  const [isAsking, setIsAsking] = useState(false);
  const [typed, setTyped] = useState('');
  const [state, setState] = useState<'ready' | 'loading' | 'failed'>('ready');

  // The button that had the focus is gone.
  useEffect(() => {
    if (isAsking) {
      input.current?.focus();
    }
  }, [isAsking]);

  const email = user.status === 'loaded' ? user.data.email : undefined;
  const isConfirmed =
    email !== undefined && typed.trim().toLowerCase() === email;

  async function deleteAccount(event: FormEvent) {
    event.preventDefault();
    if (!isConfirmed) {
      return;
    }
    setState('loading');
    try {
      const { notRevoked } = await callWithSession<{ notRevoked: string[] }>(
        '/auth/me',
        { method: 'DELETE' },
      );
      const next: AccountDeletedState = { notRevoked };
      // That page ends the session: without one, this page opens /login.
      await navigate('/account-deleted', { replace: true, state: next });
    } catch {
      setState('failed');
    }
  }

  return (
    <section className="card my-data">
      <h2>{page.deleteTitle}</h2>
      <p>{page.deleteText}</p>
      {!isAsking ? (
        <button
          type="button"
          className="button button--danger"
          onClick={() => setIsAsking(true)}
        >
          <Trash2 size={16} aria-hidden="true" />
          {page.deleteButton}
        </button>
      ) : (
        <form onSubmit={(event) => void deleteAccount(event)}>
          <div className="field">
            <label htmlFor={inputId}>{page.typeEmail(email ?? '…')}</label>
            <input
              id={inputId}
              ref={input}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
            />
          </div>
          {(state === 'failed' || user.status === 'failed') && (
            <Alert tone="danger" isAnnounced>
              {page.deleteFailed}
            </Alert>
          )}
          <div className="my-data__actions">
            <button
              type="button"
              className="button button--secondary"
              onClick={() => {
                setIsAsking(false);
                setTyped('');
              }}
              disabled={state === 'loading'}
            >
              {page.cancel}
            </button>
            <button
              type="submit"
              className="button button--danger"
              disabled={!isConfirmed || state === 'loading'}
            >
              {page.confirmDelete}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

function saveFile(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
