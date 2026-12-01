import { ArrowUpRight, Plus, Workflow } from 'lucide-react';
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
        <p className="list-summary">
          {texts.workflowsPage.summary(
            loaded.data.length,
            loaded.data.filter((workflow) => workflow.enabled).length,
          )}
        </p>
      )}
      {loaded.status === 'loaded' && loaded.data.length > 0 && (
        <ul className="workflow-list">
          {loaded.data.map((workflow) => (
            <li
              key={workflow.id}
              className={`card workflow-card ${workflow.enabled ? 'workflow-card--enabled' : ''}`}
            >
              <span className="workflow-card__icon" aria-hidden="true">
                <Workflow size={22} />
              </span>
              <div className="workflow-card__text">
                <Link
                  id={`workflow-${workflow.id}`}
                  to={`/workflows/${workflow.id}`}
                  className="workflow-card__name"
                >
                  {workflow.name}
                </Link>
                <span className="workflow-card__date">
                  {texts.workflows.created(
                    formatDate(workflow.createdAt, texts.application.locale),
                  )}
                </span>
              </div>
              <ArrowUpRight className="workflow-card__arrow" size={20} aria-hidden="true" />
              <div className="workflow-card__footer">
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
