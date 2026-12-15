import { Plug, PlugZap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Alert } from '../components/Alert.tsx';
import { Loading } from '../components/Loading.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { useServer } from '../session/use-server.ts';
import { useTexts } from '../translations/use-texts.ts';
import { LoadFailed } from '../workflows/LoadFailed.tsx';
import { useServerData } from '../workflows/use-server-data.ts';

interface ServiceSummary {
  id: string;
  name: string;
  available: boolean;
  connected: boolean;
}

export function ServicesPage() {
  const texts = useTexts();
  const callWithSession = useServer();
  const [loaded, setServices] = useServerData<ServiceSummary[]>('/services');
  const [searchParams, setSearchParams] = useSearchParams();
  const [feedback, setFeedback] = useState<'success' | 'error' | undefined>();
  const finishingRef = useRef(false);

  const callbackService = searchParams.get('service');
  const callbackCode = searchParams.get('code');
  const callbackState = searchParams.get('state');
  const callbackError = searchParams.get('error');

  useEffect(() => {
    if (callbackError && callbackService) {
      setSearchParams({}, { replace: true });
      setFeedback('error');
      return;
    }
    if (!callbackService || !callbackCode || !callbackState) return;
    if (finishingRef.current) return;
    finishingRef.current = true;
    setSearchParams({}, { replace: true });
    callWithSession<void>(`/services/${callbackService}/connection`, {
      method: 'POST',
      body: { code: callbackCode, state: callbackState },
    }).then(
      () => {
        finishingRef.current = false;
        setFeedback('success');
        setServices((services) =>
          services.map((s) =>
            s.id === callbackService ? { ...s, connected: true } : s,
          ),
        );
      },
      () => {
        finishingRef.current = false;
        setFeedback('error');
      },
    );
  }, [
    callbackService,
    callbackCode,
    callbackState,
    callbackError,
    callWithSession,
    setServices,
    setSearchParams,
  ]);

  async function connect(serviceId: string) {
    const redirectTo = `${window.location.origin}/services`;
    const { url } = await callWithSession<{ url: string }>(
      `/services/${serviceId}/authorization`,
      { method: 'POST', body: { redirectTo } },
    );
    window.location.href = url;
  }

  return (
    <>
      <PageHeader
        title={texts.servicesPage.title}
        description={texts.servicesPage.description}
      />
      {feedback === 'success' && (
        <Alert tone="info" isAnnounced>
          {texts.servicesPage.connectSuccess}
        </Alert>
      )}
      {feedback === 'error' && (
        <Alert tone="danger" isAnnounced>
          {texts.servicesPage.connectError}
        </Alert>
      )}
      {loaded.status === 'loading' && <Loading text={texts.workflows.loading} />}
      {loaded.status === 'failed' && <LoadFailed error={loaded.error} />}
      {loaded.status === 'loaded' && (
        <ul className="workflow-list">
          {loaded.data.map((svc) => (
            <li key={svc.id} className="card workflow-row">
              <div>
                <span className="workflow-row__icon" aria-hidden="true">
                  {svc.connected ? (
                    <PlugZap size={18} />
                  ) : (
                    <Plug size={18} />
                  )}
                </span>
                <span className="workflow-row__name">{svc.name}</span>
              </div>
              <div className="workflow-row__side">
                {svc.connected ? (
                  <span>{texts.servicesPage.connected}</span>
                ) : svc.available ? (
                  <button
                    type="button"
                    className="button button--primary"
                    onClick={() => void connect(svc.id)}
                  >
                    {texts.servicesPage.connect}
                  </button>
                ) : (
                  <span>{texts.servicesPage.unavailable}</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
