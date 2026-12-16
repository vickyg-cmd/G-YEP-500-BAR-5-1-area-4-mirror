import { LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Alert } from '../components/Alert.tsx';
import { Loading } from '../components/Loading.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { ServiceIcon } from '../components/ServiceIcon.tsx';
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
  const [connectingId, setConnectingId] = useState<string>();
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
    setFeedback(undefined);
    setConnectingId(serviceId);
    try {
      const redirectTo = `${window.location.origin}/services`;
      const { url } = await callWithSession<{ url: string }>(
        `/services/${serviceId}/authorization`,
        { method: 'POST', body: { redirectTo } },
      );
      // The button stays busy until the browser leaves this page.
      window.location.href = url;
    } catch {
      setConnectingId(undefined);
      setFeedback('error');
    }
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
            <li
              key={svc.id}
              className={`card service-row ${svc.connected ? 'service-row--connected' : ''}`}
            >
              <ServiceIcon service={svc.id} />
              <h2 id={`service-${svc.id}`} className="service-row__name">
                {svc.name}
              </h2>
              {svc.connected ? (
                <span className="badge badge--dot badge--success">
                  {texts.servicesPage.connected}
                </span>
              ) : svc.available ? (
                <button
                  type="button"
                  className="button button--primary"
                  aria-describedby={`service-${svc.id}`}
                  onClick={() => void connect(svc.id)}
                  disabled={connectingId !== undefined}
                >
                  {connectingId === svc.id && (
                    <LoaderCircle className="spinner" size={16} aria-hidden="true" />
                  )}
                  {texts.servicesPage.connect}
                </button>
              ) : (
                <span className="badge badge--neutral">
                  {texts.servicesPage.unavailable}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
