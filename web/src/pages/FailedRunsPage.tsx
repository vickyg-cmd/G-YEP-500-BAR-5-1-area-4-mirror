import { Link } from 'react-router';
import { PageHeader } from '../components/PageHeader.tsx';
import { useTexts } from '../translations/use-texts.ts';

// Sample screen: the server has no dead letter store or replay yet (issue #142).
export function FailedRunsPage() {
  const page = useTexts().failedRunsPage;
  return (
    <>
      <PageHeader title={page.title} description={page.description} />
      <ul className="workflow-list">
        {page.samples.map((sample) => (
          <li key={sample.workflow} className="card sample-row sample-row--danger">
            <div>
              <h2>{sample.workflow}</h2>
              <p>{sample.reason}</p>
            </div>
            <div className="sample-row__actions">
              <Link to="/workflows" className="button button--secondary">
                {page.inspect}
              </Link>
              <button type="button" className="button button--primary" aria-disabled="true">
                {page.replay}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
