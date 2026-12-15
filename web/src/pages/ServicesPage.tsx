import { PageHeader } from '../components/PageHeader.tsx';
import { ServiceIcon } from '../components/ServiceIcon.tsx';
import { useTexts } from '../translations/use-texts.ts';

// Sample screen: the server has no way to connect an account yet, so the
// states are fixed and the buttons do nothing.
const SERVICES = [
  { id: 'timer', name: 'Timer', state: 'free' },
  { id: 'github', name: 'GitHub', state: 'connected' },
  { id: 'todoist', name: 'Todoist', state: 'connected' },
  { id: 'dropbox', name: 'Dropbox', state: 'disconnected' },
  { id: 'notion', name: 'Notion', state: 'disconnected' },
] as const;

const STATE_ORDER = { connected: 0, free: 1, disconnected: 2 };

const SERVICES_IN_ORDER = [...SERVICES].sort(
  (first, second) => STATE_ORDER[first.state] - STATE_ORDER[second.state],
);

export function ServicesPage() {
  const texts = useTexts();
  const page = texts.servicesPage;
  return (
    <>
      <PageHeader title={page.title} description={page.description} />
      <ul className="service-board">
        {SERVICES_IN_ORDER.map((service) => (
          <li key={service.id} className={`card service-row service-row--${service.state}`}>
            <ServiceIcon service={service.id} />
            <div className="service-row__name">
              <h2>{service.name}</h2>
              <p className="service-row__about">{page.services[service.id].about}</p>
            </div>
            <ul className="service-row__nodes">
              {page.services[service.id].nodes.map((node) => (
                <li key={node}>{node}</li>
              ))}
            </ul>
            <div className="service-row__foot">
              {service.state === 'free' && <span className="badge badge--neutral">{page.noAccount}</span>}
              {service.state === 'connected' && (
                <>
                  <span className="badge badge--success">{page.connected}</span>
                  <button type="button" className="button button--secondary" aria-disabled="true">
                    {page.disconnect}
                  </button>
                </>
              )}
              {service.state === 'disconnected' && (
                <>
                  <span className="badge badge--neutral">{page.notConnected}</span>
                  <button type="button" className="button button--primary" aria-disabled="true">
                    {page.connect}
                  </button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
