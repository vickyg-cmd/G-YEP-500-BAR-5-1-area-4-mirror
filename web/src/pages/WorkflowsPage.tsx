import { Plus, Workflow } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Loading } from '../components/Loading.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { useTexts } from '../translations/use-texts.ts';
import { LoadFailed } from '../workflows/LoadFailed.tsx';
import { useServerData } from '../workflows/use-server-data.ts';
import type { WorkflowSummary } from '../workflows/workflow-types.ts';
import { WorkflowRow } from '../workflows/WorkflowRow.tsx';

export function WorkflowsPage() {
  const texts = useTexts();
  const [loaded, setWorkflows] = useServerData<WorkflowSummary[]>('/workflows');

  const [search, setSearch] = useState('');
  const [state, setState] = useState('all');

  function replace(saved: WorkflowSummary) {
    setWorkflows((workflows) =>
      workflows.map((workflow) => (workflow.id === saved.id ? saved : workflow)),
    );
  }

  const shown =
    loaded.status === 'loaded'
      ? loaded.data.filter(
          (workflow) =>
            workflow.name.toLowerCase().includes(search.trim().toLowerCase()) &&
            (state === 'all' || workflow.enabled === (state === 'enabled')),
        )
      : [];

  return (
    <>
      <PageHeader
        title={texts.workflowsPage.title}
        description={texts.workflowsPage.description}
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
          <Link to="/workflows/new" className="button button--primary">
            <Plus size={16} aria-hidden="true" />
            {texts.workflowsPage.createWorkflow}
          </Link>
        </div>
      )}
      {loaded.status === 'loaded' && loaded.data.length > 0 && (
        <>
          <div className="list-filters">
            <div>
              <label htmlFor="workflow-search">{texts.workflowsPage.search}</label>
              <input
                id="workflow-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="workflow-status">{texts.workflowsPage.status}</label>
              <select
                id="workflow-status"
                value={state}
                onChange={(event) => setState(event.target.value)}
              >
                <option value="all">{texts.workflowsPage.all}</option>
                <option value="enabled">{texts.workflows.enabled}</option>
                <option value="disabled">{texts.workflows.disabled}</option>
              </select>
            </div>
          </div>
          {shown.length === 0 && <output>{texts.workflowsPage.noMatch}</output>}
          <ul className="workflow-list">
            {shown.map((workflow) => (
              <WorkflowRow key={workflow.id} workflow={workflow} onChange={replace} />
            ))}
          </ul>
        </>
      )}
    </>
  );
}
