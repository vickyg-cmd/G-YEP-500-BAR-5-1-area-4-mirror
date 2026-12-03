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

export function ServicesPage() {
  const texts = useTexts();
  const page = texts.servicesPage;
  return (
    <>
      <PageHeader title={page.title} description={page.description} />
      <ul className="service-grid">
        {SERVICES.map((service) => (
          <li key={service.id} className="card service-card">
            <div className="service-card__title">
              <ServiceIcon service={service.id} />
              <h2>{service.name}</h2>
            </div>
            <p className="service-card__about">{page.services[service.id].about}</p>
            <ul className="service-card__nodes">
              {page.services[service.id].nodes.map((node) => (
                <li key={node}>{node}</li>
              ))}
            </ul>
            <div className="service-card__foot">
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
