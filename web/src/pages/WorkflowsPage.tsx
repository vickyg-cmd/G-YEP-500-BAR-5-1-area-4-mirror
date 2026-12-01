import { Plus, Workflow } from 'lucide-react';
import { Link } from 'react-router';
import { Loading } from '../components/Loading.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { useTexts } from '../translations/use-texts.ts';
import { formatDate } from '../workflows/format-date.ts';
import { LoadFailed } from '../workflows/LoadFailed.tsx';
import { useServerData } from '../workflows/use-server-data.ts';
import type { WorkflowSummary } from '../workflows/workflow-types.ts';
import { WorkflowToggle } from '../workflows/WorkflowToggle.tsx';

export function WorkflowsPage() {
  const texts = useTexts();
  const [loaded, setWorkflows] = useServerData<WorkflowSummary[]>('/workflows');

  function replace(saved: WorkflowSummary) {
    setWorkflows((workflows) =>
      workflows.map((workflow) => (workflow.id === saved.id ? saved : workflow)),
    );
  }

  const createLink = (
    <Link to="/workflows/new" className="button button--primary">
      <Plus size={16} aria-hidden="true" />
      {texts.workflowsPage.createWorkflow}
    </Link>
  );

  return (
    <>
      <PageHeader
        title={texts.workflowsPage.title}
        description={texts.workflowsPage.description}
        actions={createLink}
      />
      {loaded.status === 'loading' && <Loading text={texts.workflows.loading} />}
      {loaded.status === 'failed' && <LoadFailed error={loaded.error} />}
      {loaded.status === 'loaded' && loaded.data.length === 0 && (
        <div className="card empty-state">
          <span className="empty-state__icon" aria-hidden="true">
            <Workflow size={22} />
          </span>
          <h2>{texts.workflowsPage.empty}</h2>
          <p className="empty-state__text">{texts.workflowsPage.emptyHint}</p>
        </div>
      )}
      {loaded.status === 'loaded' && loaded.data.length > 0 && (
        <ul className="workflow-list">
          {loaded.data.map((workflow) => (
            <li key={workflow.id} className="card workflow-row">
              <div>
                <Link
                  id={`workflow-${workflow.id}`}
                  to={`/workflows/${workflow.id}`}
                  className="workflow-row__name"
                >
                  <span className="workflow-row__icon" aria-hidden="true">
                    <Workflow size={18} />
                  </span>
                  {workflow.name}
                </Link>
              </div>
              <div className="workflow-row__side">
                <span className="workflow-row__date">
                  {texts.workflows.created(
                    formatDate(workflow.createdAt, texts.application.locale),
                  )}
                </span>
                <WorkflowToggle
                  workflow={workflow}
                  nameId={`workflow-${workflow.id}`}
                  onChange={replace}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
