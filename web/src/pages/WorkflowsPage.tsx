import { Link } from 'react-router';
import { PageTitle } from '../components/PageTitle.tsx';
import { useTexts } from '../translations/use-texts.ts';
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

  return (
    <>
      <PageTitle title={texts.workflowsPage.title} />
      <Link to="/workflows/new">{texts.workflowsPage.createWorkflow}</Link>
      {loaded.status === 'loading' && <p>{texts.workflows.loading}</p>}
      {loaded.status === 'failed' && <LoadFailed error={loaded.error} />}
      {loaded.status === 'loaded' && loaded.data.length === 0 && (
        <p>{texts.workflowsPage.empty}</p>
      )}
      {loaded.status === 'loaded' && loaded.data.length > 0 && (
        <ul>
          {loaded.data.map((workflow) => (
            <li key={workflow.id}>
              <Link id={`workflow-${workflow.id}`} to={`/workflows/${workflow.id}`}>
                {workflow.name}
              </Link>{' '}
              <WorkflowToggle
                workflow={workflow}
                nameId={`workflow-${workflow.id}`}
                onChange={replace}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
