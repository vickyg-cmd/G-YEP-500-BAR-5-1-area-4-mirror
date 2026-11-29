import { Link, useParams } from 'react-router';
import { useTexts } from '../translations/use-texts.ts';
import { LoadFailed } from '../workflows/LoadFailed.tsx';
import { RunList } from '../workflows/RunList.tsx';
import { useServerData } from '../workflows/use-server-data.ts';
import type { Run, WorkflowSummary } from '../workflows/workflow-types.ts';
import { WorkflowToggle } from '../workflows/WorkflowToggle.tsx';
import { PageTitle } from '../components/PageTitle.tsx';

/** One workflow: its state, and what each of its runs received and produced. */
export function WorkflowPage() {
  const texts = useTexts();
  const { workflowId = '' } = useParams();
  const path = `/workflows/${encodeURIComponent(workflowId)}`;
  const [loadedWorkflow, setWorkflow] = useServerData<WorkflowSummary>(path);
  const [loadedRuns] = useServerData<Run[]>(`${path}/runs`);

  // The server answers 404 for a workflow of another user, as for one that
  // does not exist (research 05), and 400 for an id that is not a UUID.
  const status = loadedWorkflow.status === 'failed' ? loadedWorkflow.error?.statusCode : undefined;
  if (status === 404 || status === 400) {
    return (
      <>
        <PageTitle title={texts.workflowPage.notFoundTitle} />
        <p>{texts.workflowPage.notFound}</p>
        <Link to="/workflows">{texts.workflowPage.backToList}</Link>
      </>
    );
  }

  return (
    <>
      <PageTitle
        title={loadedWorkflow.status === 'loaded' ? loadedWorkflow.data.name : texts.workflowPage.title}
      />
      <p>
        <Link to="/workflows">{texts.workflowPage.backToList}</Link>
      </p>
      {loadedWorkflow.status === 'loading' && <p>{texts.workflows.loading}</p>}
      {loadedWorkflow.status === 'failed' && <LoadFailed error={loadedWorkflow.error} />}
      {loadedWorkflow.status === 'loaded' && (
        <p>
          {/* The page's <h1> already names the workflow. */}
          <WorkflowToggle
            workflow={loadedWorkflow.data}
            onChange={(saved) => setWorkflow(() => saved)}
          />
        </p>
      )}

      <h2>{texts.workflowPage.runsTitle}</h2>
      {loadedRuns.status === 'loading' && <p>{texts.workflows.loading}</p>}
      {loadedRuns.status === 'failed' && <LoadFailed error={loadedRuns.error} />}
      {loadedRuns.status === 'loaded' && <RunList runs={loadedRuns.data} />}
    </>
  );
}
